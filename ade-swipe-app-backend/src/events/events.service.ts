import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateEventDto,
  UpdateEventDto,
  SearchEventDto,
  SearchEventResultDto,
} from './dto/event.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class EventsService {
  private personalizedEventsCache = new Map<string, {
    eventIds: string[],
    timestamp: number
  }>();
  private readonly CACHE_TTL_MS = 0 * 60 * 1000; // 5 minutes

  constructor(private prisma: PrismaService) {}


  async create(dto: CreateEventDto) {
    const { lineup, ...eventData } = dto;

    return this.prisma.event.create({
      data: {
        ...eventData,
        startAt: new Date(eventData.startAt),
        endAt: eventData.endAt ? new Date(eventData.endAt) : undefined,
        lineup: lineup
          ? {
              create: lineup.map((l) => ({
                artistId: l.artistId,
                stage: l.stage,
                slotTime: l.slotTime ? new Date(l.slotTime) : undefined,
              })),
            }
          : undefined,
      },
      include: {
        lineup: {
          include: {
            artist: {
              include: {
                genre: true,
                subgenres: {
                  include: {
                    subgenre: true,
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
        },
      },
    });
  }

  async findAll(params?: {
    skip?: number;
    take?: number;
    where?: Prisma.EventWhereInput;
    orderBy?: Prisma.EventOrderByWithRelationInput;
    ids?: string[]; // Optional: explicit list of event IDs to fetch
    userId?: string; // Optional: user ID for fetching match scores
  }) {
    const { skip, take, where, orderBy, ids, userId } = params || {};

    // Merge provided where with ids filter if ids were supplied
    let finalWhere: Prisma.EventWhereInput | undefined = where;
    if (ids && ids.length > 0) {
      finalWhere = finalWhere
        ? { AND: [finalWhere, { id: { in: ids } }] }
        : { id: { in: ids } };
    }

    let events = await this.prisma.event.findMany({
      skip: skip,
      take: take,
      where: finalWhere,
      orderBy: orderBy || { startAt: 'asc' },
      include: {
        lineup: {
          include: {
            artist: {
              include: {
                genre: true,
                subgenres: {
                  include: {
                    subgenre: true,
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
        },
        _count: {
          select: {
            lineup: true,
          },
        },
      },
    });

    // If ids were specified, ensure result ordering matches input order
    if (!orderBy && ids && ids.length > 0) {
      const orderMap = new Map(ids.map((id, idx) => [id, idx]));
      events = events.sort(
        (a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0),
      );
    }

    // Add top 5 facets for each event (pre-computed preferred, fallback legacy aggregation)
    return await Promise.all(
      events.map(async (event) => {
        // Try to get pre-computed EventFacets first
        const eventFacets = await this.prisma.eventFacet.findMany({
          where: { eventId: event.id },
          include: { facet: true },
          orderBy: { weight: 'desc' },
          take: 5,
        });

        let topFacets;
        if (eventFacets.length > 0) {
          // Use pre-computed EventFacets
          topFacets = eventFacets.map((ef) => ({
            ...ef.facet,
            totalWeight: ef.weight,
          }));
        } else {
          // Fallback: Calculate facet weights from all lineup artists (legacy method)
          const facetWeights = new Map<
            string,
            { facet: any; totalWeight: number }
          >();

          event.lineup.forEach((lineupItem) => {
            lineupItem.artist.facets.forEach((artistFacet) => {
              const facetId = artistFacet.facet.id;
              const existing = facetWeights.get(facetId);

              if (existing) {
                existing.totalWeight += artistFacet.weight;
              } else {
                facetWeights.set(facetId, {
                  facet: artistFacet.facet,
                  totalWeight: artistFacet.weight,
                });
              }
            });
          });

          // Get top 5 facets sorted by total weight
          topFacets = Array.from(facetWeights.values())
            .sort((a, b) => b.totalWeight - a.totalWeight)
            .slice(0, 5)
            .map((item) => ({
              ...item.facet,
              totalWeight: item.totalWeight,
            }));
        }

        // Fetch match score from Recommendation if userId is provided
        let matchScore: number | undefined;
        if (userId) {
          const recommendation = await this.prisma.recommendation.findUnique({
            where: {
              userId_eventId: {
                userId,
                eventId: event.id,
              },
            },
            select: { score: true },
          });

          if (recommendation) {
            // Convert score to percentage (0-100)
            matchScore = Math.round(recommendation.score * 100);
          }
        }

        return {
          ...event,
          facets: topFacets,
          ...(matchScore !== undefined && { matchScore }),
        };
      }),
    );
  }

  async findOne(id: string, userId?: string) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: {
        lineup: {
          include: {
            artist: {
              include: {
                genre: true,
                subgenres: {
                  include: {
                    subgenre: true,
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
          orderBy: {
            slotTime: 'asc',
          },
        },
      },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${id} not found`);
    }

    // Try to get pre-computed EventFacets first
    const eventFacets = await this.prisma.eventFacet.findMany({
      where: { eventId: event.id },
      include: { facet: true },
      orderBy: { weight: 'desc' },
      take: 5,
    });

    let topFacets;
    if (eventFacets.length > 0) {
      // Use pre-computed EventFacets
      topFacets = eventFacets.map((ef) => ({
        ...ef.facet,
        totalWeight: ef.weight,
      }));
    } else {
      // Fallback: Calculate top 5 facets from all lineup artists (legacy method)
      const facetWeights = new Map<
        string,
        { facet: any; totalWeight: number }
      >();

      event.lineup.forEach((lineupItem) => {
        lineupItem.artist.facets.forEach((artistFacet) => {
          const facetId = artistFacet.facet.id;
          const existing = facetWeights.get(facetId);

          if (existing) {
            existing.totalWeight += artistFacet.weight;
          } else {
            facetWeights.set(facetId, {
              facet: artistFacet.facet,
              totalWeight: artistFacet.weight,
            });
          }
        });
      });

      // Get top 5 facets sorted by total weight
      topFacets = Array.from(facetWeights.values())
        .sort((a, b) => b.totalWeight - a.totalWeight)
        .slice(0, 5)
        .map((item) => ({
          ...item.facet,
          totalWeight: item.totalWeight,
        }));
    }

    // Fetch match score from Recommendation if userId is provided
    let matchScore: number | undefined;
    if (userId) {
      const recommendation = await this.prisma.recommendation.findUnique({
        where: {
          userId_eventId: {
            userId,
            eventId: event.id,
          },
        },
        select: { score: true },
      });

      if (recommendation) {
        // Convert score to percentage (0-100)
        matchScore = Math.round(recommendation.score * 100);
      }
    }

    return {
      ...event,
      facets: topFacets,
      ...(matchScore !== undefined && { matchScore }),
    };
  }

  async update(id: string, dto: UpdateEventDto) {
    const { lineup, ...eventData } = dto;

    // Check if event exists
    await this.findOne(id);

    // If lineup is provided, replace it
    if (lineup) {
      await this.prisma.lineup.deleteMany({
        where: { eventId: id },
      });
    }

    return this.prisma.event.update({
      where: { id },
      data: {
        ...eventData,
        startAt: eventData.startAt ? new Date(eventData.startAt) : undefined,
        endAt: eventData.endAt ? new Date(eventData.endAt) : undefined,
        lineup: lineup
          ? {
              create: lineup.map((l) => ({
                artistId: l.artistId,
                stage: l.stage,
                slotTime: l.slotTime ? new Date(l.slotTime) : undefined,
              })),
            }
          : undefined,
      },
      include: {
        lineup: {
          include: {
            artist: {
              include: {
                genre: true,
                subgenres: {
                  include: {
                    subgenre: true,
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
        },
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.event.delete({
      where: { id },
    });
  }

  async search(
    dto: SearchEventDto,
    userId?: string,
  ): Promise<SearchEventResultDto> {
    console.log(
      'EventsService.search called with dto:',
      dto,
      'userId:',
      userId,
    );
    let personalizedEventIndices: string[] = [];
    /* if (dto.personalized && userId) {
      console.log('Returning personalized events');

      // Check cache first
      const cached = this.personalizedEventsCache.get(userId);
      const now = Date.now();

      if (cached && (now - cached.timestamp) < this.CACHE_TTL_MS) {
        console.log('Using cached personalized events for user:', userId);
        personalizedEventIndices = cached.eventIds;
      } else {
        console.log('Computing new personalized events for user:', userId);
        personalizedEventIndices = (await this.getPersonalizedEvents(dto, userId)).events.map(e => e.id);

        // Store in cache
        this.personalizedEventsCache.set(userId, {
          eventIds: personalizedEventIndices,
          timestamp: now
        });
      }
    } */

    if (dto.personalized && userId) {
      personalizedEventIndices = (await this.getPersonalizedEvents(dto, userId)).events.map(e => e.id);
    }

    const AND: Prisma.EventWhereInput[] = [];

    // Filter out past events (events where endAt has already passed)
    // Assuming DB stores Amsterdam timezone datetime, compare with current Amsterdam time
    const now = new Date();
    AND.push({
      endAt: {
        gte: now,
      },
    });

    // Add festival selection filter if user has selected a festival
    if (userId) {
      const userFestivalSelection =
        await this.prisma.userFestivalSelection.findUnique({
          where: { userId },
          select: { festivalId: true },
        });

      if (userFestivalSelection) {
        AND.push({
          festivalId: userFestivalSelection.festivalId,
        });
      }
    }

    if (dto.city) {
      AND.push({
        city: {
          contains: dto.city,
          mode: 'insensitive',
        },
      });
    }

    if (dto.from || dto.to) {
      const startAt: Prisma.DateTimeFilter = {};
      if (dto.from) {
        const fromDate = new Date(dto.from);
        fromDate.setHours(0, 0, 0, 0); // Start of day
        startAt.gte = fromDate;
      }
      if (dto.to) {
        const toDate = new Date(dto.to);
        toDate.setHours(23, 59, 59, 999); // End of day
        startAt.lte = toDate;
      }
      AND.push({ startAt });
    }

    if (dto.q) {
      AND.push({
        OR: [
          { name: { contains: dto.q, mode: 'insensitive' } },
          { venue: { contains: dto.q, mode: 'insensitive' } },
          { lineup: { some: { artist: { name: { contains: dto.q, mode: 'insensitive' } } } } },
        ],
      });
    }

    const genreCondition =
      dto.genres && dto.genres.length > 0
        ? {
            lineup: {
              some: {
                artist: {
                  genreId: { in: dto.genres },
                },
              },
            },
          }
        : undefined;

    // Optimize vibe filtering: use raw SQL with GROUP BY to check all vibes in one query
    let vibeCondition: Prisma.EventWhereInput | undefined;
    if (dto.vibes && dto.vibes.length > 0) {
      const eventIdsWithAllVibes = await this.prisma.$queryRaw<{ id: string }[]>`
        SELECT DISTINCT e.id
        FROM "Event" e
        INNER JOIN "Lineup" l ON l."eventId" = e.id
        INNER JOIN "ArtistFacet" af ON af."artistId" = l."artistId"
        WHERE af."facetId" IN (${Prisma.join(dto.vibes)})
        GROUP BY e.id
        HAVING COUNT(DISTINCT af."facetId") = ${dto.vibes.length}
      `;

      const eventIds = eventIdsWithAllVibes.map(row => row.id);
      vibeCondition = eventIds.length > 0 ? { id: { in: eventIds } } : { id: 'no-matches' };
    }

    if (genreCondition) AND.push(genreCondition);
    if (vibeCondition) AND.push(vibeCondition);

    const whereWithFilters = AND.length > 0 ? { AND } : {};

    // Determine sort order based on sortBy parameter
    let orderBy: Prisma.EventOrderByWithRelationInput = { startAt: 'asc' }; // default

    if (dto.sortBy === 'likes') {
      orderBy = { likes: 'desc' };
    } else if (dto.sortBy === 'time') {
      orderBy = { startAt: 'asc' };
    } else if (dto.sortBy === 'distance') {
      // For distance sorting, we'll handle it after merging with ETA data
      // For now, use default time sorting and sort by ETA later
      orderBy = { startAt: 'asc' };
    }

    const requestedTake = dto.take || 20;

    // Fetch one extra event to determine if there are more
    const events = await this.findAll({
      skip: dto.skip,
      take: requestedTake + 1,
      where: whereWithFilters,
      orderBy: orderBy,
      ids: personalizedEventIndices, // If personalized, limit to those IDs
      userId, // Pass userId for match score
    });

    // Check if we got more than requested
    const hasMore = events.length > requestedTake;

    // Return only the requested amount
    const eventsToReturn = hasMore ? events.slice(0, requestedTake) : events;

    const whereWithoutGenre = AND.filter((c) => c !== genreCondition);
    const eventsForGenres = await this.findAll({
      where: whereWithoutGenre.length > 0 ? { AND: whereWithoutGenre } : {},
    });

    const availableGenresSet = new Set<string>();
    eventsForGenres.forEach((e) => {
      e.lineup?.forEach((l) => {
        const id = l.artist.genre?.id;
        if (id) availableGenresSet.add(id);
      });
    });

    const whereWithoutVibe = AND.filter((c) => c !== vibeCondition);
    const eventsForVibes = await this.findAll({
      where: whereWithoutVibe.length > 0 ? { AND: whereWithoutVibe } : {},
    });

    const availableVibesSet = new Set<string>();
    eventsForVibes.forEach((e) => {
      e.lineup?.forEach((l) => {
        l.artist.facets?.forEach((f) => {
          const id = f.facet.id;
          availableVibesSet.add(id);
        });
      });
    });

    return {
      events: eventsToReturn,
      availableGenres: Array.from(availableGenresSet),
      availableVibes: Array.from(availableVibesSet),
      hasMore,
    };
  }

  /**
   * Temporary implementation for personalized events
   * Returns random events from the database
   * TODO: Replace with AI-based personalization later
   */
  private async getPersonalizedEvents(
    dto: SearchEventDto,
    userId?: string,
  ): Promise<SearchEventResultDto> {
    console.log('Getting personalized events for user:', userId);

    if (!userId) {
      throw new Error('User ID is required for personalized events');
    }

    // Build where condition for random events
    const where: Prisma.EventWhereInput = {};

    let festivalId: string | null = null;

    // Add festival filter if user has selected a festival 
    if (userId) {
      const userFestivalSelection =
        await this.prisma.userFestivalSelection.findUnique({
          where: { userId },
          select: { festivalId: true },
        });

      if (userFestivalSelection) {
        festivalId = userFestivalSelection.festivalId;
        where.festivalId = festivalId;
        console.log('Filtering by festival:', festivalId);

        // Debug: Let's check if this festival actually has events
        const eventCount = await this.prisma.event.count({
          where: { festivalId: festivalId }
        });
        console.log(`Festival ${festivalId} has ${eventCount} total events in DB`);
      } else {
        console.log('No festival selection found for user:', userId);
      }
    } else {
      console.log('No userId provided for personalized events');
    }

    // Filter to only events that have recommendations for this user
    const userRecommendations = await this.prisma.recommendation.findMany({
      where: {
        userId,
        ...(festivalId && {
          event: {
            festivalId,
          },
        }),
      },
      orderBy: {
        score: 'desc',
      },
      select: {
        eventId: true,
      },
    });

    const recommendedEventIds = userRecommendations.map(r => r.eventId);
    console.log(`Found ${recommendedEventIds.length} recommended events for user`);

    if (recommendedEventIds.length > 0) {
      where.id = { in: recommendedEventIds };
    } else {
      console.log('No recommendations found for user, returning empty result');
      return {
        events: [],
        availableGenres: [],
        availableVibes: [],
        hasMore: false,
      };
    }


    console.log('Query where condition:', JSON.stringify(where, null, 2));
    //console.log('Query parameters:', { skip: dto.skip || 0, take: dto.take || 20 });

    const requestedTake = dto.take || 20;

    // Use findAll with random ordering for better performance and proper typing
   /*  console.log('About to call findAll with params:', {
      skip: dto.skip || 0,
      take: requestedTake + 1,
      where,
      orderBy: { id: 'asc' }
    }); */

    // Fetch one extra event to determine if there are more
    const personalizedEvents = await this.findAll({
      //skip: dto.skip || 0,
      //take: requestedTake + 1,
      where,
      orderBy: { id: 'asc' }, // We'll randomize the IDs we select instead
      userId, // Pass userId for match score
    });

    console.log(`Found ${personalizedEvents.length} events after findAll query`);

    // Check if we got more than requested
    //const hasMore = personalizedEvents.length > requestedTake;

    // Return only the requested amount
    //const eventsToReturn = hasMore ? personalizedEvents.slice(0, requestedTake) : personalizedEvents;

    // Get available filters efficiently by using the events we found
    const availableGenresSet = new Set<string>();
    const availableVibesSet = new Set<string>();

    // Use the events to populate filters
    personalizedEvents.forEach((e) => {
      e.lineup?.forEach((l) => {
        const genreId = l.artist.genre?.id;
        if (genreId) availableGenresSet.add(genreId);

        l.artist.facets?.forEach((f) => {
          const vibeId = f.facet.id;
          availableVibesSet.add(vibeId);
        });
      });
    });

    console.log(`Returning ${personalizedEvents.length} personalized events${festivalId ? ' (festival-filtered)' : ''}`);
    console.log('Available genres:', Array.from(availableGenresSet));
    console.log('Available vibes:', Array.from(availableVibesSet));

    const hasMore = true;

    return {
      events: personalizedEvents,
      availableGenres: Array.from(availableGenresSet),
      availableVibes: Array.from(availableVibesSet),
      hasMore,
    };
  }

  async findUpcoming(city?: string, limit = 20, skip = 0, userId?: string) {
    const where: Prisma.EventWhereInput = {
      startAt: {
        gte: new Date(),
      },
    };

    if (city) {
      where.city = {
        contains: city,
        mode: 'insensitive',
      };
    }

    // Add festival selection filter if user has selected a festival
    if (userId) {
      const userFestivalSelection =
        await this.prisma.userFestivalSelection.findUnique({
          where: { userId },
          select: { festivalId: true },
        });

      if (userFestivalSelection) {
        where.festivalId = userFestivalSelection.festivalId;
      }
    }

    return await this.findAll({
      skip: skip,
      take: limit,
      where,
      orderBy: { startAt: 'asc' },
      userId, // Pass userId for match score
    });
  }

  async findByArtist(artistId: string) {
    return this.prisma.event.findMany({
      where: {
        lineup: {
          some: {
            artistId,
          },
        },
      },
      include: {
        lineup: {
          where: {
            artistId,
          },
        },
      },
      orderBy: {
        startAt: 'asc',
      },
    });
  }

  async like(id: string) {
    return this.prisma.event.update({
      where: { id },
      data: {
        likes: { increment: 1 },
      },
    });
  }

  async dislike(id: string) {
    return this.prisma.event.update({
      where: { id },
      data: { likes: { decrement: 1 } },
    });
  }

  // New EventGenre and EventFacet management methods
  async updateEventTags(eventId: string) {
    // Get event with lineup
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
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
                facets: {
                  include: {
                    facet: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${eventId} not found`);
    }

    // Delete existing EventGenre and EventFacet entries
    await Promise.all([
      this.prisma.eventGenre.deleteMany({ where: { eventId } }),
      this.prisma.eventFacet.deleteMany({ where: { eventId } }),
    ]);

    // Calculate genre and facet weights from lineup
    const genreWeights = new Map<string, number>();
    const facetWeights = new Map<string, number>();

    for (const lineup of event.lineup) {
      const artist = lineup.artist;

      // Add genre weight
      if (artist.genreId) {
        const current = genreWeights.get(artist.genreId) || 0;
        genreWeights.set(artist.genreId, current + 1.0);
      }

      // Add subgenre weights (contribute to main genre)
      for (const artistSubgenre of artist.subgenres) {
        const subgenre = artistSubgenre.subgenre;
        const current = genreWeights.get(subgenre.genreId) || 0;
        genreWeights.set(
          subgenre.genreId,
          current + artistSubgenre.weight * 0.5,
        );
      }

      // Add facet weights
      for (const artistFacet of artist.facets) {
        const facetId = artistFacet.facet.id;
        const current = facetWeights.get(facetId) || 0;
        facetWeights.set(facetId, current + artistFacet.weight);
      }
    }

    // Create EventGenre entries
    const eventGenrePromises = Array.from(genreWeights.entries()).map(
      ([genreId, weight]) =>
        this.prisma.eventGenre.create({
          data: {
            eventId,
            genreId,
            weight: Math.min(weight, 5.0), // Cap at 5.0
          },
        }),
    );

    // Create EventFacet entries (top 5 facets only)
    const sortedFacets = Array.from(facetWeights.entries())
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5);

    const eventFacetPromises = sortedFacets.map(([facetId, weight]) =>
      this.prisma.eventFacet.create({
        data: {
          eventId,
          facetId,
          weight,
        },
      }),
    );

    await Promise.all([...eventGenrePromises, ...eventFacetPromises]);

    return {
      eventGenres: eventGenrePromises.length,
      eventFacets: eventFacetPromises.length,
    };
  }

  async getEventGenres(eventId: string) {
    return this.prisma.eventGenre.findMany({
      where: { eventId },
      include: { genre: true },
      orderBy: { weight: 'desc' },
    });
  }

  async getEventFacets(eventId: string) {
    return this.prisma.eventFacet.findMany({
      where: { eventId },
      include: { facet: true },
      orderBy: { weight: 'desc' },
    });
  }

  async updateEventGenres(
    eventId: string,
    genres: { genreId: string; weight: number }[],
  ) {
    // Delete existing EventGenre entries
    await this.prisma.eventGenre.deleteMany({ where: { eventId } });

    // Create new ones
    await this.prisma.eventGenre.createMany({
      data: genres.map((g) => ({ eventId, ...g })),
    });

    return this.getEventGenres(eventId);
  }

  async updateEventFacets(
    eventId: string,
    facets: { facetId: string; weight: number }[],
  ) {
    // Delete existing EventFacet entries
    await this.prisma.eventFacet.deleteMany({ where: { eventId } });

    // Create new ones
    await this.prisma.eventFacet.createMany({
      data: facets.map((f) => ({ eventId, ...f })),
    });

    return this.getEventFacets(eventId);
  }

}
