import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { z } from 'zod';

const GptEnhancedResponseSchema = z.object({
  subgenres: z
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
          'dnb.dancefloor',
        ]),
        confidence: z.number().min(0).max(1),
      }),
    )
    .max(3),
  facets: z
    .array(
      z.object({
        id: z.enum([
          'melodic',
          'dark',
          'energetic',
          'vocals',
          'anthemic',
          'rolling',
          'minimal',
          'groovy',
          'no-vocals',
          'atmospheric',
          'driving',
          'uplifting',
        ]),
        confidence: z.number().min(0).max(1),
      }),
    )
    .max(3),
});

type GptEnhancedResponse = z.infer<typeof GptEnhancedResponseSchema>;

interface EnhancedGenreResult {
  subgenres: Array<{ subgenreId: string; weight: number }>;
  facets: Array<{ facetId: string; weight: number }>;
  mainGenre?: string;
}

@Injectable()
export class EnhancedGptService {
  private readonly logger = new Logger(EnhancedGptService.name);
  private openai: OpenAI;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (apiKey && apiKey !== 'changeme') {
      this.openai = new OpenAI({ apiKey });
    }
  }

  async inferEnhancedGenres(
    artistName: string,
    trackTitles?: string[],
    existingTags?: string[],
  ): Promise<EnhancedGenreResult> {
    if (!this.openai) {
      this.logger.warn('OpenAI API key not configured, skipping GPT inference');
      return { subgenres: [], facets: [] };
    }

    try {
      const systemPrompt = `You are an expert electronic music classifier specializing in fine-grained genre analysis.

SUBGENRES (choose max 3):
- Techno: techno.peak, techno.melodic, techno.hypnotic, techno.hard
- House: house.tech, house.progressive, house.deep, house.afro
- Trance: trance.uplifting, trance.psy, trance.progressive
- Hard Dance: hard.euphoric, hard.raw, hard.hardcore
- Drum & Bass: dnb.liquid, dnb.neuro, dnb.jumpup, dnb.dancefloor

FACETS (choose max 3):
melodic, dark, energetic, vocals, anthemic, rolling, minimal, groovy, no-vocals, atmospheric, driving, uplifting

CRITICAL: For Drum & Bass artists, be VERY precise:
- dnb.liquid = melodic, smooth, often with vocals/jazz influences (Netsky, LTJ Bukem)
- dnb.neuro = dark, minimal, technical basslines (Noisia, Black Sun Empire)
- dnb.jumpup = energetic, crowd-pleasing, anthemic (Original Sin, Macky Gee)
- dnb.dancefloor = energetic, groovy, mainstream appeal (Sub Focus when commercial)

Return strict JSON: {"subgenres": [{"id": "...", "confidence": 0.9}], "facets": [{"id": "...", "confidence": 0.8}]}`;

      const userPrompt = `Artist: ${artistName}
${trackTitles?.length ? `Sample tracks: ${trackTitles.slice(0, 5).join(', ')}` : ''}
${existingTags?.length ? `Existing tags: ${existingTags.slice(0, 10).join(', ')}` : ''}

Classify with maximum precision - especially for DnB subgenres.`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3,
        max_tokens: 300,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response from GPT');
      }

      const parsed = JSON.parse(content);
      const validated = GptEnhancedResponseSchema.parse(parsed);

      // Convert to our format with normalized weights
      const subgenres = validated.subgenres.map((s, index) => ({
        subgenreId: s.id,
        weight: index === 0 ? 1.0 : index === 1 ? 0.5 : 0.25,
      }));

      const facets = validated.facets.map((f, index) => ({
        facetId: f.id,
        weight: index === 0 ? 1.0 : index === 1 ? 0.5 : 0.25,
      }));

      // Determine main genre from first subgenre
      let mainGenre: string | undefined;
      if (subgenres.length > 0) {
        const firstSubgenre = subgenres[0].subgenreId;
        if (firstSubgenre.startsWith('techno.')) mainGenre = 'techno';
        else if (firstSubgenre.startsWith('house.')) mainGenre = 'house';
        else if (firstSubgenre.startsWith('trance.')) mainGenre = 'trance';
        else if (firstSubgenre.startsWith('hard.')) mainGenre = 'hard';
        else if (firstSubgenre.startsWith('dnb.')) mainGenre = 'dnb';
      }

      this.logger.log(
        `GPT inferred ${subgenres.length} subgenres, ${facets.length} facets for ${artistName}`,
      );

      return {
        subgenres,
        facets,
        mainGenre,
      };
    } catch (error) {
      this.logger.error(
        `Enhanced GPT inference failed for ${artistName}:`,
        error.message,
      );
      return { subgenres: [], facets: [] };
    }
  }

  /**
   * Special method for DnB artists to ensure precise classification
   */
  async inferDnbSubgenre(
    artistName: string,
    trackTitles?: string[],
  ): Promise<string | null> {
    if (!this.openai) {
      return null;
    }

    try {
      const systemPrompt = `You are a Drum & Bass expert. Classify artists into EXACTLY ONE subgenre:

dnb.liquid - Melodic, smooth, jazz/soul influences, often vocals (Netsky, LTJ Bukem, Calibre)
dnb.neuro - Dark, technical, minimal basslines, futuristic (Noisia, Black Sun Empire, Phace)
dnb.jumpup - Energetic, crowd-pleasing, simple but effective (Original Sin, Macky Gee, DJ Hazard)
dnb.dancefloor - Mainstream appeal, groovy, festival-friendly (Sub Focus commercial tracks, Wilkinson)

Return ONLY the subgenre ID, nothing else.`;

      const userPrompt = `Artist: ${artistName}
${trackTitles?.length ? `Tracks: ${trackTitles.slice(0, 3).join(', ')}` : ''}

Which DnB subgenre?`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.1,
        max_tokens: 20,
      });

      const content = response.choices[0]?.message?.content?.trim();

      // Validate response
      const validSubgenres = [
        'dnb.liquid',
        'dnb.neuro',
        'dnb.jumpup',
        'dnb.dancefloor',
      ];
      if (content && validSubgenres.includes(content)) {
        this.logger.log(`GPT DnB classification for ${artistName}: ${content}`);
        return content;
      }

      return null;
    } catch (error) {
      this.logger.error(
        `DnB classification failed for ${artistName}:`,
        error.message,
      );
      return null;
    }
  }
}
