import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  GetFestivalsDto,
  FestivalSelectionDto,
  FestivalDto,
  UserFestivalSelectionDto,
} from './dto/festival.dto';

@Injectable()
export class FestivalsService {
  private readonly logger = new Logger(FestivalsService.name);

  constructor(private prisma: PrismaService) {}

  async findAll(query: GetFestivalsDto = {}) {
    this.logger.log(`Finding festivals with query: ${JSON.stringify(query)}`);

    const { city, country, year, skip = 0, take = 10 } = query;

    // Build where clause
    const where: any = {};

    if (city) {
      where.city = {
        contains: city,
        mode: 'insensitive',
      };
    }

    if (country) {
      where.country = {
        contains: country,
        mode: 'insensitive',
      };
    }

    if (year) {
      where.AND = [
        {
          startDate: {
            gte: new Date(`${year}-01-01`),
          },
        },
        {
          startDate: {
            lt: new Date(`${year + 1}-01-01`),
          },
        },
      ];
    }

    try {
      const [festivals, totalCount] = await Promise.all([
        this.prisma.festival.findMany({
          where,
          skip,
          take,
          include: {
            events: {
              select: { id: true },
            },
            _count: {
              select: {
                events: true,
              },
            },
          },
          orderBy: {
            startDate: 'asc',
          },
        }),
        this.prisma.festival.count({ where }),
      ]);

      // Calculate computed fields
      const festivalsWithComputedFields = await Promise.all(
        festivals.map(async (festival) => {
          const topGenres = await this.getTopGenresForFestival(festival.id);

          return {
            id: festival.id,
            name: festival.name,
            description: festival.description,
            city: festival.city,
            country: festival.country,
            startDate: festival.startDate.toISOString(),
            endDate: festival.endDate.toISOString(),
            image: festival.image,
            website: festival.website,
            ticketUrl: festival.ticketUrl,
            eventCount: festival._count.events,
            topGenres,
            createdAt: festival.createdAt.toISOString(),
            updatedAt: festival.updatedAt.toISOString(),
          };
        }),
      );

      this.logger.log(
        `Found ${festivals.length} festivals out of ${totalCount} total`,
      );

      return {
        festivals: festivalsWithComputedFields,
        totalCount,
        hasMore: skip + take < totalCount,
      };
    } catch (error) {
      this.logger.error(
        `Error finding festivals: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async findOne(id: string): Promise<FestivalDto> {
    this.logger.log(`Finding festival with id: ${id}`);

    try {
      const festival = await this.prisma.festival.findUnique({
        where: { id },
        include: {
          events: {
            include: {
              lineup: {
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
                    },
                  },
                },
              },
            },
          },
          _count: {
            select: {
              events: true,
            },
          },
        },
      });

      if (!festival) {
        throw new NotFoundException(`Festival with id ${id} not found`);
      }

      const topGenres = await this.getTopGenresForFestival(festival.id);

      const result = {
        id: festival.id,
        name: festival.name,
        description: festival.description,
        city: festival.city,
        country: festival.country,
        startDate: festival.startDate.toISOString(),
        endDate: festival.endDate.toISOString(),
        image: festival.image,
        website: festival.website,
        ticketUrl: festival.ticketUrl,
        eventCount: festival._count.events,
        topGenres,
        createdAt: festival.createdAt.toISOString(),
        updatedAt: festival.updatedAt.toISOString(),
      };

      this.logger.log(`Found festival: ${festival.name}`);
      return result;
    } catch (error) {
      this.logger.error(
        `Error finding festival ${id}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async selectFestival(
    userId: string,
    selectionDto: FestivalSelectionDto,
  ): Promise<UserFestivalSelectionDto> {
    this.logger.log(
      `User ${userId} selecting festival: ${selectionDto.festivalId}`,
    );

    try {
      // Verify festival exists
      const festival = await this.prisma.festival.findUnique({
        where: { id: selectionDto.festivalId },
      });

      if (!festival) {
        throw new NotFoundException(
          `Festival with id ${selectionDto.festivalId} not found`,
        );
      }

      // Ensure user exists (create guest user if needed for onboarding)
      await this.prisma.user.upsert({
        where: { id: userId },
        update: {}, // No update needed if user already exists
        create: {
          id: userId,
          email: `${userId}@guest.local`, // Temporary email for guest users
          passwordHash: 'guest-placeholder', // Placeholder for guest users
        },
      });

      // Upsert user festival selection (create or update)
      const selection = await this.prisma.userFestivalSelection.upsert({
        where: { userId },
        update: {
          festivalId: selectionDto.festivalId,
          updatedAt: new Date(),
        },
        create: {
          userId,
          festivalId: selectionDto.festivalId,
        },
        include: {
          festival: true,
        },
      });

      const result = {
        userId: selection.userId,
        festivalId: selection.festivalId,
        selectedAt: selection.selectedAt.toISOString(),
        updatedAt: selection.updatedAt.toISOString(),
        festival: {
          id: selection.festival.id,
          name: selection.festival.name,
          description: selection.festival.description,
          city: selection.festival.city,
          country: selection.festival.country,
          startDate: selection.festival.startDate.toISOString(),
          endDate: selection.festival.endDate.toISOString(),
          image: selection.festival.image,
          website: selection.festival.website,
          ticketUrl: selection.festival.ticketUrl,
          createdAt: selection.festival.createdAt.toISOString(),
          updatedAt: selection.festival.updatedAt.toISOString(),
        },
      };

      this.logger.log(
        `Successfully selected festival ${festival.name} for user ${userId}`,
      );
      return result;
    } catch (error) {
      this.logger.error(
        `Error selecting festival for user ${userId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async getUserSelection(
    userId: string,
  ): Promise<UserFestivalSelectionDto | null> {
    this.logger.log(`Getting festival selection for user: ${userId}`);

    try {
      const selection = await this.prisma.userFestivalSelection.findUnique({
        where: { userId },
        include: {
          festival: true,
        },
      });

      if (!selection) {
        this.logger.log(`No festival selection found for user ${userId}`);
        return null;
      }

      const result = {
        userId: selection.userId,
        festivalId: selection.festivalId,
        selectedAt: selection.selectedAt.toISOString(),
        updatedAt: selection.updatedAt.toISOString(),
        festival: {
          id: selection.festival.id,
          name: selection.festival.name,
          description: selection.festival.description,
          city: selection.festival.city,
          country: selection.festival.country,
          startDate: selection.festival.startDate.toISOString(),
          endDate: selection.festival.endDate.toISOString(),
          image: selection.festival.image,
          website: selection.festival.website,
          ticketUrl: selection.festival.ticketUrl,
          createdAt: selection.festival.createdAt.toISOString(),
          updatedAt: selection.festival.updatedAt.toISOString(),
        },
      };

      this.logger.log(
        `Found festival selection: ${selection.festival.name} for user ${userId}`,
      );
      return result;
    } catch (error) {
      this.logger.error(
        `Error getting user selection for ${userId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async updateUserSelection(
    userId: string,
    selectionDto: FestivalSelectionDto,
  ): Promise<UserFestivalSelectionDto> {
    this.logger.log(
      `User ${userId} updating festival selection to: ${selectionDto.festivalId}`,
    );

    try {
      // Verify festival exists
      const festival = await this.prisma.festival.findUnique({
        where: { id: selectionDto.festivalId },
      });

      if (!festival) {
        throw new NotFoundException(
          `Festival with id ${selectionDto.festivalId} not found`,
        );
      }

      // Update user festival selection
      const selection = await this.prisma.userFestivalSelection.update({
        where: { userId },
        data: {
          festivalId: selectionDto.festivalId,
          updatedAt: new Date(),
        },
        include: {
          festival: true,
        },
      });

      const result = {
        userId: selection.userId,
        festivalId: selection.festivalId,
        selectedAt: selection.selectedAt.toISOString(),
        updatedAt: selection.updatedAt.toISOString(),
        festival: {
          id: selection.festival.id,
          name: selection.festival.name,
          description: selection.festival.description,
          city: selection.festival.city,
          country: selection.festival.country,
          startDate: selection.festival.startDate.toISOString(),
          endDate: selection.festival.endDate.toISOString(),
          image: selection.festival.image,
          website: selection.festival.website,
          ticketUrl: selection.festival.ticketUrl,
          createdAt: selection.festival.createdAt.toISOString(),
          updatedAt: selection.festival.updatedAt.toISOString(),
        },
      };

      this.logger.log(
        `Successfully updated festival selection to ${festival.name} for user ${userId}`,
      );
      return result;
    } catch (error) {
      this.logger.error(
        `Error updating festival selection for user ${userId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  private async getTopGenresForFestival(festivalId: string): Promise<string[]> {
    try {
      const genreCounts = await this.prisma.genre.findMany({
        select: {
          id: true,
          label: true,
          _count: {
            select: {
              artists: {
                where: {
                  lineups: {
                    some: {
                      event: {
                        festivalId,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: {
          artists: {
            _count: 'desc',
          },
        },
        take: 3,
      });

      return genreCounts
        .filter((genre) => genre._count.artists > 0)
        .map((genre) => genre.label);
    } catch (error) {
      this.logger.warn(
        `Error getting top genres for festival ${festivalId}: ${error.message}`,
      );
      return [];
    }
  }
}
