import { Injectable, Logger } from '@nestjs/common';

export interface GenreMapping {
  genreId: string;
  weight: number;
}

@Injectable()
export class GenreMapperService {
  private readonly logger = new Logger(GenreMapperService.name);

  // Mapping rules from external tags to our taxonomy
  private readonly mappings: Record<string, GenreMapping[]> = {
    // Techno mappings
    'techno': [{ genreId: 'techno.peak', weight: 1.0 }],
    'peak time techno': [{ genreId: 'techno.peak', weight: 1.0 }],
    'driving techno': [{ genreId: 'techno.peak', weight: 1.0 }],
    'melodic techno': [{ genreId: 'techno.melodic', weight: 1.0 }],
    'melodic house & techno': [
      { genreId: 'techno.melodic', weight: 1.0 },
      { genreId: 'house.progressive', weight: 0.5 },
    ],
    'hypnotic techno': [{ genreId: 'techno.hypnotic', weight: 1.0 }],
    'deep techno': [{ genreId: 'techno.hypnotic', weight: 1.0 }],
    'hard techno': [{ genreId: 'techno.hard', weight: 1.0 }],
    'industrial techno': [{ genreId: 'techno.hard', weight: 1.0 }],
    
    // House mappings
    'house': [{ genreId: 'house.tech', weight: 1.0 }],
    'tech house': [{ genreId: 'house.tech', weight: 1.0 }],
    'progressive house': [{ genreId: 'house.progressive', weight: 1.0 }],
    'big room': [{ genreId: 'house.progressive', weight: 1.0 }],
    'electro house': [{ genreId: 'house.progressive', weight: 1.0 }],
    'deep house': [{ genreId: 'house.deep', weight: 1.0 }],
    'afro house': [{ genreId: 'house.afro', weight: 1.0 }],
    'afrobeat': [{ genreId: 'house.afro', weight: 0.5 }],
    
    // Trance mappings
    'trance': [{ genreId: 'trance.uplifting', weight: 1.0 }],
    'uplifting trance': [{ genreId: 'trance.uplifting', weight: 1.0 }],
    'vocal trance': [{ genreId: 'trance.uplifting', weight: 1.0 }],
    'psytrance': [{ genreId: 'trance.psy', weight: 1.0 }],
    'psychedelic trance': [{ genreId: 'trance.psy', weight: 1.0 }],
    'goa trance': [{ genreId: 'trance.psy', weight: 1.0 }],
    'progressive trance': [{ genreId: 'trance.progressive', weight: 1.0 }],
    
    // Hard Dance mappings
    'hardstyle': [{ genreId: 'hard.euphoric', weight: 1.0 }],
    'euphoric hardstyle': [{ genreId: 'hard.euphoric', weight: 1.0 }],
    'raw hardstyle': [{ genreId: 'hard.raw', weight: 1.0 }],
    'rawstyle': [{ genreId: 'hard.raw', weight: 1.0 }],
    'hardcore': [{ genreId: 'hard.hardcore', weight: 1.0 }],
    'gabber': [{ genreId: 'hard.hardcore', weight: 1.0 }],
    'frenchcore': [{ genreId: 'hard.hardcore', weight: 1.0 }],
    
    // Drum & Bass mappings
    'drum and bass': [{ genreId: 'dnb.liquid', weight: 1.0 }],
    'drum & bass': [{ genreId: 'dnb.liquid', weight: 1.0 }],
    'dnb': [{ genreId: 'dnb.liquid', weight: 1.0 }],
    'liquid funk': [{ genreId: 'dnb.liquid', weight: 1.0 }],
    'liquid dnb': [{ genreId: 'dnb.liquid', weight: 1.0 }],
    'neurofunk': [{ genreId: 'dnb.neuro', weight: 1.0 }],
    'neuro': [{ genreId: 'dnb.neuro', weight: 1.0 }],
    'jump up': [{ genreId: 'dnb.jumpup', weight: 1.0 }],
    'jungle': [{ genreId: 'dnb.jumpup', weight: 0.5 }],
    
    // EDM/Commercial mappings (map to progressive house)
    'edm': [{ genreId: 'house.progressive', weight: 1.0 }],
    'electronic dance music': [{ genreId: 'house.progressive', weight: 1.0 }],
    'festival': [{ genreId: 'house.progressive', weight: 0.5 }],
    'mainstage': [{ genreId: 'house.progressive', weight: 1.0 }],
  };

  mapTagsToGenres(tags: string[]): GenreMapping[] {
    const genreMap = new Map<string, number>();
    
    for (const tag of tags) {
      const normalizedTag = tag.toLowerCase().trim();
      const mappings = this.mappings[normalizedTag];
      
      if (mappings) {
        for (const mapping of mappings) {
          const current = genreMap.get(mapping.genreId) || 0;
          genreMap.set(mapping.genreId, Math.max(current, mapping.weight));
        }
      }
    }
    
    // Convert to array and sort by weight
    const result = Array.from(genreMap.entries())
      .map(([genreId, weight]) => ({ genreId, weight }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 3); // Max 3 genres
    
    // Normalize weights if we have results
    if (result.length > 0) {
      // First genre gets 1.0, second gets 0.5, third gets 0.25
      result[0].weight = 1.0;
      if (result[1]) result[1].weight = 0.5;
      if (result[2]) result[2].weight = 0.25;
    }
    
    this.logger.debug(`Mapped ${tags.length} tags to ${result.length} genres`);
    return result;
  }

  // Map MusicBrainz tags
  mapMusicBrainzTags(tags: Array<{ name: string; count?: number }>): GenreMapping[] {
    const tagNames = tags
      .sort((a, b) => (b.count || 0) - (a.count || 0))
      .map(t => t.name);
    
    return this.mapTagsToGenres(tagNames);
  }

  // Map Discogs styles/genres
  mapDiscogsStyles(genres: string[], styles: string[]): GenreMapping[] {
    const allTags = [...genres, ...styles];
    return this.mapTagsToGenres(allTags);
  }

  // Map Last.fm tags
  mapLastFmTags(tags: Array<{ name: string; url?: string }>): GenreMapping[] {
    const tagNames = tags.map(t => t.name);
    return this.mapTagsToGenres(tagNames);
  }

  // Aggregate multiple mappings from different sources
  aggregateMappings(mappingSets: GenreMapping[][]): GenreMapping[] {
    const genreMap = new Map<string, number[]>();
    
    // Collect all weights for each genre
    for (const mappings of mappingSets) {
      for (const mapping of mappings) {
        if (!genreMap.has(mapping.genreId)) {
          genreMap.set(mapping.genreId, []);
        }
        genreMap.get(mapping.genreId)!.push(mapping.weight);
      }
    }
    
    // Average the weights
    const result = Array.from(genreMap.entries())
      .map(([genreId, weights]) => ({
        genreId,
        weight: weights.reduce((sum, w) => sum + w, 0) / weights.length,
      }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 3);
    
    // Normalize
    if (result.length > 0) {
      result[0].weight = 1.0;
      if (result[1]) result[1].weight = 0.5;
      if (result[2]) result[2].weight = 0.25;
    }
    
    return result;
  }
}
