import {
  Injectable,
  ConflictException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MlService } from '../ml/ml.service';
import {
  CreateFeedbackDto,
  BatchFeedbackDto,
  CreateUserArtistFeedbackDto,
  BatchUserArtistFeedbackDto,
} from './dto/feedback.dto';
import { FeedbackAction, Feedback, SongFeedbackAction } from '@prisma/client';
import { ArtistsService } from '../artists/artists.service';

export interface GenreScores {
  [genreId: string]: number;
}

export interface SubgenreScores {
  [subgenreId: string]: number;
}

export interface FacetScores {
  [facetId: string]: number;
}

interface UserProfile {
  genreScores: GenreScores;
  subgenreScores: SubgenreScores;
  facetScores: FacetScores;
}

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);
  private userFeedbackCounts = new Map<string, number>();

  constructor(
    private prisma: PrismaService,
    private artistsService: ArtistsService,
    private mlService: MlService,
  ) {}

  async create(dto: CreateFeedbackDto) {
    // Check if feedback already exists
    const existing = await this.prisma.feedback.findUnique({
      where: {
        userId_artistId: {
          userId: dto.userId,
          artistId: dto.artistId,
        },
      },
    });

    if (existing) {
      // Update existing feedback if action changed
      if (existing.action !== dto.action) {
        const updated = await this.prisma.feedback.update({
          where: { id: existing.id },
          data: { action: dto.action },
        });
        await this.updateUserProfileIncremental(dto.userId);
        
        // Sync with ML Service
        await this.syncFeedbackWithMLService(dto.userId, dto.artistId, dto.action);
        
        return updated;
      }
      throw new ConflictException('Feedback already exists for this artist');
    }

    // Create new feedback
    const feedback = await this.prisma.feedback.create({
      data: dto,
      include: {
        artist: {
          include: {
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
    });

    // Update user profile after every feedback
    await this.updateUserProfileIncremental(dto.userId);

    // Sync with ML Service (non-blocking)
    await this.syncFeedbackWithMLService(dto.userId, dto.artistId, dto.action);

    return feedback;
  }

  /**
   * Sync feedback with ML Service for onboarding
   */
  private async syncFeedbackWithMLService(
    userId: string,
    artistId: string,
    action: FeedbackAction,
  ): Promise<void> {
    try {
      // Check if ML Service is available
      const isAvailable = await this.mlService.isServiceAvailable();
      if (!isAvailable) {
        this.logger.debug('[syncFeedback] ML Service unavailable, skipping sync');
        return;
      }

      // Get artist name for ML Service (it uses name, not ID)
      const artist = await this.prisma.artist.findUnique({
        where: { id: artistId },
        select: { name: true },
      });

      if (!artist) {
        this.logger.warn(`[syncFeedback] Artist not found: ${artistId}`);
        return;
      }

      // Submit to ML Service
      await this.mlService.submitOnboardingFeedback(
        userId,
        artist.name,
        artistId,
        action,
      );

      this.logger.log(
        `[syncFeedback] Successfully synced feedback to ML Service: ${artist.name} (${action})`,
      );
    } catch (error) {
      // Non-blocking: log error but don't fail the request
      this.logger.error(
        `[syncFeedback] Failed to sync feedback to ML Service:`,
        error.message,
      );
    }
  }

  /**
   * Sync UserArtistFeedback with ML Service for onboarding
   */
  private async syncUserArtistFeedbackWithMLService(
    userId: string,
    artistId: string,
    action: SongFeedbackAction,
  ): Promise<void> {
    this.logger.log(`[syncUserArtistFeedback] Starting sync for user ${userId}, artist ${artistId}, action ${action}`);
    try {
      // Check if ML Service is available
      const isAvailable = await this.mlService.isServiceAvailable();
      this.logger.log(`[syncUserArtistFeedback] ML Service available: ${isAvailable}`);
      if (!isAvailable) {
        this.logger.warn('[syncUserArtistFeedback] ML Service unavailable, skipping sync');
        return;
      }

      // Get artist name for ML Service (it uses name, not ID)
      const artist = await this.prisma.artist.findUnique({
        where: { id: artistId },
        select: { name: true },
      });

      if (!artist) {
        this.logger.warn(`[syncUserArtistFeedback] Artist not found: ${artistId}`);
        return;
      }

      // Convert SongFeedbackAction to FeedbackAction for ML Service
      const mlAction: 'LIKE' | 'DISLIKE' = action === SongFeedbackAction.LIKE ? 'LIKE' : 'DISLIKE';

      // Submit to ML Service
      await this.mlService.submitOnboardingFeedback(
        userId,
        artist.name,
        artistId,
        mlAction,
      );

      this.logger.log(
        `[syncUserArtistFeedback] Successfully synced feedback to ML Service: ${artist.name} (${mlAction})`,
      );
    } catch (error) {
      // Non-blocking: log error but don't fail the request
      this.logger.error(
        `[syncUserArtistFeedback] Failed to sync feedback to ML Service:`,
        error.message,
      );
    }
  }

  async createBatch(dto: BatchFeedbackDto) {
    const results: Feedback[] = [];

    for (const feedback of dto.feedbacks) {
      try {
        const result = await this.create({
          userId: dto.userId,
          artistId: feedback.artistId,
          action: feedback.action,
        });
        results.push(result);
      } catch (error) {
        this.logger.warn(
          `Failed to create feedback for artist ${feedback.artistId}: ${error.message}`,
        );
      }
    }

    // Force profile update after batch
    await this.updateUserProfile(dto.userId);

    return results;
  }

  async getUserFeedback(userId: string, limit = 50) {
    return this.prisma.feedback.findMany({
      where: { userId },
      include: {
        artist: {
          include: {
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
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async updateUserProfileIncremental(userId: string) {
    // Track feedback count per user
    const count = (this.userFeedbackCounts.get(userId) || 0) + 1;
    this.userFeedbackCounts.set(userId, count);

    // Update profile every 5 feedbacks
    if (count >= 5) {
      await this.updateUserProfile(userId);
      this.userFeedbackCounts.set(userId, 0);
    } else {
      // Always update for immediate effect
      await this.updateUserProfile(userId);
    }
  }

  async updateUserProfile(userId: string) {
    this.logger.log(`Updating fine-grained user profile for ${userId}`);

    // Get all user feedbacks with detailed artist info
    const feedbacks = await this.prisma.feedback.findMany({
      where: { userId },
      include: {
        artist: {
          include: {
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
    });

    if (feedbacks.length === 0) {
      return null;
    }

    // Initialize scores
    const profile: UserProfile = {
      genreScores: {},
      subgenreScores: {},
      facetScores: {},
    };

    // Process each feedback
    for (const feedback of feedbacks) {
      const isLike = feedback.action === FeedbackAction.LIKE;

      // Process SubGenres - STRONG impact
      for (const artistSubgenre of feedback.artist.subgenres) {
        const subgenreId = artistSubgenre.subgenreId;
        const weight = artistSubgenre.weight;

        if (!profile.subgenreScores[subgenreId]) {
          profile.subgenreScores[subgenreId] = 0;
        }

        if (isLike) {
          // LIKE: strong positive impact
          profile.subgenreScores[subgenreId] += weight * 1.0;
        } else {
          // DISLIKE: strong negative impact
          profile.subgenreScores[subgenreId] -= weight * 1.0;
        }
      }

      // Process Facets - STRONG impact
      for (const artistFacet of feedback.artist.facets) {
        const facetId = artistFacet.facetId;
        const weight = artistFacet.weight;

        if (!profile.facetScores[facetId]) {
          profile.facetScores[facetId] = 0;
        }

        if (isLike) {
          // LIKE: strong positive impact
          profile.facetScores[facetId] += weight * 1.0;
        } else {
          // DISLIKE: strong negative impact
          profile.facetScores[facetId] -= weight * 1.0;
        }
      }

      // Process Main Genre - WEAK impact
      if (feedback.artist.genreId) {
        const genreId = feedback.artist.genreId;

        if (!profile.genreScores[genreId]) {
          profile.genreScores[genreId] = 0;
        }

        if (isLike) {
          // LIKE: light positive impact
          profile.genreScores[genreId] += 0.3;
        } else {
          // DISLIKE: minimal negative impact (will be protected by genre guard)
          profile.genreScores[genreId] -= 0.1;
        }
      }
    }

    // Apply Genre Protection Guard
    profile.genreScores = this.applyGenreGuard(profile, userId);

    // Update or create user profile
    const savedProfile = await this.prisma.userGenreProfile.upsert({
      where: { userId },
      update: {
        genreScores: profile.genreScores,
        subgenreScores: profile.subgenreScores,
        facetScores: profile.facetScores,
        updatedAt: new Date(),
      },
      create: {
        userId,
        genreScores: profile.genreScores,
        subgenreScores: profile.subgenreScores,
        facetScores: profile.facetScores,
      },
    });

    this.logger.log(
      `Profile updated with ${Object.keys(profile.subgenreScores).length} subgenres, ${Object.keys(profile.facetScores).length} facets`,
    );
    return savedProfile;
  }

  /**
   * Genre Protection Guard: Prevents entire genres from being negative
   * if there are any positive subgenres within that genre
   */
  private applyGenreGuard(profile: UserProfile, userId: string): GenreScores {
    const protectedGenreScores = { ...profile.genreScores };

    // Group subgenres by main genre
    const genreToSubgenres: { [genreId: string]: string[] } = {
      techno: [
        'techno.peak',
        'techno.melodic',
        'techno.hypnotic',
        'techno.hard',
      ],
      house: ['house.tech', 'house.progressive', 'house.deep', 'house.afro'],
      trance: ['trance.uplifting', 'trance.psy', 'trance.progressive'],
      hard: ['hard.euphoric', 'hard.raw', 'hard.hardcore'],
      dnb: ['dnb.liquid', 'dnb.neuro', 'dnb.jumpup', 'dnb.dancefloor'],
    };

    // Check each genre for protection
    for (const [genreId, subgenreIds] of Object.entries(genreToSubgenres)) {
      let hasPositiveSubgenre = false;

      // Check if any subgenre in this genre has positive score
      for (const subgenreId of subgenreIds) {
        if (
          profile.subgenreScores[subgenreId] &&
          profile.subgenreScores[subgenreId] > 0
        ) {
          hasPositiveSubgenre = true;
          break;
        }
      }

      // If genre has positive subgenres, don't let genre score go below 0
      if (
        hasPositiveSubgenre &&
        protectedGenreScores[genreId] &&
        protectedGenreScores[genreId] < 0
      ) {
        this.logger.debug(
          `Genre guard protecting ${genreId}: setting to 0 (was ${protectedGenreScores[genreId]})`,
        );
        protectedGenreScores[genreId] = 0;
      }
    }

    return protectedGenreScores;
  }

  async getUserProfile(userId: string) {
    const profile = await this.prisma.userGenreProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      return {
        userId,
        genreScores: {},
        subgenreScores: {},
        facetScores: {},
      };
    }

    return {
      userId: profile.userId,
      genreScores: profile.genreScores as GenreScores,
      subgenreScores: profile.subgenreScores as SubgenreScores,
      facetScores: profile.facetScores as FacetScores,
      updatedAt: profile.updatedAt,
    };
  }

  async getTopSubgenres(userId: string, limit = 5) {
    const profile = await this.getUserProfile(userId);
    const subgenreScores = profile.subgenreScores;

    // Sort subgenres by score
    const sortedSubgenres = Object.entries(subgenreScores)
      .sort(([, a], [, b]) => b - a)
      .slice(0, limit)
      .map(([subgenreId, score]) => ({ subgenreId, score }));

    // Get subgenre details
    const subgenreIds = sortedSubgenres.map((s) => s.subgenreId);
    const subgenres = await this.prisma.subGenre.findMany({
      where: { id: { in: subgenreIds } },
      include: { genre: true },
    });

    const subgenreMap = new Map(subgenres.map((s) => [s.id, s]));

    return sortedSubgenres.map(({ subgenreId, score }) => ({
      subgenre: subgenreMap.get(subgenreId),
      score,
    }));
  }

  async getTopFacets(userId: string, limit = 5) {
    const profile = await this.getUserProfile(userId);
    const facetScores = profile.facetScores;

    // Sort facets by score
    const sortedFacets = Object.entries(facetScores)
      .sort(([, a], [, b]) => b - a)
      .slice(0, limit)
      .map(([facetId, score]) => ({ facetId, score }));

    // Get facet details
    const facetIds = sortedFacets.map((f) => f.facetId);
    const facets = await this.prisma.facet.findMany({
      where: { id: { in: facetIds } },
    });

    const facetMap = new Map(facets.map((f) => [f.id, f]));

    return sortedFacets.map(({ facetId, score }) => ({
      facet: facetMap.get(facetId),
      score,
    }));
  }

  async removeFeedback(userId: string, artistId: string) {
    const feedback = await this.prisma.feedback.findUnique({
      where: {
        userId_artistId: {
          userId,
          artistId,
        },
      },
    });

    if (!feedback) {
      return null;
    }

    await this.prisma.feedback.delete({
      where: { id: feedback.id },
    });

    // Update profile after deletion
    await this.updateUserProfile(userId);

    return feedback;
  }

  async getFeedbackStats(userId: string) {
    const [total, likes, dislikes] = await Promise.all([
      this.prisma.feedback.count({ where: { userId } }),
      this.prisma.feedback.count({
        where: { userId, action: FeedbackAction.LIKE },
      }),
      this.prisma.feedback.count({
        where: { userId, action: FeedbackAction.DISLIKE },
      }),
    ]);

    const topSubgenres = await this.getTopSubgenres(userId);
    const topFacets = await this.getTopFacets(userId);

    return {
      total,
      likes,
      dislikes,
      topSubgenres,
      topFacets,
    };
  }

  // New UserArtistFeedback methods
  async createUserArtistFeedback(dto: CreateUserArtistFeedbackDto) {
    if (!dto.userId) {
      throw new UnauthorizedException('No user id found');
    }
    console.log(
      '#### I AM HERE: createUserArtistFeedback (feedback.service.ts) ####',
    );
    // Check if feedback already exists
    const existing = await this.prisma.userArtistFeedback.findUnique({
      where: {
        userId_artistId: {
          userId: dto.userId,
          artistId: dto.artistId,
        },
      },
    });

    console.log('#### existing: ' + existing + ' ####');
    if (existing) {
      // Update existing feedback if action changed
      if (existing.action !== dto.action) {
        const updated = await this.prisma.userArtistFeedback.update({
          where: {
            userId_artistId: {
              userId: dto.userId,
              artistId: dto.artistId,
            },
          },
          data: {
            action: dto.action,
            source: dto.source,
          },
          include: {
            artist: true,
          },
        });

        // Send updated feedback to ML Service for onboarding
        await this.syncUserArtistFeedbackWithMLService(
          dto.userId,
          dto.artistId,
          dto.action,
        );

        return updated;
      }
      throw new ConflictException('User artist feedback already exists – new value updated');
    }

    // Create new feedback
    const feedback = await this.prisma.userArtistFeedback.create({
      data: {
        ...dto,
        userId: dto.userId,
      },
      include: {
        artist: true,
      },
    });

    // Send feedback to ML Service for onboarding
    await this.syncUserArtistFeedbackWithMLService(
      dto.userId,
      dto.artistId,
      dto.action,
    );

    return feedback; 
  }

  async createBatchUserArtistFeedback(dto: BatchUserArtistFeedbackDto) {
    const results: any[] = [];

    for (const feedback of dto.feedbacks) {
      try {
        const result = await this.createUserArtistFeedback({
          userId: dto.userId,
          artistId: feedback.artistId,
          action: feedback.action,
          source: feedback.source,
        });
        results.push(result);
      } catch (error) {
        this.logger.warn(
          `Failed to create user artist feedback for artist ${feedback.artistId}: ${error.message}`,
        );
      }
    }

    return results;
  }

  async getUserArtistFeedback(userId: string, limit = 50) {
    return this.prisma.userArtistFeedback.findMany({
      where: { userId },
      include: {
        artist: {
          include: {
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
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async removeUserArtistFeedback(userId: string, artistId: string) {
    const feedback = await this.prisma.userArtistFeedback.findUnique({
      where: {
        userId_artistId: {
          userId,
          artistId,
        },
      },
    });

    if (!feedback) {
      return null;
    }

    await this.prisma.userArtistFeedback.delete({
      where: {
        userId_artistId: {
          userId,
          artistId,
        },
      },
    });

    return feedback;
  }

  async getUserArtistFeedbackStats(userId: string) {
    const [total, likes, dislikes] = await Promise.all([
      this.prisma.userArtistFeedback.count({ where: { userId } }),
      this.prisma.userArtistFeedback.count({
        where: { userId, action: SongFeedbackAction.LIKE },
      }),
      this.prisma.userArtistFeedback.count({
        where: { userId, action: SongFeedbackAction.DISLIKE },
      }),
    ]);

    return {
      total,
      likes,
      dislikes,
    };
  }
}
