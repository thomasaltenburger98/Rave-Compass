import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FeedbackService } from '../feedback/feedback.service';
import { MlService } from '../ml/ml.service';
import {
  RecommendArtistsDto,
  RecommendEventsDto,
  ArtistRecommendation,
  EventRecommendation,
  CreateRecommendationDto,
  CreateRecommendationEvidenceDto,
  SaveRecommendationDto,
} from './dto/recommend.dto';
import { FeedbackAction } from '@prisma/client';

interface UserProfile {
  genreScores: { [genreId: string]: number };
  subgenreScores: { [subgenreId: string]: number };
  facetScores: { [facetId: string]: number };
}

interface RecommendationReason {
  subgenres: Array<{ id: string; label: string; score: number }>;
  facets: Array<{ id: string; label: string; score: number }>;
  genre?: { id: string; label: string; score: number };
}

@Injectable()
export class RecommendService {
  private readonly logger = new Logger(RecommendService.name);

  constructor(
    private prisma: PrismaService,
    private feedbackService: FeedbackService,
    private mlService: MlService,
  ) {}

  async recommendArtists(
    dto: RecommendArtistsDto,
  ): Promise<ArtistRecommendation[]> {
    // Get user profile with fine-grained scores
    const profile = await this.feedbackService.getUserProfile(dto.userId);

    if (
      Object.keys(profile.subgenreScores).length === 0 &&
      Object.keys(profile.facetScores).length === 0
    ) {
      // No profile yet, return popular artists
      return this.getPopularArtists(dto.limit);
    }

    // Get user's feedback history to exclude
    const userFeedback = await this.prisma.feedback.findMany({
      where: { userId: dto.userId },
      select: { artistId: true, action: true },
    });

    const likedArtistIds = new Set(
      userFeedback
        .filter((f) => f.action === FeedbackAction.LIKE)
        .map((f) => f.artistId),
    );

    const seenArtistIds = new Set(userFeedback.map((f) => f.artistId));

    // Add explicitly excluded IDs
    if (dto.excludeIds) {
      dto.excludeIds.forEach((id) => seenArtistIds.add(id));
    }

    // Get all artists with detailed tags
    const artists = await this.prisma.artist.findMany({
      where: {
        id: { notIn: Array.from(seenArtistIds) },
      },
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
    });

    // Score each artist using fine-grained system
    const scoredArtists = artists.map((artist) => {
      const scoreDetails = this.calculateArtistScore(artist, profile);

      return {
        artist,
        score: scoreDetails.totalScore,
        reason: this.generateArtistReason(scoreDetails.reasons),
        scoreDetails,
      };
    });

    // Sort by score and take top N
    const topArtists = scoredArtists
      .sort((a, b) => b.score - a.score)
      .slice(0, dto.limit);

    // Check for exploration slots (every 7th recommendation)
    const recommendations = topArtists.map((item, index) => {
      const isExplorationSlot = (index + 1) % 7 === 0;

      if (isExplorationSlot) {
        // Find exploration candidate from same genre but different subgenres
        const explorationCandidate = this.findExplorationCandidate(
          item.artist,
          artists,
          profile,
          seenArtistIds,
        );

        if (explorationCandidate) {
          return {
            artist: explorationCandidate.artist,
            score: explorationCandidate.score,
            reason: `🔍 Exploration: ${explorationCandidate.reason}`,
          };
        }
      }

      return {
        artist: item.artist,
        score: item.score,
        reason: item.reason,
      };
    });

    return recommendations;
  }

  private calculateArtistScore(
    artist: any,
    profile: UserProfile,
  ): {
    totalScore: number;
    reasons: RecommendationReason;
  } {
    let score = 0;
    const reasons: RecommendationReason = {
      subgenres: [],
      facets: [],
    };

    // SubGenre scoring (STRONG impact)
    for (const artistSubgenre of artist.subgenres) {
      const subgenreId = artistSubgenre.subgenreId;
      const weight = artistSubgenre.weight;
      const userScore = profile.subgenreScores[subgenreId] || 0;

      const contribution = weight * userScore;
      score += contribution;

      if (Math.abs(contribution) > 0.1) {
        // Only include significant contributions
        reasons.subgenres.push({
          id: subgenreId,
          label: artistSubgenre.subgenre.label,
          score: userScore,
        });
      }
    }

    // Facet scoring (STRONG impact)
    for (const artistFacet of artist.facets) {
      const facetId = artistFacet.facetId;
      const weight = artistFacet.weight;
      const userScore = profile.facetScores[facetId] || 0;

      const contribution = weight * userScore;
      score += contribution;

      if (Math.abs(contribution) > 0.1) {
        reasons.facets.push({
          id: facetId,
          label: artistFacet.facet.label,
          score: userScore,
        });
      }
    }

    // Genre scoring (WEAK bonus)
    if (artist.genreId && profile.genreScores[artist.genreId]) {
      const genreScore = profile.genreScores[artist.genreId];
      const genreBonus = genreScore * 0.2; // Small multiplier
      score += genreBonus;

      if (Math.abs(genreBonus) > 0.05) {
        reasons.genre = {
          id: artist.genreId,
          label: artist.genre?.label || artist.genreId,
          score: genreScore,
        };
      }
    }

    // Sort reasons by impact
    reasons.subgenres.sort((a, b) => Math.abs(b.score) - Math.abs(a.score));
    reasons.facets.sort((a, b) => Math.abs(b.score) - Math.abs(a.score));

    return { totalScore: score, reasons };
  }

  private findExplorationCandidate(
    currentArtist: any,
    allArtists: any[],
    profile: UserProfile,
    seenArtistIds: Set<string>,
  ) {
    // Find artists from same genre but different subgenres
    const sameGenreArtists = allArtists.filter(
      (artist) =>
        artist.genreId === currentArtist.genreId &&
        !seenArtistIds.has(artist.id) &&
        artist.id !== currentArtist.id,
    );

    // Find artists with subgenres that user hasn't strongly disliked
    const explorationCandidates = sameGenreArtists.filter((artist) => {
      return artist.subgenres.some((as) => {
        const userScore = profile.subgenreScores[as.subgenreId] || 0;
        return userScore >= -0.5; // Not strongly disliked
      });
    });

    if (explorationCandidates.length === 0) {
      return null;
    }

    // Score exploration candidates
    const scoredCandidates = explorationCandidates.map((artist) => {
      const scoreDetails = this.calculateArtistScore(artist, profile);
      return {
        artist,
        score: scoreDetails.totalScore,
        reason: this.generateArtistReason(scoreDetails.reasons),
      };
    });

    // Return best exploration candidate
    return scoredCandidates.sort((a, b) => b.score - a.score)[0];
  }

  async recommendEvents(
    dto: RecommendEventsDto,
  ): Promise<EventRecommendation[]> {
    // Get user profile
    const profile = await this.feedbackService.getUserProfile(dto.userId);

    // Build event query
    const where: any = {};

    if (dto.city) {
      where.city = {
        contains: dto.city,
        mode: 'insensitive',
      };
    }

    if (dto.from || dto.to) {
      where.startAt = {};
      if (dto.from) {
        where.startAt.gte = new Date(dto.from);
      }
      if (dto.to) {
        where.startAt.lte = new Date(dto.to);
      }
    } else {
      // Default to upcoming events
      where.startAt = {
        gte: new Date(),
      };
    }

    // Get events with detailed lineup
    const events = await this.prisma.event.findMany({
      where,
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
      orderBy: {
        startAt: 'asc',
      },
    });

    if (
      Object.keys(profile.subgenreScores).length === 0 &&
      Object.keys(profile.facetScores).length === 0
    ) {
      // No profile yet, return events sorted by date
      return events.slice(0, dto.limit).map((event) => ({
        event,
        score: 0,
        reason: 'Upcoming event',
        topArtists: event.lineup.slice(0, 3).map((l) => l.artist.name),
      }));
    }

    // Score each event based on lineup
    const scoredEvents = events.map((event) => {
      const artistScores: { name: string; score: number }[] = [];

      for (const lineup of event.lineup) {
        const scoreDetails = this.calculateArtistScore(lineup.artist, profile);
        artistScores.push({
          name: lineup.artist.name,
          score: scoreDetails.totalScore,
        });
      }

      // Sort artists by score
      artistScores.sort((a, b) => b.score - a.score);

      // Calculate event score (average of top 3 artists or all if less)
      const topN = Math.min(3, artistScores.length);
      const eventScore =
        topN > 0
          ? artistScores.slice(0, topN).reduce((sum, a) => sum + a.score, 0) /
            topN
          : 0;

      // Apply proximity boost (events happening sooner get a small boost)
      const daysUntilEvent = Math.max(
        0,
        (new Date(event.startAt).getTime() - Date.now()) /
          (1000 * 60 * 60 * 24),
      );
      const proximityBoost = daysUntilEvent < 7 ? 0.1 : 0;

      return {
        event,
        score: eventScore + proximityBoost,
        topArtists: artistScores.slice(0, 3).map((a) => a.name),
      };
    });

    // Sort by score and take top N
    const topEvents = scoredEvents
      .sort((a, b) => b.score - a.score)
      .slice(0, dto.limit);

    // Get top user preferences for reasons
    const topSubgenres = await this.feedbackService.getTopSubgenres(
      dto.userId,
      3,
    );
    const topFacets = await this.feedbackService.getTopFacets(dto.userId, 3);

    return topEvents.map(({ event, score, topArtists }) => ({
      event,
      score,
      reason: this.generateEventReason(topArtists, topSubgenres, topFacets),
      topArtists,
    }));
  }

  private async getPopularArtists(
    limit: number,
  ): Promise<ArtistRecommendation[]> {
    const artists = await this.prisma.artist.findMany({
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
        _count: {
          select: {
            feedbacks: true,
            lineups: true,
          },
        },
      },
      orderBy: [
        { feedbacks: { _count: 'desc' } },
        { lineups: { _count: 'desc' } },
      ],
      take: limit,
    });

    return artists.map((artist) => ({
      artist,
      score: 0,
      reason:
        'Popular artist - start giving feedback to get personalized recommendations!',
    }));
  }

  private generateArtistReason(reasons: RecommendationReason): string {
    const positiveSubgenres = reasons.subgenres
      .filter((s) => s.score > 0)
      .slice(0, 2);
    const positiveFacets = reasons.facets
      .filter((f) => f.score > 0)
      .slice(0, 2);

    const parts: string[] = [];

    if (positiveSubgenres.length > 0) {
      const genres = positiveSubgenres.map((s) => s.label).join(' & ');
      parts.push(`${genres}`);
    }

    if (positiveFacets.length > 0) {
      const facets = positiveFacets.map((f) => f.label).join(' & ');
      parts.push(`${facets} style`);
    }

    if (parts.length === 0) {
      return 'Recommended for you';
    }

    return `Matches your taste: ${parts.join(' + ')}`;
  }

  private generateEventReason(
    topArtists: string[],
    topSubgenres: any[],
    topFacets: any[],
  ): string {
    if (topArtists.length > 0) {
      const artists = topArtists.slice(0, 2).join(' & ');
      return `Features ${artists}`;
    }

    const subgenreLabels = topSubgenres
      .filter((s) => s.score > 0)
      .slice(0, 2)
      .map((s) => s.subgenre?.label)
      .filter(Boolean);

    if (subgenreLabels.length > 0) {
      return `Perfect for ${subgenreLabels.join(' & ')} lovers`;
    }

    return 'Recommended event';
  }

  async scoreArtist(userId: string, artistId: string): Promise<number> {
    const profile = await this.feedbackService.getUserProfile(userId);

    const artist = await this.prisma.artist.findUnique({
      where: { id: artistId },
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
    });

    if (!artist) {
      return 0;
    }

    const scoreDetails = this.calculateArtistScore(artist, profile);
    return scoreDetails.totalScore;
  }

  async scoreEvent(userId: string, eventId: string): Promise<number> {
    const profile = await this.feedbackService.getUserProfile(userId);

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

    if (!event || event.lineup.length === 0) {
      return 0;
    }

    const artistScores: number[] = [];

    for (const lineup of event.lineup) {
      const scoreDetails = this.calculateArtistScore(lineup.artist, profile);
      artistScores.push(scoreDetails.totalScore);
    }

    // Sort and take average of top 3
    artistScores.sort((a, b) => b - a);
    const topN = Math.min(3, artistScores.length);

    return topN > 0
      ? artistScores.slice(0, topN).reduce((sum, s) => sum + s, 0) / topN
      : 0;
  }

  // New Recommendation persistence methods
  async saveRecommendation(dto: SaveRecommendationDto) {
    // Check if recommendation already exists
    const existing = await this.prisma.recommendation.findUnique({
      where: {
        userId_eventId: {
          userId: dto.userId,
          eventId: dto.eventId,
        },
      },
    });

    if (existing) {
      // Update existing recommendation
      await this.prisma.recommendationEvidence.deleteMany({
        where: { recommendationId: existing.id },
      });

      const updatedRecommendation = await this.prisma.recommendation.update({
        where: { id: existing.id },
        data: {
          score: dto.score,
          rank: dto.rank,
          rationale: dto.rationale,
        },
      });

      // Create new evidence
      for (const evidence of dto.evidence) {
        await this.prisma.recommendationEvidence.create({
          data: {
            recommendationId: updatedRecommendation.id,
            ...evidence,
          },
        });
      }

      return this.getRecommendation(updatedRecommendation.id);
    } else {
      // Create new recommendation
      const recommendation = await this.prisma.recommendation.create({
        data: {
          userId: dto.userId,
          eventId: dto.eventId,
          score: dto.score,
          rank: dto.rank,
          rationale: dto.rationale,
        },
      });

      // Create evidence
      for (const evidence of dto.evidence) {
        await this.prisma.recommendationEvidence.create({
          data: {
            recommendationId: recommendation.id,
            ...evidence,
          },
        });
      }

      return this.getRecommendation(recommendation.id);
    }
  }

  async getRecommendation(id: string) {
    return this.prisma.recommendation.findUnique({
      where: { id },
      include: {
        user: true,
        event: {
          include: {
            lineup: {
              include: {
                artist: true,
              },
            },
          },
        },
        evidence: {
          include: {
            artist: true,
            genre: true,
            facet: true,
          },
        },
      },
    });
  }

  async getUserRecommendations(userId: string, limit = 20) {
    return this.prisma.recommendation.findMany({
      where: { userId },
      include: {
        event: {
          include: {
            lineup: {
              include: {
                artist: true,
              },
            },
          },
        },
        evidence: {
          include: {
            artist: true,
            genre: true,
            facet: true,
          },
        },
      },
      orderBy: [{ score: 'desc' }, { createdAt: 'desc' }],
      take: limit,
    });
  }

  async getEventRecommendations(eventId: string, limit = 20) {
    return this.prisma.recommendation.findMany({
      where: { eventId },
      include: {
        user: true,
        evidence: {
          include: {
            artist: true,
            genre: true,
            facet: true,
          },
        },
      },
      orderBy: [{ score: 'desc' }, { createdAt: 'desc' }],
      take: limit,
    });
  }

  async deleteRecommendation(userId: string, eventId: string) {
    const recommendation = await this.prisma.recommendation.findUnique({
      where: {
        userId_eventId: {
          userId,
          eventId,
        },
      },
    });

    if (!recommendation) {
      return null;
    }

    // Delete evidence first (cascade should handle this, but being explicit)
    await this.prisma.recommendationEvidence.deleteMany({
      where: { recommendationId: recommendation.id },
    });

    // Delete recommendation
    await this.prisma.recommendation.delete({
      where: { id: recommendation.id },
    });

    return recommendation;
  }

  async getRecommendationStats(userId: string) {
    const [total, highScore, averageScore] = await Promise.all([
      this.prisma.recommendation.count({ where: { userId } }),
      this.prisma.recommendation.findFirst({
        where: { userId },
        orderBy: { score: 'desc' },
        select: { score: true },
      }),
      this.prisma.recommendation.aggregate({
        where: { userId },
        _avg: { score: true },
      }),
    ]);

    return {
      total,
      highScore: highScore?.score || 0,
      averageScore: averageScore._avg.score || 0,
    };
  }

  // Artist Feed with ML Service Integration
  async getFeed(params: { userId?: string; limit?: number; skip?: number; take?: number }) {
    const { userId, limit, skip, take } = params;

    // Use take parameter first, then limit, then default
    const takeParam = take || limit || 10;

    // Require userId for personalized feed
    if (!userId) {
      this.logger.warn('[getFeed] No userId provided, cannot generate personalized feed');
      return [];
    }

    // Get user and festival context
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { festivalSelection: true },
    });
    const festivalId = user?.festivalSelection?.festivalId;

    this.logger.log(`[getFeed] user: ${userId}, festivalId: ${festivalId}, take: ${takeParam}`);

    // Check if ML Service is available
    const mlServiceAvailable = await this.mlService.isServiceAvailable();
    
    if (!mlServiceAvailable) {
      this.logger.warn('[getFeed] ML Service unavailable, falling back to legacy feed');
      return this.getFeedFallback(params);
    }

    // Check user feedback count
    const feedbackCount = await this.prisma.userArtistFeedback.count({
      where: { userId },
    });

    this.logger.log(`[getFeed] User has ${feedbackCount} feedbacks`);

    // Initialize onboarding if not exists (for both cold and warm users)
    const hasOnboarding = await this.mlService.checkOnboardingStatus(userId);
    if (!hasOnboarding) {
      this.logger.log('[getFeed] Initializing ML onboarding session');
      try {
        await this.mlService.startOnboarding(userId, 25);
        // Save session to disk immediately so it can be loaded on subsequent requests
        await this.mlService.saveOnboardingSession(userId);
        this.logger.log('[getFeed] ML onboarding session saved to disk');
      } catch (error) {
        this.logger.error('[getFeed] Failed to start onboarding, using fallback', error);
        return this.getFeedFallback(params);
      }
    } else {
      // Session exists, ensure it's loaded in ML Service memory
      // (Important: ML Service may have restarted, losing in-memory sessions)
      try {
        await this.mlService.ensureOnboardingLoaded(userId);
        this.logger.log('[getFeed] ML onboarding session loaded/verified');
      } catch (error) {
        this.logger.warn('[getFeed] Failed to load ML session, reinitializing', error);
        // Session file might be corrupted or missing, create new one
        try {
          await this.mlService.startOnboarding(userId, 25);
          // Save session to disk immediately
          await this.mlService.saveOnboardingSession(userId);
          this.logger.log('[getFeed] ML onboarding session reinitialized and saved');
        } catch (startError) {
          this.logger.error('[getFeed] Failed to reinitialize onboarding, using fallback', startError);
          return this.getFeedFallback(params);
        }
      }
    }

    // Get artist recommendations from ML Service onboarding (exploration for cold start, personalized for warm users)
    let mlBatch;
    try {
      mlBatch = await this.mlService.getNextArtistBatch(userId, takeParam, festivalId);
      this.logger.log(`[getFeed] ML Service returned ${mlBatch.artists.length} artists in ${mlBatch.artists[0].phase || 'unknown'} phase`);
    } catch (error) {
      this.logger.error('[getFeed] Failed to get ML batch, using fallback', error);
      return this.getFeedFallback(params);
    }

    // If ML Service returns no artists or session is completed, use fallback
    if (mlBatch.status === 'completed' || mlBatch.artists.length === 0) {
      this.logger.log('[getFeed] ML onboarding completed or no artists returned, using fallback');
      return this.getFeedFallback(params);
    }

    this.logger.log(`[getFeed] Received ${mlBatch.artists.length} artists from ML Service`);

    // DEBUG: Log raw ML response
    this.logger.debug(`[getFeed] Raw ML artists: ${JSON.stringify(mlBatch.artists.map(a => ({name: a.artist, id: a.artist_id})))}`);

    // Gather already swiped artist IDs
    const swipedArtistIds: string[] = (
      await this.prisma.userArtistFeedback.findMany({
        where: { userId },
        select: { artistId: true },
      })
    ).map((f) => f.artistId);

    // Enrich ML recommendations with database info
    const feedItems: any[] = [];
    if (mlBatch.artists.length === 0 ) {
      this.logger.warn('[getFeed] ML Service returned empty artist list, using fallback');
      return this.getFeedFallback(params);
    }

    for (const mlArtist of mlBatch.artists) {
      // Skip if artist_id is null (ML Service error)
      if (!mlArtist.artist_id) {
        this.logger.warn(`[getFeed] Skipping artist with null ID: ${mlArtist.artist}`);
        continue;
      }

      // Skip if already swiped
      if (swipedArtistIds.includes(mlArtist.artist_id)) {
        this.logger.debug(`[getFeed] Skipping already swiped artist: ${mlArtist.artist}`);
        continue;
      }

      // Find best lineup entry for this artist
      const lineup = await this.prisma.lineup.findFirst({
        where: {
          artistId: mlArtist.artist_id,
          ...(festivalId ? { event: { festivalId } } : {}),
          artist: {
            OR: [
              { spotifyId: { not: null } },
              { soundcloudUrl: { not: null } },
            ],
          },
        },
        include: {
          artist: {
            include: {
              genre: true,
              subgenres: { include: { subgenre: true } },
              facets: { include: { facet: true } },
            },
          },
          event: true,
        },
        orderBy: { event: { startAt: 'asc' } }, // Prefer upcoming events
      });

      if (!lineup) {
        this.logger.debug(`[getFeed] No lineup found for artist: ${mlArtist.artist}`);
        continue;
      }

      const artist = lineup.artist;
      const event = lineup.event;

      // Calculate score based on ML phase + user profile
      let score = this.calculateMLPhaseScore(mlArtist.phase, mlBatch.progress.percentage);
      
      // Optionally refine with local scoring
      const profile = await this.feedbackService.getUserProfile(userId);
      if (profile && artist) {
        const scoreDetails = this.calculateArtistScore(artist, profile);
        // Blend ML phase score with local score (70% ML, 30% local)
        score = score * 0.7 + Math.max(0, Math.min(1, scoreDetails.totalScore)) * 0.3;
      }

      const track = {
        id: `track_${artist.id}`,
        artistId: artist.id,
        title: `Live Set at ${event.name}`,
        source: artist.soundcloudUrl ? 'soundcloud' : 'spotify',
        previewUrl: artist.soundcloudUrl,
        embedHtml: artist.soundcloudUrl
          ? `<iframe width="100%" height="450" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=${encodeURIComponent(artist.soundcloudUrl)}&color=%23ff5500&auto_play=false&hide_related=false&show_comments=true&show_user=true&show_reposts=false&show_teaser=true"></iframe>`
          : null,
      };

      feedItems.push({
        lastPaginationReached: false, // ML Service manages pagination
        track,
        artist: {
          id: artist.id,
          name: artist.name,
          soundcloudUrl: artist.soundcloudUrl,
          spotifyId: artist.spotifyId,
          genre_str: artist.genre?.label,
          facets: artist.facets?.map((af) => ({
            artistId: artist.id,
            facetId: af.facetId,
            weight: af.weight,
            facet: {
              id: af.facet.id,
              label: af.facet.label,
            },
          })),
        },
        event: {
          id: event.id,
          name: event.name,
          city: event.city,
          startAt: event.startAt.toISOString(),
          venue: event.venue,
        },
        score,
        mlPhase: mlArtist.phase,
        mlCluster: mlArtist.cluster_id,
      });
    }

    // If no valid feed items were created, fall back to legacy feed
    if (feedItems.length === 0) {
      this.logger.warn('[getFeed] ML Service returned no valid artists, using fallback');
      return this.getFeedFallback(params);
    }

    this.logger.log(`[getFeed] Returning ${feedItems.length} feed items`);
    return feedItems;
  }

  /**
   * Calculate score based on ML Service phase and progress
   */
  private calculateMLPhaseScore(phase: string, progressPercentage: number): number {
    const baseScore = 0.5;
    
    switch (phase) {
      case 'exploration':
        // High variance during exploration (0.4 - 0.8)
        return baseScore + (Math.random() * 0.4 - 0.2);
      
      case 'refinement':
        // Medium-high scores during refinement (0.6 - 0.9)
        return 0.6 + (progressPercentage / 100) * 0.3;
      
      case 'precision':
        // High scores during precision (0.7 - 0.95)
        return 0.7 + (progressPercentage / 100) * 0.25;
      
      default:
        return baseScore;
    }
  }

  /**
   * Fallback: Legacy feed implementation (database-only)
   */
  private async getFeedFallback(params: { userId?: string; limit?: number; skip?: number; take?: number }) {

    const { userId, limit, skip, take } = params;

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { festivalSelection: true },
    });
    const festivalId = user?.festivalSelection?.festivalId;

    this.logger.log('[getFeedFallback] user:', userId, 'festivalId:', festivalId);
    
    // Use take parameter first, then limit, then default
    const takeParam = take || limit || 10;

    // Gather swiped (existing feedback) artist ids for this user (if any)
    const swipedArtistIds: string[] = userId
      ? (
          await this.prisma.userArtistFeedback.findMany({
            where: { userId },
            select: { artistId: true },
          })
        ).map((f) => f.artistId)
      : [];

    // Base artist filter (must have at least a playback source)
    const artistFilter: any = {
      OR: [
        { spotifyId: { not: null } },
        { soundcloudUrl: { not: null } },
      ],
    };
    if (swipedArtistIds.length > 0) {
      artistFilter.id = { notIn: swipedArtistIds };
    }

    const baseWhere: any = {
      ...(festivalId ? { event: { festivalId } } : {}),
      artist: artistFilter,
    };

    // Count remaining (unswiped) entries for pagination detection
    const totalForFestival = await this.prisma.lineup.count({ where: baseWhere });

    // Query remaining lineups directly (artist + event) filtered by festival & unswiped
    const lineups = await this.prisma.lineup.findMany({
      skip: skip,
      take: takeParam,
      where: baseWhere,
      orderBy: [{ event: { startAt: 'desc' } }],
      include: {
        artist: {
          include: {
            genre: true,
            subgenres: { include: { subgenre: true } },
            facets: { include: { facet: true } },
          },
        },
        event: true,
      },
    });

    this.logger.log(`[getFeedFallback] Retrieved ${lineups.length} lineup entries for user ${userId}`);
    this.logger.log(`[getFeedFallback] total lineup entries for this filter: ${totalForFestival}`);

    // Get user profile for scoring if userId is provided
    let profile: UserProfile | null = null;
    if (userId) {
      profile = await this.feedbackService.getUserProfile(userId);
    }

    // Build feed items from lineups directly
    const isLastPage = (skip || 0) + lineups.length >= totalForFestival;
    const feedItems = lineups.map((l, index) => {
      const mainArtist = l.artist;
      const event = l.event;
      
      // Calculate score based on user profile or use default (descending bias by index)
      let score = 0.95 - index * 0.01; // smaller decrement since list is already flattened
      if (profile && mainArtist) {
        const scoreDetails = this.calculateArtistScore(mainArtist, profile);
        score = Math.max(0, Math.min(1, scoreDetails.totalScore));
      }

      const track = {
        id: `track_${mainArtist?.id || event.id}`,
        artistId: mainArtist?.id,
        title: `Live Set at ${event.name}`,
        source: mainArtist?.soundcloudUrl ? 'soundcloud' : 'spotify',
        previewUrl: mainArtist?.soundcloudUrl,
        embedHtml: mainArtist?.soundcloudUrl
          ? `<iframe width="100%" height="450" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=${encodeURIComponent(mainArtist.soundcloudUrl)}&color=%23ff5500&auto_play=false&hide_related=false&show_comments=true&show_user=true&show_reposts=false&show_teaser=true"></iframe>`
          : null,
      };

      return {
        lastPaginationReached: isLastPage,
        track,
        artist: mainArtist
          ? {
              id: mainArtist.id,
              name: mainArtist.name,
              soundcloudUrl: mainArtist.soundcloudUrl,
              spotifyId: mainArtist.spotifyId,
              genre_str: mainArtist.genre?.label,
              facets: mainArtist.facets?.map((af) => ({
                artistId: mainArtist.id,
                facetId: af.facetId,
                weight: af.weight,
                facet: {
                  id: af.facet.id,
                  label: af.facet.label,
                },
              })),
            }
          : null,
        event: {
          id: event.id,
          name: event.name,
          city: event.city,
          startAt: event.startAt.toISOString(),
          venue: event.venue,
        },
        score,
      };
    });

    return feedItems;
  }
}
