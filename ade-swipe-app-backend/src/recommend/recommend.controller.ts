import {
  Controller,
  Get,
  Post,
  Delete,
  Query,
  Param,
  Body,
  UsePipes,
  UseGuards,
  Request,
} from '@nestjs/common';
import { RecommendService } from './recommend.service';
import type { SaveRecommendationDto } from './dto/recommend.dto';
import { SaveRecommendationDtoSchema } from './dto/recommend.dto';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

interface AuthenticatedRequest {
  user: {
    sub: string; // userId from JWT payload
    email?: string;
    isGuest: boolean;
  };
}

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

  // Temporary test endpoint without auth - MUST be before @Get('feed') to match first
  @Get('feed/test')
  getFeedTest(
    @Query('userId') userId: string,
    @Query('limit') limit?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.recommendService.getFeed({
      userId,
      limit: limit ? parseInt(limit) : undefined,
      skip: skip ? parseInt(skip) : undefined,
      take: take ? parseInt(take) : undefined,
    });
  }

  @Get('feed')
  @UseGuards(JwtAuthGuard)
  getFeed(
    @Request() req: AuthenticatedRequest,
    @Query('limit') limit?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const userId = req.user.sub;
    return this.recommendService.getFeed({
      userId,
      limit: limit ? parseInt(limit) : undefined,
      skip: skip ? parseInt(skip) : undefined,
      take: take ? parseInt(take) : undefined, 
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

  // New Recommendation persistence endpoints
  @Post('save')
  @UsePipes(new ZodValidationPipe(SaveRecommendationDtoSchema))
  saveRecommendation(@Body() dto: SaveRecommendationDto) {
    return this.recommendService.saveRecommendation(dto);
  }

  @Get(':id')
  getRecommendation(@Param('id') id: string) {
    return this.recommendService.getRecommendation(id);
  }

  @Get('user/:userId')
  getUserRecommendations(
    @Param('userId') userId: string,
    @Query('limit') limit?: string,
  ) {
    return this.recommendService.getUserRecommendations(
      userId,
      limit ? parseInt(limit) : 20,
    );
  }

  @Get('event/:eventId')
  getEventRecommendations(
    @Param('eventId') eventId: string,
    @Query('limit') limit?: string,
  ) {
    return this.recommendService.getEventRecommendations(
      eventId,
      limit ? parseInt(limit) : 20,
    );
  }

  @Get('user/:userId/stats')
  getRecommendationStats(@Param('userId') userId: string) {
    return this.recommendService.getRecommendationStats(userId);
  }

  @Delete('user/:userId/event/:eventId')
  deleteRecommendation(
    @Param('userId') userId: string,
    @Param('eventId') eventId: string,
  ) {
    return this.recommendService.deleteRecommendation(userId, eventId);
  }
}
