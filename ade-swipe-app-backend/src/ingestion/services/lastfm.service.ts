import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { GenreMapperService } from './genre-mapper.service';

@Injectable()
export class LastFmService {
  private readonly logger = new Logger(LastFmService.name);
  private readonly apiKey: string;
  private readonly baseUrl = 'https://ws.audioscrobbler.com/2.0/';

  constructor(
    private httpService: HttpService,
    private configService: ConfigService,
    private genreMapper: GenreMapperService,
  ) {
    this.apiKey =
      this.configService.get<string>('LASTFM_API_KEY') || 'placeholder-key';
  }

  async getArtistInfo(artistName: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(this.baseUrl, {
          params: {
            method: 'artist.getinfo',
            artist: artistName,
            api_key: this.apiKey,
            format: 'json',
          },
        }),
      );

      return response.data.artist;
    } catch (error) {
      this.logger.error(
        `Failed to fetch artist info for ${artistName}:`,
        error.message,
      );
      return null;
    }
  }

  async getArtistTopTags(artistName: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(this.baseUrl, {
          params: {
            method: 'artist.gettoptags',
            artist: artistName,
            api_key: this.apiKey,
            format: 'json',
          },
        }),
      );

      return response.data.toptags?.tag || [];
    } catch (error) {
      this.logger.error(
        `Failed to fetch tags for ${artistName}:`,
        error.message,
      );
      return [];
    }
  }

  async getSimilarArtists(artistName: string, limit = 10) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(this.baseUrl, {
          params: {
            method: 'artist.getsimilar',
            artist: artistName,
            api_key: this.apiKey,
            format: 'json',
            limit,
          },
        }),
      );

      return response.data.similarartists?.artist || [];
    } catch (error) {
      this.logger.error(
        `Failed to fetch similar artists for ${artistName}:`,
        error.message,
      );
      return [];
    }
  }

  async enrichArtistWithGenres(artistName: string) {
    // Get artist tags
    const tags = await this.getArtistTopTags(artistName);

    // Get similar artists for better genre inference
    const similarArtists = await this.getSimilarArtists(artistName, 5);

    // Collect tags from similar artists (lighter weight)
    const similarTags: string[] = [];
    for (const similar of similarArtists.slice(0, 3)) {
      const simTags = await this.getArtistTopTags(similar.name);
      similarTags.push(...simTags.slice(0, 3).map((t) => t.name));
    }

    // Map primary tags
    const primaryMappings = this.genreMapper.mapLastFmTags(tags.slice(0, 10));

    // Map similar artist tags with lower weight
    const similarMappings = this.genreMapper.mapTagsToGenres(similarTags);

    // Aggregate with more weight on primary
    if (primaryMappings.length > 0) {
      return primaryMappings;
    }

    // Fallback to similar artist genres
    return similarMappings;
  }
}
