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
    // TODO: get user by userId
    const user = await this.prisma.user.findFirst();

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

    // TODO: delete all ETAs for user
    await this.prisma.eTA.deleteMany({
      where: { userId: user?.id },
    });
    console.log('[setLocation] deleted ETAs for user: ' + user?.id);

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
    // temporary solution to get user
    return await this.prisma.user.findFirst();

    /*return this.prisma.user.findUnique({
      where: { id: userId },
    });*/
  }

  async getUserGenreProfile(userId: string): Promise<UserGenreProfileResponse> {
    this.logger.log(`Getting genre profile for user ${userId}`);

    // Check if user exists
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if UserGenreProfile already exists
    const existingProfile = await this.prisma.userGenreProfile.findUnique({
      where: { userId },
    });

    // If profile exists and is recent (less than 1 hour old), return it
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    if (existingProfile && existingProfile.updatedAt > oneHourAgo) {
      this.logger.log(`Returning cached profile for user ${userId}`);

      // Always wait 10 seconds before returning cached profile
      const waitTime = 0.25 * 1000; // 10 seconds in milliseconds
      this.logger.log(`Waiting ${waitTime}ms before returning cached profile`);
      await new Promise(resolve => setTimeout(resolve, waitTime));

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

    // Set mlResponse to empty
    const mlResponse = {} as UserGenreProfileResponse;
    mlResponse.genreScores = {};
    mlResponse.subgenreScores = {};
    mlResponse.facetScores = {};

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

    this.logger.log(`Genre profile updated for user ${userId}`);

    return {
      userId: updatedProfile.userId,
      genreScores: updatedProfile.genreScores as Record<string, number>,
      subgenreScores: updatedProfile.subgenreScores as Record<string, number>,
      facetScores: updatedProfile.facetScores as Record<string, number>,
      updatedAt: updatedProfile.updatedAt,
    };
  }
}
