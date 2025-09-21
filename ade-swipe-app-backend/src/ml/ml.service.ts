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
  feedback: ArtistFeedbackData[];
}

export interface MLGenreProfileResponse {
  genreScores: Record<string, number>;
  subgenreScores: Record<string, number>;
  facetScores: Record<string, number>;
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
    this.mlServiceUrl =
      this.configService.get<string>('ML_SERVICE_URL') ||
      'http://localhost:8000';
  }

  async calculateGenreProfile(
    data: MLGenreProfileRequest,
  ): Promise<MLGenreProfileResponse> {
    try {
      this.logger.log(
        `Calculating genre profile for user ${data.userId} with ${data.feedback.length} feedback items`,
      );

      const response = await firstValueFrom(
        this.httpService.post(
          `${this.mlServiceUrl}/calculate-genre-profile`,
          data,
          {
            timeout: 30000, // 30 second timeout for ML processing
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

  async calculateGenreProfile_GPT(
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
  }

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
      await firstValueFrom(
        this.httpService.get(`${this.mlServiceUrl}/health`, {
          timeout: 5000,
        }),
      );
      return true;
    } catch (error) {
      this.logger.warn('ML service is not available:', error.message);
      return false;
    }
  }
}
