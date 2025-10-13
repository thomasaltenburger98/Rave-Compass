import {
  Injectable,
  NotFoundException,
  Logger,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateUserDto,
  UpdateUserDto,
  UserGenreProfileResponse,
} from './dto/user.dto';
import * as bcrypt from 'bcrypt';
import { LocationDto } from './dto/location.dto';
import { MlService, ArtistFeedbackData } from '../ml/ml.service';
import { Cron } from '@nestjs/schedule';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    private prisma: PrismaService,
    private mlService: MlService,
  ) {}

  async create(dto: CreateUserDto) {
    // Check if user exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('User already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(dto.password, 10);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
      },
    });

    return user;
  }

  async setLocation(userId: string, location: LocationDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    if (user?.latitude && user?.longitude) {
      console.log('[setLocation] user has location');
      const distance = this.calcDistanceOfLocation(
        { latitude: user.latitude, longitude: user.longitude },
        location,
      );
      console.log('[setLocation] distance: ' + distance);
      if (distance < 150) {
        return;
      }
    }

    console.log('[setLocation] user', user);

    // Edge Case: if user moves, delete all existing ETAs for this user -> cannot be used anymore -> f.e. for push notifications
    // -> but push notification based on ETA is currently not in use!
    // TODO: Begin: Different solution
    await this.prisma.eTA.deleteMany({
      where: { userId: user?.id },
    });
    console.log('[setLocation] deleted ETAs for user: ' + user?.id);
    // TODO: end

    return this.prisma.user.update({
      where: { id: user?.id },
      data: { latitude: location.latitude, longitude: location.longitude },
    });
  }

  private calcDistanceOfLocation(
    oldLocation: LocationDto,
    newLocation: LocationDto,
  ) {
    // Use the Haversine formula to get distance in meters between two lat/lon points
    const toRad = (value: number) => (value * Math.PI) / 180;
    const R = 6371000; // Earth's radius in meters

    const dLat = toRad(newLocation.latitude - oldLocation.latitude);
    const dLon = toRad(newLocation.longitude - oldLocation.longitude);

    const lat1 = toRad(oldLocation.latitude);
    const lat2 = toRad(newLocation.latitude);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // distance in meters
  }

  async findOne(userId: string) {
    return await this.prisma.user.findFirst({ where: { id: userId } });
  }

  async getUserGenreProfile(
    userId: string,
    generateNew: boolean,
  ): Promise<UserGenreProfileResponse> {
    this.logger.log(`Getting genre profile for user ${userId}`);

    // Check if user exists
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!generateNew) {
      const existingProfile = await this.prisma.userGenreProfile.findUnique({
        where: { userId },
      });
      if (!existingProfile) {
        throw new Error('No music profile found for user');
      }
      this.logger.log(`Returning cached profile for user ${userId}`);

      // Always wait 10 seconds before returning cached profile
      const waitTime = 0.25 * 1000; // 10 seconds in milliseconds
      this.logger.log(`Waiting ${waitTime}ms before returning cached profile`);
      await new Promise((resolve) => setTimeout(resolve, waitTime));

      return {
        userId: existingProfile.userId,
        genreScores: existingProfile.genreScores as Record<string, number>,
        subgenreScores: existingProfile.subgenreScores as Record<
          string,
          number
        >,
        facetScores: existingProfile.facetScores as Record<string, number>,
        updatedAt: existingProfile.updatedAt,
      };
    }

    // Get user's artist feedback
    const userFeedback = await this.prisma.userArtistFeedback.findMany({
      where: { userId },
      include: {
        artist: {
          include: {
            genre: true,
            subgenres: {
              include: {
                subgenre: {
                  include: {
                    genre: true,
                  },
                },
              },
            },
            facets: {
              include: {
                facet: true,
              },
            },
          },
        },
      },
    });

    if (userFeedback.length === 0) {
      this.logger.warn(
        `No feedback found for user ${userId}, returning empty profile`,
      );
      return {
        userId,
        genreScores: {},
        subgenreScores: {},
        facetScores: {},
        updatedAt: new Date(),
      };
    }

    // Transform feedback data for ML service
    const feedbackData: ArtistFeedbackData[] = userFeedback.map((feedback) => ({
      artistId: feedback.artistId,
      artistName: feedback.artist.name,
      action: feedback.action,
      genres: feedback.artist.genre ? [feedback.artist.genre.id] : [],
      subgenres: feedback.artist.subgenres.map((as) => as.subgenre.id),
      facets: feedback.artist.facets.map((af) => af.facet.id),
    }));

    // Call GPT-based ML service to calculate genre scores
    /* const mlResponse = await this.mlService.calculateGenreProfile_GPT({
      userId,
      feedback: feedbackData,
    }); */

    const mlResponse = await this.mlService.calculateGenreProfile({
      userId
    });
    
    //const mlResponse = {} as UserGenreProfileResponse;
    //mlResponse.genreScores = {};
    //mlResponse.subgenreScores = {};
    //mlResponse.facetScores = {};

    // Save/update UserGenreProfile in database
    const updatedProfile = await this.prisma.userGenreProfile.upsert({
      where: { userId },
      update: {
        genreScores: mlResponse.genreScores,
        subgenreScores: mlResponse.subgenreScores,
        facetScores: mlResponse.facetScores,
        updatedAt: new Date(),
      },
      create: {
        userId,
        genreScores: mlResponse.genreScores,
        subgenreScores: mlResponse.subgenreScores,
        facetScores: mlResponse.facetScores,
      },
    });

    // BEGIN: Get ML-powered recommendations
    try {
      await this.mlService.saveOnboardingSession(userId);
      // Clear existing recommendations for user
      await this.prisma.recommendation.deleteMany({ where: { userId } });

      
      // Get recommendations from ML service (default top_k: 20)
      const mlRecommendations = await this.mlService.getRecommendations({
        user_id: userId,
        top_k: 100,
      });

      this.logger.log(
        `Retrieved ${mlRecommendations.length} recommendations from ML service for user ${userId}`,
      );

      // Store recommendations in database
      for (let i = 0; i < mlRecommendations.length; i++) {
        const mlRec = mlRecommendations[i];
        if (mlRec.score <= 0.5) {
          continue; // Skip low-score recommendations
        }

        // Create/update Recommendation entry
        const recommendation = await this.prisma.recommendation.upsert({
          where: {
            userId_eventId: {
              userId,
              eventId: mlRec.event_id,
            },
          },
          update: {
            score: mlRec.score,
            rank: i + 1,
            rationale: mlRec.explanation,
          },
          create: {
            userId,
            eventId: mlRec.event_id,
            score: mlRec.score,
            rank: i + 1,
            rationale: mlRec.explanation,
          },
        });

        // Delete existing evidence for this recommendation
        await this.prisma.recommendationEvidence.deleteMany({
          where: { recommendationId: recommendation.id },
        });

        // Add RecommendationEvidence for matched artists
        if (mlRec.matched_artists && mlRec.matched_artists.length > 0) {
          const artistEvidence = mlRec.matched_artists.map((artistId) => ({
            recommendationId: recommendation.id,
            type: 'ARTIST' as const,
            artistId: artistId,
            weight: mlRec.artist_score ?? 0,
            contribution: mlRec.artist_score ?? 0,
            note: `Artist match (score: ${mlRec.artist_score?.toFixed(2)})`,
          }));

          await this.prisma.recommendationEvidence.createMany({
            data: artistEvidence,
          });
        }

        // Add RecommendationEvidence for top genres
        if (mlRec.top_genres && mlRec.top_genres.length > 0) {
          // Fetch genre IDs from genre names
          const genres = await this.prisma.genre.findMany({
            where: {
              id: { in: mlRec.top_genres },
            },
          });

          const genreEvidence = genres.map((genre) => ({
            recommendationId: recommendation.id,
            type: 'GENRE' as const,
            genreId: genre.id,
            weight: mlRec.genre_score ?? 0,
            contribution: mlRec.genre_score ?? 0,
            note: `Genre match (score: ${mlRec.genre_score?.toFixed(2)})`,
          }));

          if (genreEvidence.length > 0) {
            await this.prisma.recommendationEvidence.createMany({
              data: genreEvidence,
            });
          }
        }
      }

      this.logger.log(
        `Stored ${mlRecommendations.length} recommendations in database for user ${userId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to get/store ML recommendations for user ${userId}:`,
        error.message,
      );
      // Continue without failing the whole operation
    }
    // END: Get ML-powered recommendations

    this.logger.log(`Genre profile updated for user ${userId}`);

    return {
      userId: updatedProfile.userId,
      genreScores: updatedProfile.genreScores as Record<string, number>,
      subgenreScores: updatedProfile.subgenreScores as Record<string, number>,
      facetScores: updatedProfile.facetScores as Record<string, number>,
      updatedAt: updatedProfile.updatedAt,
    };
  }

  async getFestival(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { festivalSelection: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user.festivalSelection;
  }

  /**
   * Updates the user's genre profile with the provided genre, subgenre, and facet scores.
   * Overwrites the existing profile for the user.
   * @param userId - The ID of the user whose profile is to be updated
   * @param updateDto - An object containing genreScores, subgenreScores, and facetScores
   * @returns The updated genre profile
   */
  async updateUserGenreProfile(
    userId: string,
    updateDto: {
      genreScores?: Record<string, number>;
      subgenreScores?: Record<string, number>;
      facetScores?: Record<string, number>;
    },
  ): Promise<{
    userId: string;
    genreScores: Record<string, number>;
    subgenreScores: Record<string, number>;
    facetScores: Record<string, number>;
    updatedAt: Date;
  }> {
    // Upsert the genre profile for the user
    const updatedProfile = await this.prisma.userGenreProfile.upsert({
      where: { userId },
      update: {
        genreScores: updateDto.genreScores ?? {},
        subgenreScores: updateDto.subgenreScores ?? {},
        facetScores: updateDto.facetScores ?? {},
        updatedAt: new Date(),
      },
      create: {
        userId,
        genreScores: updateDto.genreScores ?? {},
        subgenreScores: updateDto.subgenreScores ?? {},
        facetScores: updateDto.facetScores ?? {},
        updatedAt: new Date(),
      },
    });

    this.logger.log(`Genre profile updated for user ${userId}`);

    return {
      userId: updatedProfile.userId,
      genreScores: updatedProfile.genreScores as Record<string, number>,
      subgenreScores: updatedProfile.subgenreScores as Record<string, number>,
      facetScores: updatedProfile.facetScores as Record<string, number>,
      updatedAt: updatedProfile.updatedAt,
    };
  }

  // Cron-Jobs für Cleanup

  // Cleanup alte User Locations (älter als 30 Minuten)
  @Cron('*/15 * * * *') // Alle 15 Minuten
  async cleanupOldUserLocations() {
    try {
      const cutoffDate = new Date(Date.now() - 0.5 * 60 * 60 * 1000); // 30 Minuten

      const updatedCount = await this.prisma.user.updateMany({
        where: {
          updatedAt: { lt: cutoffDate },
          // Only update users who have location data
          latitude: { not: null },
          longitude: { not: null },
        },
        data: {
          latitude: null,
          longitude: null,
        },
      });

      this.logger.log(
        `Cleaned up location data for ${updatedCount.count} users`,
      );

      // Edge Case: if user moves, delete all existing ETAs for this user -> cannot be used anymore -> f.e. for push notifications
      // -> but push notification based on ETA is currently not in use!
      const updatedCountETA = await this.prisma.eTA.deleteMany({
        where: {
          createdAt: { lt: cutoffDate },
        }
      });

      this.logger.log(
        `Cleaned up ${updatedCountETA.count} ETA data`,
      );

    } catch (error) {
      this.logger.error('Failed to cleanup old user locations', error);
    }
  }

}
