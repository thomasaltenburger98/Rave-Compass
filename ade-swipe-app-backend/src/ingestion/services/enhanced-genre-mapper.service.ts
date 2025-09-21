import { Injectable, Logger } from '@nestjs/common';

interface SubGenreMapping {
  subgenreId: string;
  weight: number;
}

interface FacetMapping {
  facetId: string;
  weight: number;
}

interface EnhancedMapping {
  subgenres: SubGenreMapping[];
  facets: FacetMapping[];
  mainGenre?: string;
}

@Injectable()
export class EnhancedGenreMapperService {
  private readonly logger = new Logger(EnhancedGenreMapperService.name);

  // Whitelist of allowed SubGenres
  private readonly allowedSubgenres = [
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
  ];

  // Whitelist of allowed Facets
  private readonly allowedFacets = [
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
  ];

  // Enhanced mapping rules from external tags to SubGenres + Facets
  private readonly mappings: Record<string, EnhancedMapping> = {
    // Techno mappings
    techno: {
      subgenres: [{ subgenreId: 'techno.peak', weight: 1.0 }],
      facets: [{ facetId: 'driving', weight: 0.5 }],
      mainGenre: 'techno',
    },
    'peak time techno': {
      subgenres: [{ subgenreId: 'techno.peak', weight: 1.0 }],
      facets: [
        { facetId: 'energetic', weight: 1.0 },
        { facetId: 'driving', weight: 0.5 },
      ],
      mainGenre: 'techno',
    },
    'driving techno': {
      subgenres: [{ subgenreId: 'techno.peak', weight: 1.0 }],
      facets: [
        { facetId: 'driving', weight: 1.0 },
        { facetId: 'energetic', weight: 0.5 },
      ],
      mainGenre: 'techno',
    },
    'melodic techno': {
      subgenres: [{ subgenreId: 'techno.melodic', weight: 1.0 }],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'atmospheric', weight: 0.5 },
      ],
      mainGenre: 'techno',
    },
    'melodic house & techno': {
      subgenres: [
        { subgenreId: 'techno.melodic', weight: 1.0 },
        { subgenreId: 'house.progressive', weight: 0.5 },
      ],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'atmospheric', weight: 0.5 },
      ],
      mainGenre: 'techno',
    },
    'hypnotic techno': {
      subgenres: [{ subgenreId: 'techno.hypnotic', weight: 1.0 }],
      facets: [
        { facetId: 'minimal', weight: 1.0 },
        { facetId: 'atmospheric', weight: 0.5 },
      ],
      mainGenre: 'techno',
    },
    'deep techno': {
      subgenres: [{ subgenreId: 'techno.hypnotic', weight: 1.0 }],
      facets: [
        { facetId: 'minimal', weight: 1.0 },
        { facetId: 'dark', weight: 0.5 },
      ],
      mainGenre: 'techno',
    },
    'hard techno': {
      subgenres: [{ subgenreId: 'techno.hard', weight: 1.0 }],
      facets: [
        { facetId: 'dark', weight: 1.0 },
        { facetId: 'energetic', weight: 0.5 },
      ],
      mainGenre: 'techno',
    },
    'industrial techno': {
      subgenres: [{ subgenreId: 'techno.hard', weight: 1.0 }],
      facets: [
        { facetId: 'dark', weight: 1.0 },
        { facetId: 'minimal', weight: 0.5 },
      ],
      mainGenre: 'techno',
    },

    // House mappings
    house: {
      subgenres: [{ subgenreId: 'house.tech', weight: 1.0 }],
      facets: [{ facetId: 'groovy', weight: 0.5 }],
      mainGenre: 'house',
    },
    'tech house': {
      subgenres: [{ subgenreId: 'house.tech', weight: 1.0 }],
      facets: [
        { facetId: 'groovy', weight: 1.0 },
        { facetId: 'driving', weight: 0.5 },
      ],
      mainGenre: 'house',
    },
    'progressive house': {
      subgenres: [{ subgenreId: 'house.progressive', weight: 1.0 }],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'anthemic', weight: 0.5 },
      ],
      mainGenre: 'house',
    },
    'big room': {
      subgenres: [{ subgenreId: 'house.progressive', weight: 1.0 }],
      facets: [
        { facetId: 'anthemic', weight: 1.0 },
        { facetId: 'energetic', weight: 0.5 },
      ],
      mainGenre: 'house',
    },
    'electro house': {
      subgenres: [{ subgenreId: 'house.progressive', weight: 1.0 }],
      facets: [
        { facetId: 'energetic', weight: 1.0 },
        { facetId: 'anthemic', weight: 0.5 },
      ],
      mainGenre: 'house',
    },
    'deep house': {
      subgenres: [{ subgenreId: 'house.deep', weight: 1.0 }],
      facets: [
        { facetId: 'groovy', weight: 1.0 },
        { facetId: 'melodic', weight: 0.5 },
      ],
      mainGenre: 'house',
    },
    'afro house': {
      subgenres: [{ subgenreId: 'house.afro', weight: 1.0 }],
      facets: [
        { facetId: 'groovy', weight: 1.0 },
        { facetId: 'vocals', weight: 0.5 },
      ],
      mainGenre: 'house',
    },
    afrobeat: {
      subgenres: [{ subgenreId: 'house.afro', weight: 0.5 }],
      facets: [
        { facetId: 'groovy', weight: 1.0 },
        { facetId: 'vocals', weight: 0.5 },
      ],
      mainGenre: 'house',
    },

    // Trance mappings
    trance: {
      subgenres: [{ subgenreId: 'trance.uplifting', weight: 1.0 }],
      facets: [{ facetId: 'uplifting', weight: 0.5 }],
      mainGenre: 'trance',
    },
    'uplifting trance': {
      subgenres: [{ subgenreId: 'trance.uplifting', weight: 1.0 }],
      facets: [
        { facetId: 'uplifting', weight: 1.0 },
        { facetId: 'anthemic', weight: 0.5 },
      ],
      mainGenre: 'trance',
    },
    'vocal trance': {
      subgenres: [{ subgenreId: 'trance.uplifting', weight: 1.0 }],
      facets: [
        { facetId: 'vocals', weight: 1.0 },
        { facetId: 'uplifting', weight: 0.5 },
      ],
      mainGenre: 'trance',
    },
    psytrance: {
      subgenres: [{ subgenreId: 'trance.psy', weight: 1.0 }],
      facets: [
        { facetId: 'energetic', weight: 1.0 },
        { facetId: 'driving', weight: 0.5 },
      ],
      mainGenre: 'trance',
    },
    'psychedelic trance': {
      subgenres: [{ subgenreId: 'trance.psy', weight: 1.0 }],
      facets: [
        { facetId: 'energetic', weight: 1.0 },
        { facetId: 'atmospheric', weight: 0.5 },
      ],
      mainGenre: 'trance',
    },
    'goa trance': {
      subgenres: [{ subgenreId: 'trance.psy', weight: 1.0 }],
      facets: [
        { facetId: 'atmospheric', weight: 1.0 },
        { facetId: 'energetic', weight: 0.5 },
      ],
      mainGenre: 'trance',
    },
    'progressive trance': {
      subgenres: [{ subgenreId: 'trance.progressive', weight: 1.0 }],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'atmospheric', weight: 0.5 },
      ],
      mainGenre: 'trance',
    },

    // Hard Dance mappings
    hardstyle: {
      subgenres: [{ subgenreId: 'hard.euphoric', weight: 1.0 }],
      facets: [
        { facetId: 'uplifting', weight: 1.0 },
        { facetId: 'anthemic', weight: 0.5 },
      ],
      mainGenre: 'hard',
    },
    'euphoric hardstyle': {
      subgenres: [{ subgenreId: 'hard.euphoric', weight: 1.0 }],
      facets: [
        { facetId: 'uplifting', weight: 1.0 },
        { facetId: 'anthemic', weight: 0.5 },
      ],
      mainGenre: 'hard',
    },
    'raw hardstyle': {
      subgenres: [{ subgenreId: 'hard.raw', weight: 1.0 }],
      facets: [
        { facetId: 'dark', weight: 1.0 },
        { facetId: 'energetic', weight: 0.5 },
      ],
      mainGenre: 'hard',
    },
    rawstyle: {
      subgenres: [{ subgenreId: 'hard.raw', weight: 1.0 }],
      facets: [
        { facetId: 'dark', weight: 1.0 },
        { facetId: 'minimal', weight: 0.5 },
      ],
      mainGenre: 'hard',
    },
    hardcore: {
      subgenres: [{ subgenreId: 'hard.hardcore', weight: 1.0 }],
      facets: [
        { facetId: 'energetic', weight: 1.0 },
        { facetId: 'dark', weight: 0.5 },
      ],
      mainGenre: 'hard',
    },
    gabber: {
      subgenres: [{ subgenreId: 'hard.hardcore', weight: 1.0 }],
      facets: [
        { facetId: 'energetic', weight: 1.0 },
        { facetId: 'no-vocals', weight: 0.5 },
      ],
      mainGenre: 'hard',
    },
    frenchcore: {
      subgenres: [{ subgenreId: 'hard.hardcore', weight: 1.0 }],
      facets: [
        { facetId: 'energetic', weight: 1.0 },
        { facetId: 'driving', weight: 0.5 },
      ],
      mainGenre: 'hard',
    },

    // Drum & Bass mappings - CRITICAL for fine-grained recommendations
    'drum and bass': {
      subgenres: [{ subgenreId: 'dnb.liquid', weight: 1.0 }],
      facets: [{ facetId: 'rolling', weight: 0.5 }],
      mainGenre: 'dnb',
    },
    'drum & bass': {
      subgenres: [{ subgenreId: 'dnb.liquid', weight: 1.0 }],
      facets: [{ facetId: 'rolling', weight: 0.5 }],
      mainGenre: 'dnb',
    },
    dnb: {
      subgenres: [{ subgenreId: 'dnb.liquid', weight: 1.0 }],
      facets: [{ facetId: 'rolling', weight: 0.5 }],
      mainGenre: 'dnb',
    },
    'liquid funk': {
      subgenres: [{ subgenreId: 'dnb.liquid', weight: 1.0 }],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'groovy', weight: 0.5 },
      ],
      mainGenre: 'dnb',
    },
    'liquid dnb': {
      subgenres: [{ subgenreId: 'dnb.liquid', weight: 1.0 }],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'vocals', weight: 0.5 },
      ],
      mainGenre: 'dnb',
    },
    'liquid drum and bass': {
      subgenres: [{ subgenreId: 'dnb.liquid', weight: 1.0 }],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'atmospheric', weight: 0.5 },
      ],
      mainGenre: 'dnb',
    },
    neurofunk: {
      subgenres: [{ subgenreId: 'dnb.neuro', weight: 1.0 }],
      facets: [
        { facetId: 'dark', weight: 1.0 },
        { facetId: 'minimal', weight: 0.5 },
      ],
      mainGenre: 'dnb',
    },
    neuro: {
      subgenres: [{ subgenreId: 'dnb.neuro', weight: 1.0 }],
      facets: [
        { facetId: 'dark', weight: 1.0 },
        { facetId: 'no-vocals', weight: 0.5 },
      ],
      mainGenre: 'dnb',
    },
    'neuro dnb': {
      subgenres: [{ subgenreId: 'dnb.neuro', weight: 1.0 }],
      facets: [
        { facetId: 'dark', weight: 1.0 },
        { facetId: 'energetic', weight: 0.5 },
      ],
      mainGenre: 'dnb',
    },
    'jump up': {
      subgenres: [{ subgenreId: 'dnb.jumpup', weight: 1.0 }],
      facets: [
        { facetId: 'energetic', weight: 1.0 },
        { facetId: 'anthemic', weight: 0.5 },
      ],
      mainGenre: 'dnb',
    },
    'dancefloor dnb': {
      subgenres: [{ subgenreId: 'dnb.dancefloor', weight: 1.0 }],
      facets: [
        { facetId: 'energetic', weight: 1.0 },
        { facetId: 'groovy', weight: 0.5 },
      ],
      mainGenre: 'dnb',
    },
    jungle: {
      subgenres: [{ subgenreId: 'dnb.jumpup', weight: 0.5 }],
      facets: [
        { facetId: 'rolling', weight: 1.0 },
        { facetId: 'energetic', weight: 0.5 },
      ],
      mainGenre: 'dnb',
    },

    // Facet-specific tags
    melodic: {
      subgenres: [],
      facets: [{ facetId: 'melodic', weight: 1.0 }],
    },
    dark: {
      subgenres: [],
      facets: [{ facetId: 'dark', weight: 1.0 }],
    },
    vocal: {
      subgenres: [],
      facets: [{ facetId: 'vocals', weight: 1.0 }],
    },
    vocals: {
      subgenres: [],
      facets: [{ facetId: 'vocals', weight: 1.0 }],
    },
    instrumental: {
      subgenres: [],
      facets: [{ facetId: 'no-vocals', weight: 1.0 }],
    },
    atmospheric: {
      subgenres: [],
      facets: [{ facetId: 'atmospheric', weight: 1.0 }],
    },
    minimal: {
      subgenres: [],
      facets: [{ facetId: 'minimal', weight: 1.0 }],
    },
    groovy: {
      subgenres: [],
      facets: [{ facetId: 'groovy', weight: 1.0 }],
    },
    energetic: {
      subgenres: [],
      facets: [{ facetId: 'energetic', weight: 1.0 }],
    },
    uplifting: {
      subgenres: [],
      facets: [{ facetId: 'uplifting', weight: 1.0 }],
    },
  };

  mapTagsToEnhancedGenres(tags: string[]): EnhancedMapping {
    const subgenreMap = new Map<string, number>();
    const facetMap = new Map<string, number>();
    let mainGenre: string | undefined;

    for (const tag of tags) {
      const normalizedTag = tag.toLowerCase().trim();
      const mapping = this.mappings[normalizedTag];

      if (mapping) {
        // Process subgenres
        for (const subgenre of mapping.subgenres) {
          if (this.allowedSubgenres.includes(subgenre.subgenreId)) {
            const current = subgenreMap.get(subgenre.subgenreId) || 0;
            subgenreMap.set(
              subgenre.subgenreId,
              Math.max(current, subgenre.weight),
            );
          }
        }

        // Process facets
        for (const facet of mapping.facets) {
          if (this.allowedFacets.includes(facet.facetId)) {
            const current = facetMap.get(facet.facetId) || 0;
            facetMap.set(facet.facetId, Math.max(current, facet.weight));
          }
        }

        // Set main genre (first match wins)
        if (mapping.mainGenre && !mainGenre) {
          mainGenre = mapping.mainGenre;
        }
      }
    }

    // Convert to arrays and sort by weight
    const subgenres = Array.from(subgenreMap.entries())
      .map(([subgenreId, weight]) => ({ subgenreId, weight }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 3); // Max 3 subgenres

    const facets = Array.from(facetMap.entries())
      .map(([facetId, weight]) => ({ facetId, weight }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 3); // Max 3 facets

    // Normalize weights
    if (subgenres.length > 0) {
      subgenres[0].weight = 1.0;
      if (subgenres[1]) subgenres[1].weight = 0.5;
      if (subgenres[2]) subgenres[2].weight = 0.25;
    }

    if (facets.length > 0) {
      facets[0].weight = 1.0;
      if (facets[1]) facets[1].weight = 0.5;
      if (facets[2]) facets[2].weight = 0.25;
    }

    this.logger.debug(
      `Mapped ${tags.length} tags to ${subgenres.length} subgenres, ${facets.length} facets`,
    );

    return {
      subgenres,
      facets,
      mainGenre,
    };
  }

  // Map MusicBrainz tags
  mapMusicBrainzTags(
    tags: Array<{ name: string; count?: number }>,
  ): EnhancedMapping {
    const tagNames = tags
      .sort((a, b) => (b.count || 0) - (a.count || 0))
      .map((t) => t.name);

    return this.mapTagsToEnhancedGenres(tagNames);
  }

  // Map Discogs styles/genres
  mapDiscogsStyles(genres: string[], styles: string[]): EnhancedMapping {
    const allTags = [...genres, ...styles];
    return this.mapTagsToEnhancedGenres(allTags);
  }

  // Map Last.fm tags
  mapLastFmTags(tags: Array<{ name: string; url?: string }>): EnhancedMapping {
    const tagNames = tags.map((t) => t.name);
    return this.mapTagsToEnhancedGenres(tagNames);
  }

  // Aggregate multiple mappings from different sources
  aggregateEnhancedMappings(mappingSets: EnhancedMapping[]): EnhancedMapping {
    const subgenreMap = new Map<string, number[]>();
    const facetMap = new Map<string, number[]>();
    const genres: string[] = [];

    // Collect all mappings
    for (const mapping of mappingSets) {
      // Collect subgenres
      for (const subgenre of mapping.subgenres) {
        if (!subgenreMap.has(subgenre.subgenreId)) {
          subgenreMap.set(subgenre.subgenreId, []);
        }
        subgenreMap.get(subgenre.subgenreId)!.push(subgenre.weight);
      }

      // Collect facets
      for (const facet of mapping.facets) {
        if (!facetMap.has(facet.facetId)) {
          facetMap.set(facet.facetId, []);
        }
        facetMap.get(facet.facetId)!.push(facet.weight);
      }

      // Collect main genres
      if (mapping.mainGenre) {
        genres.push(mapping.mainGenre);
      }
    }

    // Average the weights
    const subgenres = Array.from(subgenreMap.entries())
      .map(([subgenreId, weights]) => ({
        subgenreId,
        weight: weights.reduce((sum, w) => sum + w, 0) / weights.length,
      }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 3);

    const facets = Array.from(facetMap.entries())
      .map(([facetId, weights]) => ({
        facetId,
        weight: weights.reduce((sum, w) => sum + w, 0) / weights.length,
      }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 3);

    // Normalize
    if (subgenres.length > 0) {
      subgenres[0].weight = 1.0;
      if (subgenres[1]) subgenres[1].weight = 0.5;
      if (subgenres[2]) subgenres[2].weight = 0.25;
    }

    if (facets.length > 0) {
      facets[0].weight = 1.0;
      if (facets[1]) facets[1].weight = 0.5;
      if (facets[2]) facets[2].weight = 0.25;
    }

    // Pick most common main genre
    const mainGenre =
      genres.length > 0
        ? genres.sort(
            (a, b) =>
              genres.filter((g) => g === b).length -
              genres.filter((g) => g === a).length,
          )[0]
        : undefined;

    return {
      subgenres,
      facets,
      mainGenre,
    };
  }
}
