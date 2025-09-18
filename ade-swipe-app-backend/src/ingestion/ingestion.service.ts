import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ArtistsService } from '../artists/artists.service';
import { GenreMapperService } from './services/genre-mapper.service';
import { LastFmService } from './services/lastfm.service';
import { MusicBrainzService } from './services/musicbrainz.service';
import { GptService } from './services/gpt.service';

export enum IngestionSource {
  MUSICBRAINZ = 'musicbrainz',
  LASTFM = 'lastfm',
  DISCOGS = 'discogs',
  DEEZER = 'deezer',
  GPT = 'gpt',
  ALL = 'all',
}

@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);

  constructor(
    private prisma: PrismaService,
    private artistsService: ArtistsService,
    private genreMapper: GenreMapperService,
    private lastFmService: LastFmService,
    private musicBrainzService: MusicBrainzService,
    private gptService: GptService,
  ) {}

  async enrichArtist(
    artistId: string,
    source: IngestionSource = IngestionSource.ALL,
  ) {
    const artist = await this.prisma.artist.findUnique({
      where: { id: artistId },
      include: {
        genre: true,
        subgenres: { include: { subgenre: true } },
        facets: { include: { facet: true } },
      },
    });

    if (!artist) {
      throw new Error(`Artist ${artistId} not found`);
    }

    this.logger.log(`Enriching artist ${artist.name} using ${source}`);

    let genres: any[] = [];

    switch (source) {
      case IngestionSource.MUSICBRAINZ:
        genres = await this.musicBrainzService.enrichArtistWithGenres(
          artist.name,
          artist.musicBrainzId || undefined,
        );
        break;

      case IngestionSource.LASTFM:
        genres = await this.lastFmService.enrichArtistWithGenres(
          artist.lastfmName || artist.name,
        );
        break;

      case IngestionSource.GPT:
        genres = await this.gptService.inferGenres(artist.name);
        break;

      case IngestionSource.ALL:
        genres = await this.enrichFromAllSources(artist);
        break;

      default:
        this.logger.warn(`Source ${source} not implemented yet`);
    }

    if (genres.length > 0) {
      await this.artistsService.updateGenres(artistId, genres);
      this.logger.log(`Updated ${artist.name} with ${genres.length} genres`);
    } else {
      this.logger.warn(`No genres found for ${artist.name}`);
    }

    return genres;
  }

  async enrichAllArtists(source: IngestionSource = IngestionSource.ALL) {
    const artists = await this.prisma.artist.findMany({
      where: {
        subgenres: {
          none: {},
        },
      },
      take: 50, // Process in batches
    });

    this.logger.log(`Enriching ${artists.length} artists without genres`);

    const results: any[] = [];
    for (const artist of artists) {
      try {
        const genres = await this.enrichArtist(artist.id, source);
        results.push({ artist: artist.name, genres: genres.length });
      } catch (error) {
        this.logger.error(`Failed to enrich ${artist.name}:`, error.message);
      }
    }

    return results;
  }

  private async enrichFromAllSources(artist: any) {
    const allMappings: any[] = [];

    // Try MusicBrainz
    if (artist.musicBrainzId || artist.name) {
      const mbGenres = await this.musicBrainzService.enrichArtistWithGenres(
        artist.name,
        artist.musicBrainzId,
      );
      if (mbGenres.length > 0) {
        allMappings.push(mbGenres);
      }
    }

    // Try Last.fm
    if (artist.lastfmName || artist.name) {
      const lfmGenres = await this.lastFmService.enrichArtistWithGenres(
        artist.lastfmName || artist.name,
      );
      if (lfmGenres.length > 0) {
        allMappings.push(lfmGenres);
      }
    }

    // Aggregate results from multiple sources
    if (allMappings.length > 0) {
      return this.genreMapper.aggregateMappings(allMappings);
    }

    // Fallback to GPT if no results
    this.logger.log(`No genres from APIs, trying GPT for ${artist.name}`);
    return this.gptService.inferGenres(artist.name);
  }

  async seedArtistsFromJson(filePath: string) {
    // This would read a JSON file and create artists
    // Implementation depends on the file format
    this.logger.log(`Seeding artists from ${filePath}`);
    // TODO: Implement file reading and parsing
  }

  async updateArtistExternalIds(
    artistId: string,
    externalIds: {
      musicBrainzId?: string;
      discogsId?: string;
      lastfmName?: string;
      deezerId?: string;
      spotifyId?: string;
    },
  ) {
    return this.prisma.artist.update({
      where: { id: artistId },
      data: externalIds,
    });
  }

  async getEnrichmentStats() {
    const [total, withGenres, withoutGenres] = await Promise.all([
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
          subgenres: {
            none: {},
          },
        },
      }),
    ]);

    return {
      total,
      withGenres,
      withoutGenres,
      percentage: total > 0 ? (withGenres / total) * 100 : 0,
    };
  }
}
