import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { GenreMapperService } from './genre-mapper.service';

@Injectable()
export class MusicBrainzService {
  private readonly logger = new Logger(MusicBrainzService.name);
  private readonly userAgent: string;
  private readonly baseUrl = 'https://musicbrainz.org/ws/2/';

  constructor(
    private httpService: HttpService,
    private configService: ConfigService,
    private genreMapper: GenreMapperService,
  ) {
    this.userAgent =
      this.configService.get<string>('MUSICBRAINZ_APP') ||
      'ADE-Swipe-Festival-App/1.0.0';
  }

  async searchArtist(artistName: string) {
    try {
      await this.rateLimitDelay();

      const response = await firstValueFrom(
        this.httpService.get(`${this.baseUrl}artist/`, {
          params: {
            query: `artist:"${artistName}"`,
            fmt: 'json',
            limit: 5,
          },
          headers: {
            'User-Agent': this.userAgent,
          },
        }),
      );

      return response.data.artists?.[0] || null;
    } catch (error) {
      this.logger.error(
        `Failed to search artist ${artistName}:`,
        error.message,
      );
      return null;
    }
  }

  async getArtistById(mbid: string) {
    try {
      await this.rateLimitDelay();

      const response = await firstValueFrom(
        this.httpService.get(`${this.baseUrl}artist/${mbid}`, {
          params: {
            inc: 'tags+genres+recordings',
            fmt: 'json',
          },
          headers: {
            'User-Agent': this.userAgent,
          },
        }),
      );

      return response.data;
    } catch (error) {
      this.logger.error(`Failed to fetch artist ${mbid}:`, error.message);
      return null;
    }
  }

  async enrichArtistWithGenres(artistName: string, mbid?: string) {
    let artistData;

    if (mbid) {
      artistData = await this.getArtistById(mbid);
    } else {
      const searchResult = await this.searchArtist(artistName);
      if (searchResult?.id) {
        artistData = await this.getArtistById(searchResult.id);
      }
    }

    if (!artistData) {
      return [];
    }

    // Extract tags and genres
    const tags = artistData.tags || [];
    const genres = artistData.genres || [];

    // Combine and map
    const allTags = [
      ...tags.map((t) => ({ name: t.name, count: t.count || 0 })),
      ...genres.map((g) => ({ name: g.name, count: g.count || 0 })),
    ];

    return this.genreMapper.mapMusicBrainzTags(allTags);
  }

  private async rateLimitDelay() {
    // MusicBrainz requires 1 request per second
    await new Promise((resolve) => setTimeout(resolve, 1100));
  }
}
