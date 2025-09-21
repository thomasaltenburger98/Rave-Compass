import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EnhancedGenreMapperService } from './services/enhanced-genre-mapper.service';
import { LastFmService } from './services/lastfm.service';
import { MusicBrainzService } from './services/musicbrainz.service';
import { EnhancedGptService } from './services/enhanced-gpt.service';

export enum IngestionSource {
  MUSICBRAINZ = 'musicbrainz',
  LASTFM = 'lastfm',
  DISCOGS = 'discogs',
  DEEZER = 'deezer',
  GPT = 'gpt',
  ALL = 'all',
}

export interface EnhancedArtistData {
  subgenres: Array<{ subgenreId: string; weight: number }>;
  facets: Array<{ facetId: string; weight: number }>;
  mainGenre?: string;
}

@Injectable()
export class EnhancedIngestionService {
  private readonly logger = new Logger(EnhancedIngestionService.name);

  constructor(
    private prisma: PrismaService,
    private genreMapper: EnhancedGenreMapperService,
    private lastFmService: LastFmService,
    private musicBrainzService: MusicBrainzService,
    private gptService: EnhancedGptService,
  ) {}

  async enrichArtistEnhanced(
    artistId: string,
    source: IngestionSource = IngestionSource.ALL,
  ) {
    const artist = await this.prisma.artist.findUnique({
      where: { id: artistId },
      include: {
        subgenres: true,
        facets: true,
      },
    });

    if (!artist) {
      throw new Error(`Artist ${artistId} not found`);
    }

    this.logger.log(
      `Enriching artist ${artist.name} with enhanced system using ${source}`,
    );

    let enrichedData: EnhancedArtistData | null = null;

    switch (source) {
      case IngestionSource.MUSICBRAINZ:
        enrichedData = await this.enrichFromMusicBrainz(artist);
        break;

      case IngestionSource.LASTFM:
        enrichedData = await this.enrichFromLastFm(artist);
        break;

      case IngestionSource.GPT:
        enrichedData = await this.enrichFromGpt(artist);
        break;

      case IngestionSource.ALL:
        enrichedData = await this.enrichFromAllSourcesEnhanced(artist);
        break;

      default:
        this.logger.warn(`Source ${source} not implemented yet`);
    }

    if (
      enrichedData &&
      (enrichedData.subgenres.length > 0 || enrichedData.facets.length > 0)
    ) {
      await this.updateArtistWithEnhancedData(artistId, enrichedData);
      this.logger.log(
        `Updated ${artist.name} with ${enrichedData.subgenres.length} subgenres, ${enrichedData.facets.length} facets`,
      );
    } else {
      this.logger.warn(`No enhanced data found for ${artist.name}`);
    }

    return enrichedData;
  }

  private async enrichFromMusicBrainz(
    artist: any,
  ): Promise<EnhancedArtistData | null> {
    const mapping = await this.musicBrainzService.enrichArtistWithGenres(
      artist.name,
      artist.musicBrainzId,
    );

    if (mapping.length === 0) {
      return null;
    }

    // Convert old format to enhanced format
    // This is a simplified conversion - in practice, you'd enhance the MusicBrainz service
    const tags = mapping.map((m) => m.genreId);
    const enhancedMapping = this.genreMapper.mapTagsToEnhancedGenres(tags);

    return {
      subgenres: enhancedMapping.subgenres,
      facets: enhancedMapping.facets,
      mainGenre: enhancedMapping.mainGenre,
    };
  }

  private async enrichFromLastFm(
    artist: any,
  ): Promise<EnhancedArtistData | null> {
    // Get artist tags
    const tags = await this.lastFmService.getArtistTopTags(
      artist.lastfmName || artist.name,
    );

    if (tags.length === 0) {
      return null;
    }

    // Get similar artists for context
    const similarArtists = await this.lastFmService.getSimilarArtists(
      artist.name,
      3,
    );

    // Collect additional tags from similar artists
    const allTags = [...tags];
    for (const similar of similarArtists.slice(0, 2)) {
      const simTags = await this.lastFmService.getArtistTopTags(similar.name);
      allTags.push(...simTags.slice(0, 2)); // Add top 2 tags from each similar artist
    }

    // Map to enhanced format
    const enhancedMapping = this.genreMapper.mapLastFmTags(allTags);

    return {
      subgenres: enhancedMapping.subgenres,
      facets: enhancedMapping.facets,
      mainGenre: enhancedMapping.mainGenre,
    };
  }

  private async enrichFromGpt(artist: any): Promise<EnhancedArtistData | null> {
    const result = await this.gptService.inferEnhancedGenres(artist.name);

    if (result.subgenres.length === 0 && result.facets.length === 0) {
      return null;
    }

    return result;
  }

  private async enrichFromAllSourcesEnhanced(
    artist: any,
  ): Promise<EnhancedArtistData | null> {
    const allMappings: any[] = [];

    // Try MusicBrainz
    const mbData = await this.enrichFromMusicBrainz(artist);
    if (mbData) allMappings.push(mbData);

    // Try Last.fm
    const lfmData = await this.enrichFromLastFm(artist);
    if (lfmData) allMappings.push(lfmData);

    // If we have data from external sources, aggregate it
    if (allMappings.length > 0) {
      return this.aggregateEnhancedData(allMappings);
    }

    // Fallback to GPT
    this.logger.log(`No external data for ${artist.name}, using GPT fallback`);
    return this.enrichFromGpt(artist);
  }

  private aggregateEnhancedData(
    dataSets: EnhancedArtistData[],
  ): EnhancedArtistData {
    const subgenreMap = new Map<string, number[]>();
    const facetMap = new Map<string, number[]>();
    const genres: string[] = [];

    // Collect all data
    for (const data of dataSets) {
      // Subgenres
      for (const subgenre of data.subgenres) {
        if (!subgenreMap.has(subgenre.subgenreId)) {
          subgenreMap.set(subgenre.subgenreId, []);
        }
        subgenreMap.get(subgenre.subgenreId)!.push(subgenre.weight);
      }

      // Facets
      for (const facet of data.facets) {
        if (!facetMap.has(facet.facetId)) {
          facetMap.set(facet.facetId, []);
        }
        facetMap.get(facet.facetId)!.push(facet.weight);
      }

      // Main genres
      if (data.mainGenre) {
        genres.push(data.mainGenre);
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

    // Most common main genre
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

  private async updateArtistWithEnhancedData(
    artistId: string,
    data: EnhancedArtistData,
  ) {
    // Clear existing associations
    await this.prisma.artistSubgenre.deleteMany({
      where: { artistId },
    });
    await this.prisma.artistFacet.deleteMany({
      where: { artistId },
    });

    // Create new subgenre associations
    if (data.subgenres.length > 0) {
      await this.prisma.artistSubgenre.createMany({
        data: data.subgenres.map((s) => ({
          artistId,
          subgenreId: s.subgenreId,
          weight: s.weight,
        })),
      });
    }

    // Create new facet associations
    if (data.facets.length > 0) {
      await this.prisma.artistFacet.createMany({
        data: data.facets.map((f) => ({
          artistId,
          facetId: f.facetId,
          weight: f.weight,
        })),
      });
    }

    // Update main genre
    if (data.mainGenre) {
      await this.prisma.artist.update({
        where: { id: artistId },
        data: { genreId: data.mainGenre },
      });
    }
  }

  async enrichAllArtistsEnhanced(
    source: IngestionSource = IngestionSource.ALL,
  ) {
    const artists = await this.prisma.artist.findMany({
      where: {
        subgenres: {
          none: {},
        },
      },
      take: 50, // Process in batches
    });

    this.logger.log(
      `Enriching ${artists.length} artists without subgenres/facets`,
    );

    const results: any[] = [];
    for (const artist of artists) {
      try {
        const data = await this.enrichArtistEnhanced(artist.id, source);
        results.push({
          artist: artist.name,
          subgenres: data?.subgenres.length || 0,
          facets: data?.facets.length || 0,
        });

        // Rate limiting
        await new Promise((resolve) => setTimeout(resolve, 100));
      } catch (error) {
        this.logger.error(`Failed to enrich ${artist.name}:`, error.message);
      }
    }

    return results;
  }

  async getEnhancedEnrichmentStats() {
    const [total, withSubgenres, withFacets, withoutAny] = await Promise.all([
      this.prisma.artist.count(),
      this.prisma.artist.count({
        where: {
          subgenres: {
            some: {},
          },
        },
      }),
      this.prisma.artist.count({
        where: {
          facets: {
            some: {},
          },
        },
      }),
      this.prisma.artist.count({
        where: {
          AND: [{ subgenres: { none: {} } }, { facets: { none: {} } }],
        },
      }),
    ]);

    return {
      total,
      withSubgenres,
      withFacets,
      withoutAny,
      subgenrePercentage: total > 0 ? (withSubgenres / total) * 100 : 0,
      facetPercentage: total > 0 ? (withFacets / total) * 100 : 0,
    };
  }

  /**
   * Special method for testing DnB fine-grained recommendations
   */
  async testDnbClassification() {
    const dnbArtists = await this.prisma.artist.findMany({
      where: {
        OR: [
          { name: { contains: 'Sub Focus', mode: 'insensitive' } },
          { name: { contains: 'Netsky', mode: 'insensitive' } },
          { name: { contains: 'Noisia', mode: 'insensitive' } },
          { name: { contains: 'LTJ Bukem', mode: 'insensitive' } },
        ],
      },
      include: {
        subgenres: {
          include: { subgenre: true },
        },
        facets: {
          include: { facet: true },
        },
      },
    });

    this.logger.log(`Found ${dnbArtists.length} DnB test artists`);

    for (const artist of dnbArtists) {
      this.logger.log(`${artist.name}:`);
      this.logger.log(
        `  Subgenres: ${artist.subgenres.map((s) => `${s.subgenre.label} (${s.weight})`).join(', ')}`,
      );
      this.logger.log(
        `  Facets: ${artist.facets.map((f) => `${f.facet.label} (${f.weight})`).join(', ')}`,
      );
    }

    return dnbArtists;
  }
}
