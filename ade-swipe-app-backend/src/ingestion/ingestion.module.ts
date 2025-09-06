import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { IngestionService } from './ingestion.service';
import { EnhancedIngestionService } from './enhanced-ingestion.service';
import { IngestionController } from './ingestion.controller';
import { GenreMapperService } from './services/genre-mapper.service';
import { EnhancedGenreMapperService } from './services/enhanced-genre-mapper.service';
import { LastFmService } from './services/lastfm.service';
import { MusicBrainzService } from './services/musicbrainz.service';
import { GptService } from './services/gpt.service';
import { EnhancedGptService } from './services/enhanced-gpt.service';
import { ArtistsModule } from '../artists/artists.module';

@Module({
  imports: [
    HttpModule,
    ArtistsModule,
  ],
  controllers: [IngestionController],
  providers: [
    IngestionService,
    EnhancedIngestionService,
    GenreMapperService,
    EnhancedGenreMapperService,
    LastFmService,
    MusicBrainzService,
    GptService,
    EnhancedGptService,
  ],
  exports: [IngestionService, EnhancedIngestionService],
})
export class IngestionModule {}
