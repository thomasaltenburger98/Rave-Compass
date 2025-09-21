import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FeedbackService } from '../feedback/feedback.service';
import {
  RecommendArtistsDto,
  RecommendEventsDto,
  ArtistRecommendation,
  EventRecommendation,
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
}
