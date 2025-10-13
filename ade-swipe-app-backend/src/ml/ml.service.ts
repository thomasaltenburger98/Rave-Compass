import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { GenresService } from 'src/genres/genres.service';
import { FacetsService } from 'src/facets/facets.service';

export interface ArtistFeedbackData {
  artistId: string;
  artistName: string;
  action: 'LIKE' | 'DISLIKE';
  genres: string[];
  subgenres: string[];
  facets: string[];
}

export interface MLGenreProfileRequest {
  userId: string;
  //feedback: ArtistFeedbackData[];
}

export interface MLGenreProfileResponse {
  genreScores: Record<string, number>;
  subgenreScores: Record<string, number>;
  facetScores: Record<string, number>;
}

// Onboarding / Artist Sampling interfaces
export interface OnboardingStartRequest {
  user_id: string;
  n_clusters?: number;
}

export interface OnboardingStartResponse {
  status: string;
  user_id: string;
  total_artists: number;
  total_genres: number;
  n_clusters: number;
  message: string;
}

export interface OnboardingNextRequest {
  user_id: string;
  festival_id?: string;
}

export interface OnboardingNextResponse {
  status: 'success' | 'completed';
  artist?: string;
  artist_id?: string;
  genres?: string[];
  cluster_id?: number;
  phase?: 'exploration' | 'refinement' | 'precision';
  progress?: {
    current: number;
    total: number;
    percentage: number;
  };
  stats?: any;
}

export interface OnboardingNextBatchRequest {
  user_id: string;
  batch_size: number;
  festival_id?: string;
}

export interface OnboardingNextBatchResponse {
  status: string;
  artists: Array<{
    artist: string;
    artist_id: string;
    genres: string[];
    cluster_id: number;
    phase: string;
  }>;
  progress: {
    current: number;
    total: number;
    percentage: number;
  };
  message?: string;
}

export interface OnboardingFeedbackRequest {
  user_id: string;
  artist: string;
  artist_id?: string;
  action: 'LIKE' | 'DISLIKE';
}

export interface OnboardingFeedbackResponse {
  status: string;
  feedback_count: number;
  phase: string;
  message: string;
}

// Recommendation interfaces
export interface RecommendationRequest {
  user_id: string;
  top_k?: number;
  festival_id?: string;
  min_score?: number;
  exclude_event_ids?: string[];
}

export interface RecommendationResponse {
  event_id: string;
  score: number;
  artist_score: number | null;
  genre_score: number | null;
  matched_artists: string[];
  matched_artists_count: number | null;
  top_genres: string[];
  explanation: string;
}

@Injectable()
export class MlService {
  private readonly logger = new Logger(MlService.name);
  private readonly mlServiceUrl: string;

  constructor(
    private httpService: HttpService,
    private configService: ConfigService,
    private genreService: GenresService,
    private facetsService: FacetsService,
  ) {
    let mlUrl = this.configService.get<string>('ML_SERVICE_URL') || 'http://localhost:8000';

    // Add protocol if missing
    if (mlUrl && !mlUrl.startsWith('http://') && !mlUrl.startsWith('https://')) {
      mlUrl = `http://${mlUrl}`;
    }

    this.mlServiceUrl = mlUrl;
    this.logger.log(`[MlService] Initialized with ML_SERVICE_URL: ${this.mlServiceUrl}`);
  }

  async calculateGenreProfile(
    data: MLGenreProfileRequest,
  ): Promise<MLGenreProfileResponse> {
    try {
      this.logger.log(
        `Calculating genre profile for user ${data.userId}`,
      );

      const response = await firstValueFrom(
        this.httpService.post(
          `${this.mlServiceUrl}/api/v1/calculate-genre-profile`,
          { user_id: data.userId },
          {
            timeout: 10000, // 10 second timeout
            headers: {
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      this.logger.log(
        `Genre profile calculation completed for user ${data.userId}`,
      );
      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to calculate genre profile for user ${data.userId}:`,
        error.message,
      );

      // Return default empty profile on error
      return {
        genreScores: {},
        subgenreScores: {},
        facetScores: {},
      };
    }
  }

  /* async calculateGenreProfile_GPT(
    data: MLGenreProfileRequest,
  ): Promise<MLGenreProfileResponse> {
    try {
      this.logger.log(
        `Calculating GPT-based genre profile for user ${data.userId} with ${data.feedback.length} feedback items`,
      );

      // Separate liked and disliked artists
      const likedArtists = data.feedback
        .filter((f) => f.action === 'LIKE')
        .map((f) => f.artistName);

      const dislikedArtists = data.feedback
        .filter((f) => f.action === 'DISLIKE')
        .map((f) => f.artistName);

      // If no feedback, return empty profile
      if (likedArtists.length === 0 && dislikedArtists.length === 0) {
        return {
          genreScores: {},
          subgenreScores: {},
          facetScores: {},
        };
      }

      const gptResponse = await this.queryGPTForGenreProfile(
        likedArtists,
        dislikedArtists,
      );
      const profile = this.parseGPTResponse(gptResponse);

      this.logger.log(
        `GPT genre profile calculation completed for user ${data.userId}`,
      );

      return profile;
    } catch (error) {
      this.logger.error(
        `Failed to calculate GPT genre profile for user ${data.userId}:`,
        error.message,
      );

      // Return default empty profile on error
      return {
        genreScores: {},
        subgenreScores: {},
        facetScores: {},
      };
    }
  } */

  private async queryGPTForGenreProfile(
    likedArtists: string[],
    dislikedArtists: string[],
  ): Promise<string> {
    const openaiApiKey = this.configService.get<string>('OPENAI_API_KEY');

    if (!openaiApiKey || openaiApiKey === 'changeme') {
      throw new Error('OpenAI API key not configured');
    }

    const openai = new (await import('openai')).default({
      apiKey: openaiApiKey,
    });

    const prompt = this.buildGPTPrompt(likedArtists, dislikedArtists);
    console.log('### Prompt: ', prompt);

    const genreStr = (await this.genreService.findAll())
      .map((g) => g.id)
      .join(', ');
    const facetsStr = (await this.facetsService.findAll())
      .map((f) => f.id)
      .join(', ');

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            `Du bist ein Experte für elektronische Tanzmusik und sollst eine umfassende Analyse von Benutzervorlieben durchführen.
    
    Gib ausschließlich eine JSON-Antwort zurück. 
    Identifiziere und liste **alle relevanten Genres** und **alle relevanten musikalischen Facetten**, die aus dem Input abgeleitet werden können. 
    Wenn Genres oder Facetten selten oder spezifisch sind, sollen diese ebenfalls erscheinen. 
    Werte: 1 = 100%, 0 = 0%. 
    Verwende folgende Genres: ` +
            genreStr +
            `
    Verwende folgende Facetten: ` +
            facetsStr +
            `
    
    Beispiel-Output:
    {
      "genres": [{"Techno": 1}, {"Deep House": 0.7}, {"Breakbeat": 0.4}],
      "facets": [{"Melodic": 0.9}, {"Dark": 0.5}, {"Atmospheric": 0.6}]
    }
    
    Richtlinien:
    - Verwende ausschließlich die angegebenen Genres und Facetten.
    - Die Liste soll alle Genres und Facetten beinhalten, mit den Werten 0 bis 1. 
    - Output muss **valide JSON** sein, ohne zusätzliche Erklärungen.`,
        },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      //temperature: 0.3,
      max_completion_tokens: 500,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from GPT');
    }

    return content;
  }

  private buildGPTPrompt(
    likedArtists: string[],
    dislikedArtists: string[],
  ): string {
    let prompt = '';

    if (likedArtists.length > 0) {
      prompt += `Der User mag folgende Künstler: ${likedArtists.join(', ')}\n`;
    }

    if (dislikedArtists.length > 0) {
      prompt += `Der User mag folgende Künstler nicht: ${dislikedArtists.join(', ')}\n`;
    }

    prompt += '\nWelche Genre sowie Facetten könnte der User mögen?';

    return prompt;
  }

  private parseGPTResponse(gptResponse: string): MLGenreProfileResponse {
    try {
      const parsed = JSON.parse(gptResponse);

      // Initialize empty scores
      const genreScores: Record<string, number> = {};
      const subgenreScores: Record<string, number> = {};
      const facetScores: Record<string, number> = {};

      // Map genres to scores from object format: [{"Genre 1": 1}, {"Genre 2": 0.5}]
      if (parsed.genres && Array.isArray(parsed.genres)) {
        for (const genreObj of parsed.genres) {
          for (const [genreName, score] of Object.entries(genreObj)) {
            const normalizedGenre = genreName.toLowerCase().replace(/\s+/g, '');
            genreScores[normalizedGenre] = Number(score);
          }
        }
      }

      // Map facets to scores from object format: [{"Facet 1": 0.8}, {"Facet 2": 0.6}]
      if (parsed.facets && Array.isArray(parsed.facets)) {
        for (const facetObj of parsed.facets) {
          for (const [facetName, score] of Object.entries(facetObj)) {
            const normalizedFacet = facetName
              .toLowerCase()
              .replace(/\s+/g, '-');
            facetScores[normalizedFacet] = Number(score);
          }
        }
      }

      return {
        genreScores,
        subgenreScores,
        facetScores,
      };
    } catch (error) {
      this.logger.error('Failed to parse GPT response:', error.message);
      return {
        genreScores: {},
        subgenreScores: {},
        facetScores: {},
      };
    }
  }

  async isServiceAvailable(): Promise<boolean> {
    try {
      this.logger.log(`[isServiceAvailable] Checking ML service at: ${this.mlServiceUrl}/api/v1/health`);

      const response = await firstValueFrom(
        this.httpService.get(`${this.mlServiceUrl}/api/v1/health`, {
          timeout: 10000, // Increased timeout
        }),
      );

      this.logger.log(`[isServiceAvailable] ML service responded with status: ${response.status}`);
      return true;
    } catch (error) {
      this.logger.error(
        `[isServiceAvailable] ML service check failed:`,
        {
          url: `${this.mlServiceUrl}/api/v1/health`,
          error: error.message,
          code: error.code,
          response: error.response?.status,
          responseData: error.response?.data,
        }
      );
      return false;
    }
  }

  // ===== Artist Sampling / Onboarding Methods =====

  /**
   * Initialize onboarding session for a user
   */
  async startOnboarding(
    userId: string,
    nClusters: number = 25,
  ): Promise<OnboardingStartResponse> {
    try {
      this.logger.log(
        `Starting onboarding for user ${userId} with ${nClusters} clusters`,
      );

      const response = await firstValueFrom(
        this.httpService.post<OnboardingStartResponse>(
          `${this.mlServiceUrl}/api/v1/onboarding/start`,
          {
            user_id: userId,
            n_clusters: nClusters,
          },
          {
            timeout: 10000,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      );

      this.logger.log(`Onboarding started for user ${userId}`);
      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to start onboarding for user ${userId}:`,
        error.message,
      );
      throw error;
    }
  }

  /**
   * Get next artist for user to rate (single)
   */
  async getNextArtist(
    userId: string,
    festivalId?: string,
  ): Promise<OnboardingNextResponse> {
    try {
      const request: OnboardingNextRequest = {
        user_id: userId,
      };

      if (festivalId) {
        request.festival_id = festivalId;
      }

      const response = await firstValueFrom(
        this.httpService.post<OnboardingNextResponse>(
          `${this.mlServiceUrl}/api/v1/onboarding/next`,
          request,
          {
            timeout: 5000,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to get next artist for user ${userId}:`,
        error.message,
      );
      throw error;
    }
  }

  /**
   * Get batch of artists for user to rate (multiple)
   * NOTE: This endpoint needs to be implemented in ML Service
   */
  async getNextArtistBatch(
    userId: string,
    batchSize: number = 10,
    festivalId?: string,
  ): Promise<OnboardingNextBatchResponse> {
    try {
      const request: OnboardingNextBatchRequest = {
        user_id: userId,
        batch_size: batchSize,
      };

      if (festivalId) {
        request.festival_id = festivalId;
      }

      const response = await firstValueFrom(
        this.httpService.post<OnboardingNextBatchResponse>(
          `${this.mlServiceUrl}/api/v1/onboarding/next-batch`,
          request,
          {
            timeout: 10000,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to get artist batch for user ${userId}:`,
        error.message,
      );
      
      // Fallback: call single endpoint multiple times
      this.logger.warn('Falling back to sequential single-artist calls');
      return this.getNextArtistBatchFallback(userId, batchSize, festivalId);
    }
  }

  /**
   * Fallback: Get batch by calling single endpoint multiple times
   */
  private async getNextArtistBatchFallback(
    userId: string,
    batchSize: number,
    festivalId?: string,
  ): Promise<OnboardingNextBatchResponse> {
    const artists: Array<{
      artist: string;
      artist_id: string;
      genres: string[];
      cluster_id: number;
      phase: string;
    }> = [];

    let lastProgress = {
      current: 0,
      total: 100,
      percentage: 0,
    };

    for (let i = 0; i < batchSize; i++) {
      try {
        const response = await this.getNextArtist(userId, festivalId);

        if (response.status === 'completed') {
          break;
        }

        if (response.artist && response.artist_id) {
          artists.push({
            artist: response.artist,
            artist_id: response.artist_id,
            genres: response.genres || [],
            cluster_id: response.cluster_id || 0,
            phase: response.phase || 'exploration',
          });
        }

        if (response.progress) {
          lastProgress = response.progress;
        }
      } catch (error) {
        this.logger.error(`Failed to fetch artist ${i + 1}:`, error.message);
        break;
      }
    }

    return {
      status: artists.length > 0 ? 'success' : 'completed',
      artists,
      progress: lastProgress,
    };
  }

  /**
   * Submit user feedback for an artist
   */
  async submitOnboardingFeedback(
    userId: string,
    artistName: string,
    artistId: string,
    action: 'LIKE' | 'DISLIKE',
  ): Promise<OnboardingFeedbackResponse> {
    try {
      this.logger.log(`[submitOnboardingFeedback] Submitting feedback for user ${userId}: ${artistName} (${action})`);

      const request: OnboardingFeedbackRequest = {
        user_id: userId,
        artist: artistName,
        action: action,
      };

      // Include artist_id if available (ML Service needs to support this)
      if (artistId) {
        request.artist_id = artistId;
      }

      const response = await firstValueFrom(
        this.httpService.post<OnboardingFeedbackResponse>(
          `${this.mlServiceUrl}/api/v1/onboarding/feedback`,
          request,
          {
            timeout: 5000,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      );

      this.logger.log(`[submitOnboardingFeedback] Feedback accepted. Total feedbacks: ${response.data.feedback_count}, Phase: ${response.data.phase}`);
      return response.data;
    } catch (error) {
      this.logger.error(
        `[submitOnboardingFeedback] Failed to submit feedback for user ${userId}:`,
        error.message,
        error.response?.data || '',
      );
      throw error;
    }
  }

  /**
   * Check if user has active onboarding session
   */
  async checkOnboardingStatus(userId: string): Promise<boolean> {
    try {
      const response = await firstValueFrom(
        this.httpService.get(
          `${this.mlServiceUrl}/api/v1/onboarding/stats?user_id=${userId}`,
          {
            timeout: 5000,
          },
        ),
      );

      return response.status === 200;
    } catch (error) {
      // 404 means no session exists
      if (error.response?.status === 404) {
        return false;
      }

      this.logger.error(
        `Failed to check onboarding status for user ${userId}:`,
        error.message,
      );
      return false;
    }
  }

  /**
   * Ensure onboarding session is loaded in ML Service memory
   * If session exists on disk but not in memory (e.g., after ML Service restart), load it
   * If session doesn't exist at all, throw error
   */
  async ensureOnboardingLoaded(userId: string): Promise<void> {
    try {
      this.logger.log(`[ensureOnboardingLoaded] Ensuring onboarding session is loaded for user ${userId}`);

      const response = await firstValueFrom(
        this.httpService.post(
          `${this.mlServiceUrl}/api/v1/onboarding/ensure-loaded`,
          { user_id: userId },
          {
            timeout: 5000,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      );

      this.logger.log(`[ensureOnboardingLoaded] ML Service response:`, JSON.stringify(response.data));

      if (response.data.status === 'not_found') {
        this.logger.error(`[ensureOnboardingLoaded] Session not found for user ${userId}`);
        throw new Error('No saved onboarding session found');
      }

      this.logger.log(
        `[ensureOnboardingLoaded] Onboarding session verified/loaded for user ${userId}: ${response.data.message}`,
      );
    } catch (error) {
      this.logger.error(
        `[ensureOnboardingLoaded] Failed to ensure onboarding session for user ${userId}:`,
        error.message,
        error.response?.data || '',
      );
      throw error;
    }
  }

  // ===== Recommendation Methods =====

  /**
   * Get personalized event recommendations for a user
   */
  async getRecommendations(
    request: RecommendationRequest,
  ): Promise<RecommendationResponse[]> {
    try {
      this.logger.log(
        `Getting recommendations for user ${request.user_id} (top_k: ${request.top_k || 20})`,
      );

      const response = await firstValueFrom(
        this.httpService.post<RecommendationResponse[]>(
          `${this.mlServiceUrl}/api/v1/recommend`,
          request,
          {
            timeout: 10000,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      );

      this.logger.log(
        `Retrieved ${response.data.length} recommendations for user ${request.user_id}`,
      );
      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to get recommendations for user ${request.user_id}:`,
        error.message,
      );
      throw error;
    }
  }

  async saveOnboardingSession(userId: string): Promise<void> {
    try {
      this.logger.log(`Saving onboarding session for user ${userId}`);

      await firstValueFrom(
        this.httpService.post(
          `${this.mlServiceUrl}/api/v1/onboarding/save`,
          { user_id: userId },
          {
            timeout: 5000,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      );

      this.logger.log(`Onboarding session saved for user ${userId}`);
    } catch (error) {
      this.logger.error(
        `Failed to save onboarding session for user ${userId}:`,
        error.message,
      );
      throw error;
    }
  }

}
