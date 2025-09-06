import { Controller, Post, Get, Param, Query, Body } from '@nestjs/common';
import { IngestionService, IngestionSource } from './ingestion.service';
import { EnhancedIngestionService } from './enhanced-ingestion.service';

@Controller('ingestion')
export class IngestionController {
  constructor(
    private ingestionService: IngestionService,
    private enhancedIngestionService: EnhancedIngestionService,
  ) {}

  @Post('artist/:id/enrich')
  enrichArtist(
    @Param('id') id: string,
    @Query('source') source?: string,
  ) {
    const ingestionSource = source ? 
      IngestionSource[source.toUpperCase() as keyof typeof IngestionSource] : 
      IngestionSource.ALL;
    
    return this.ingestionService.enrichArtist(id, ingestionSource);
  }

  @Post('artist/:id/enrich-enhanced')
  enrichArtistEnhanced(
    @Param('id') id: string,
    @Query('source') source?: string,
  ) {
    const ingestionSource = source ? 
      IngestionSource[source.toUpperCase() as keyof typeof IngestionSource] : 
      IngestionSource.ALL;
    
    return this.enhancedIngestionService.enrichArtistEnhanced(id, ingestionSource);
  }

  @Post('artists/enrich')
  enrichAllArtists(@Query('source') source?: string) {
    const ingestionSource = source ? 
      IngestionSource[source.toUpperCase() as keyof typeof IngestionSource] : 
      IngestionSource.ALL;
    
    return this.ingestionService.enrichAllArtists(ingestionSource);
  }

  @Post('artists/enrich-enhanced')
  enrichAllArtistsEnhanced(@Query('source') source?: string) {
    const ingestionSource = source ? 
      IngestionSource[source.toUpperCase() as keyof typeof IngestionSource] : 
      IngestionSource.ALL;
    
    return this.enhancedIngestionService.enrichAllArtistsEnhanced(ingestionSource);
  }

  @Post('artist/:id/external-ids')
  updateExternalIds(
    @Param('id') id: string,
    @Body() externalIds: {
      musicBrainzId?: string;
      discogsId?: string;
      lastfmName?: string;
      deezerId?: string;
      spotifyId?: string;
    },
  ) {
    return this.ingestionService.updateArtistExternalIds(id, externalIds);
  }

  @Get('stats')
  getStats() {
    return this.ingestionService.getEnrichmentStats();
  }

  @Get('stats/enhanced')
  getEnhancedStats() {
    return this.enhancedIngestionService.getEnhancedEnrichmentStats();
  }

  @Get('test/dnb')
  testDnbClassification() {
    return this.enhancedIngestionService.testDnbClassification();
  }
}
