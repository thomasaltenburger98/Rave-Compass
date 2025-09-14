import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { z } from 'zod';

const GptGenreResponseSchema = z.object({
  genres: z
    .array(
      z.object({
        id: z.enum([
          'techno.peak',
          'techno.melodic',
          'techno.hypnotic',
          'techno.hard',
          'house.tech',
          'house.progressive',
          'house.deep',
          'house.afro',
          'trance.uplifting',
          'trance.psy',
          'trance.progressive',
          'hard.euphoric',
          'hard.raw',
          'hard.hardcore',
          'dnb.liquid',
          'dnb.neuro',
          'dnb.jumpup',
        ]),
        confidence: z.number().min(0).max(1),
      }),
    )
    .max(3),
});

type GptGenreResponse = z.infer<typeof GptGenreResponseSchema>;

@Injectable()
export class GptService {
  private readonly logger = new Logger(GptService.name);
  private openai: OpenAI;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (apiKey && apiKey !== 'changeme') {
      this.openai = new OpenAI({ apiKey });
    }
  }

  async inferGenres(
    artistName: string,
    trackTitles?: string[],
    existingTags?: string[],
  ) {
    if (!this.openai) {
      this.logger.warn('OpenAI API key not configured, skipping GPT inference');
      return [];
    }

    try {
      const systemPrompt = `You are a music genre classifier for electronic dance music.
You must classify artists into ONLY these specific sub-genres:

Techno: techno.peak, techno.melodic, techno.hypnotic, techno.hard
House: house.tech, house.progressive, house.deep, house.afro
Trance: trance.uplifting, trance.psy, trance.progressive
Hard Dance: hard.euphoric, hard.raw, hard.hardcore
Drum & Bass: dnb.liquid, dnb.neuro, dnb.jumpup

Return a JSON object with up to 3 genres, ordered by relevance.
Each genre should have a confidence score between 0 and 1.
Be conservative - only include genres you're confident about.`;

      const userPrompt = `Artist: ${artistName}
${trackTitles?.length ? `Sample tracks: ${trackTitles.slice(0, 5).join(', ')}` : ''}
${existingTags?.length ? `Existing tags: ${existingTags.slice(0, 10).join(', ')}` : ''}

Classify this artist into the allowed sub-genres.`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3,
        max_tokens: 200,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response from GPT');
      }

      const parsed = JSON.parse(content);
      const validated = GptGenreResponseSchema.parse(parsed);

      // Convert to our format with normalized weights
      const genres = validated.genres.map((g, index) => ({
        genreId: g.id,
        weight: index === 0 ? 1.0 : index === 1 ? 0.5 : 0.25,
      }));

      this.logger.log(`GPT inferred ${genres.length} genres for ${artistName}`);
      return genres;
    } catch (error) {
      this.logger.error(
        `GPT inference failed for ${artistName}:`,
        error.message,
      );
      return [];
    }
  }
}
