import { Controller, Get, Query, Param } from '@nestjs/common';
import { RecommendService } from './recommend.service';

@Controller('recommend')
export class RecommendController {
  constructor(private recommendService: RecommendService) {}

  @Get('artists')
  recommendArtists(
    @Query('userId') userId: string,
    @Query('limit') limit?: string,
    @Query('excludeIds') excludeIds?: string,
  ) {
    return this.recommendService.recommendArtists({
      userId,
      limit: limit ? parseInt(limit) : 20,
      excludeIds: excludeIds ? excludeIds.split(',') : undefined,
    });
  }

  @Get('events')
  recommendEvents(
    @Query('userId') userId: string,
    @Query('city') city?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('limit') limit?: string,
  ) {
    return this.recommendService.recommendEvents({
      userId,
      city,
      from,
      to,
      limit: limit ? parseInt(limit) : 20,
    });
  }

  @Get('score/artist/:artistId')
  scoreArtist(
    @Query('userId') userId: string,
    @Param('artistId') artistId: string,
  ) {
    return this.recommendService.scoreArtist(userId, artistId);
  }

  @Get('score/event/:eventId')
  scoreEvent(
    @Query('userId') userId: string,
    @Param('eventId') eventId: string,
  ) {
    return this.recommendService.scoreEvent(userId, eventId);
  }
}
