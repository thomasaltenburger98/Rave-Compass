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
    const mlResponse = await this.mlService.calculateGenreProfile_GPT({
      userId,
      feedback: feedbackData,
    });

    // Set mlResponse to empty
    /* const mlResponse = {} as UserGenreProfileResponse;
    mlResponse.genreScores = {};
    mlResponse.subgenreScores = {};
    mlResponse.facetScores = {}; */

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

    // BEGIN: replace someday this logic
    // Create random Recommendation entries for this user with random events and random score/rank
    // Also: add RecommendationEvidence
    const NUM_RECOMMENDATIONS = 5;
    // Get all events, shuffle them, and take NUM_RECOMMENDATIONS
    const allEvents = await this.prisma.event.findMany();
    const shuffledEvents = allEvents.sort(() => Math.random() - 0.5);
    const events = shuffledEvents.slice(0, NUM_RECOMMENDATIONS);


    for (let i = 0; i < events.length; i++) {
      const event = events[i];
      // Generate random score and rank
      const score = Math.random() * 2 + 8;
      const rank = i + 1;
      // Create Recommendation
      const recommendation = await this.prisma.recommendation.upsert({
        where: {
          userId_eventId: {
            userId,
            eventId: event.id,
          },
        },
        update: {
          score,
          rank,
          rationale: 'Randomly generated for testing',
        },
        create: {
          userId,
          eventId: event.id,
          score,
          rank,
          rationale: 'Randomly generated for testing',
        },
      });

      // Add RecommendationEvidence
      // Pick a random artist from the event lineup (if any)
      const lineup = await this.prisma.lineup.findMany({
        where: { eventId: event.id },
        take: 1,
      });
      let artistId: string | undefined = undefined;
      if (lineup.length > 0) {
        artistId = lineup[0].artistId;
      }
      // Pick a random genre from the event genres (if any)
      const eventGenres = await this.prisma.eventGenre.findMany({
        where: { eventId: event.id },
        take: 1,
      });
      let genreId: string | undefined = undefined;
      if (eventGenres.length > 0) {
        genreId = eventGenres[0].genreId;
      }
      // Pick a random facet from the event facets (if any)
      const eventFacets = await this.prisma.eventFacet.findMany({
        where: { eventId: event.id },
        take: 1,
      });
      let facetId: string | undefined = undefined;
      if (eventFacets.length > 0) {
        facetId = eventFacets[0].facetId;
      }

      // Randomly choose evidence type
      const evidenceTypes = ['ARTIST', 'GENRE', 'FACET'] as const;
      const evidenceType =
        evidenceTypes[Math.floor(Math.random() * evidenceTypes.length)];

      await this.prisma.recommendationEvidence.create({
        data: {
          recommendationId: recommendation.id,
          type: evidenceType,
          artistId: evidenceType === 'ARTIST' ? artistId : undefined,
          genreId: evidenceType === 'GENRE' ? genreId : undefined,
          facetId: evidenceType === 'FACET' ? facetId : undefined,
          weight: Math.random(),
          contribution: Math.random(),
          note: 'Random evidence for testing',
        },
      });
    }

    // END: replace someday this logic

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
