import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateEventDto,
  UpdateEventDto,
  SearchEventDto,
  SearchEventResultDto,
} from './dto/event.dto';
import { Prisma } from '@prisma/client';
import { Subject, interval, merge } from 'rxjs';
import { filter, map } from 'rxjs/operators';

@Injectable()
export class EventsService {
  constructor(private prisma: PrismaService) {}

  private commentSubject = new Subject<{ eventId: string; comment: any }>();

  commentStream(eventId: string) {
    // Heartbeat to keep SSE connections alive through proxies and RN fetch
    const heartbeat$ = interval(15000).pipe(
      map(() => ({
        data: JSON.stringify({ type: 'keepalive', message: 'ping' }),
      })),
    );

    console.log('Init stream for event:', eventId);
    const comments$ = this.commentSubject.pipe(
      filter((e) => e.eventId === eventId),
      map((e) => ({ data: JSON.stringify(e.comment) })),
    );

    this.commentSubject.subscribe({
      next: (e) => {
        console.log('NEW COMMENT:', e.comment);
      },
      error: (error) => {
        console.error('Error in comment stream:', error);
      },
    });

    return merge(heartbeat$, comments$);
  }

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
  }) {
    const { skip, take, where, orderBy } = params || {};

    const events = await this.prisma.event.findMany({
      skip: skip,
      take: take,
      where: where,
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
        EventRating: {
          select: {
            mood: true,
            capacity: true,
          },
        },
      },
    });

    // Add top 5 facets for each event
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

        return {
          ...event,
          facets: topFacets,
          mood: event.EventRating[0]?.mood,
          capacity: event.EventRating[0]?.capacity,
        };
      }),
    );
  }

  async findOne(id: string) {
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
        EventRating: {
          select: {
            mood: true,
            capacity: true,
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

    return {
      ...event,
      facets: topFacets,
      mood: event.EventRating[0]?.mood,
      capacity: event.EventRating[0]?.capacity,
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

    // If personalized events are requested, return random events temporarily
    if (dto.personalized) {
      console.log('Returning personalized events');
      return this.getPersonalizedEvents(dto, userId);
    }

    const AND: Prisma.EventWhereInput[] = [];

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
        startAt.gte = new Date(dto.from);
      }
      if (dto.to) {
        startAt.lte = new Date(dto.to);
      }
      AND.push({ startAt });
    }

    if (dto.q) {
      AND.push({
        OR: [
          { name: { contains: dto.q, mode: 'insensitive' } },
          { venue: { contains: dto.q, mode: 'insensitive' } },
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

    const vibeCondition =
      dto.vibes && dto.vibes.length > 0
        ? {
            lineup: {
              some: {
                artist: {
                  facets: {
                    some: { facetId: { in: dto.vibes } },
                  },
                },
              },
            },
          }
        : undefined;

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

    const events = await this.findAll({
      skip: dto.skip,
      take: dto.take || 20,
      where: whereWithFilters,
      orderBy: orderBy,
    });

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
      events,
      availableGenres: Array.from(availableGenresSet),
      availableVibes: Array.from(availableVibesSet),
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

    console.log('Query where condition:', JSON.stringify(where, null, 2));
    console.log('Query parameters:', { skip: dto.skip || 0, take: dto.take || 20 });

    // Use findAll with random ordering for better performance and proper typing
    console.log('About to call findAll with params:', {
      skip: dto.skip || 0,
      take: dto.take || 20,
      where,
      orderBy: { id: 'asc' }
    });

    const randomEvents = await this.findAll({
      skip: dto.skip || 0,
      take: dto.take || 20,
      where,
      orderBy: { id: 'asc' }, // We'll randomize the IDs we select instead
    });

    console.log(`Found ${randomEvents.length} events after findAll query`);

    // If we have events, shuffle them for randomness
    const shuffledEvents = randomEvents.sort(() => Math.random() - 0.5);

    // Get available filters efficiently by using the events we found
    const availableGenresSet = new Set<string>();
    const availableVibesSet = new Set<string>();

    // Use the random events to populate filters instead of loading all events
    shuffledEvents.forEach((e) => {
      e.lineup?.forEach((l) => {
        const genreId = l.artist.genre?.id;
        if (genreId) availableGenresSet.add(genreId);

        l.artist.facets?.forEach((f) => {
          const vibeId = f.facet.id;
          availableVibesSet.add(vibeId);
        });
      });
    });

    console.log(`Returning ${shuffledEvents.length} personalized events${festivalId ? ' (festival-filtered)' : ''}`);
    console.log('Available genres:', Array.from(availableGenresSet));
    console.log('Available vibes:', Array.from(availableVibesSet));

    return {
      events: shuffledEvents,
      availableGenres: Array.from(availableGenresSet),
      availableVibes: Array.from(availableVibesSet),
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

  async rateEvent(eventId: string, mood: number, capacity: number) {
    let newMood: number | undefined = undefined;
    let countMoodRated: number | undefined = undefined;
    let newCapacity: number | undefined = undefined;
    let countCapacityRated: number | undefined = undefined;
    // Exponential moving average weighting to emphasize recent ratings (~last 5)
    const RECENT_WEIGHT_ALPHA = 2 / 6; // 2/(N+1) where N=5

    if (mood) {
      const ratedMood = await this.prisma.eventRating.findFirst({
        where: { eventId },
      });
      countMoodRated = ratedMood?.countMoodRated;

      // If this is the first rating, just use the new mood value.
      // Otherwise, calculate the new average incrementally.
      if (
        ratedMood &&
        typeof ratedMood.mood === 'number' &&
        ratedMood.countMoodRated > 0
      ) {
        newMood =
          ratedMood.mood * (1 - RECENT_WEIGHT_ALPHA) +
          mood * RECENT_WEIGHT_ALPHA;
      } else {
        newMood = mood;
      }

      if (!ratedMood) {
        await this.prisma.eventRating.create({
          data: { eventId, mood, countMoodRated: 1 },
        });
      }
    }
    if (capacity) {
      const ratedCapacity = await this.prisma.eventRating.findFirst({
        where: { eventId },
      });
      countCapacityRated = ratedCapacity?.countCapacityRated;

      // If this is the first rating, just use the new mood value.
      // Otherwise, calculate the new average incrementally.
      if (
        ratedCapacity &&
        typeof ratedCapacity.capacity === 'number' &&
        ratedCapacity.countCapacityRated > 0
      ) {
        newCapacity =
          ratedCapacity.capacity * (1 - RECENT_WEIGHT_ALPHA) +
          capacity * RECENT_WEIGHT_ALPHA;
      } else {
        newCapacity = capacity;
      }

      if (!ratedCapacity) {
        await this.prisma.eventRating.create({
          data: { eventId, capacity, countCapacityRated: 1 },
        });
      }
    }

    const data = {};
    if (newMood !== undefined && countMoodRated !== undefined) {
      data['mood'] = newMood;
      data['countMoodRated'] = (countMoodRated ?? 0) + 1;
    }
    if (newCapacity !== undefined && countCapacityRated !== undefined) {
      data['capacity'] = newCapacity;
      data['countCapacityRated'] = (countCapacityRated ?? 0) + 1;
    }

    console.log(data);
    console.log(capacity);
    console.log(newCapacity);
    console.log(countCapacityRated);

    return this.prisma.eventRating.update({
      where: { eventId },
      data: data,
    });
  }

  async addComment(eventId: string, userId: string, comment: string) {
    const created = await this.prisma.eventComment.create({
      data: { eventId, userId, comment },
      include: {
        event: false,
        user: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    });

    // Create the complete comment object for SSE
    const commentForSSE = {
      id: created.id,
      userId: created.userId,
      eventId: created.eventId,
      userName: created.user?.email?.split('@')[0] || 'Anonymous', // Use email prefix as username
      userAvatar: undefined, // No avatar field in schema
      comment: created.comment,
      createdAt: created.createdAt.toISOString(),
      likes: 0,
      isLiked: false,
    };

    this.commentSubject.next({ eventId, comment: commentForSSE });
    return created;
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

  async getComments(eventId: string, skip = 0, take = 10) {
    const comments = await this.prisma.eventComment.findMany({
      where: { eventId },
      skip,
      take,
      orderBy: { createdAt: 'asc' } as any,
      include: {
        event: false,
        user: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    });

    // Transform to match Comment type structure
    return comments.map((comment) => ({
      id: comment.id,
      userId: comment.userId,
      eventId: comment.eventId,
      userName: comment.user?.email?.split('@')[0] || 'Anonymous',
      userAvatar: undefined,
      comment: comment.comment,
      createdAt: comment.createdAt.toISOString(),
      likes: 0,
      isLiked: false,
    }));
  }
}
