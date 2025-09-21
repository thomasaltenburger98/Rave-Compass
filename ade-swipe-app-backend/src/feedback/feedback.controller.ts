import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  UsePipes,
} from '@nestjs/common';
import { FeedbackService } from './feedback.service';
import type { CreateFeedbackDto, BatchFeedbackDto } from './dto/feedback.dto';
import {
  CreateFeedbackDtoSchema,
  BatchFeedbackDtoSchema,
} from './dto/feedback.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('feedback')
export class FeedbackController {
  constructor(private feedbackService: FeedbackService) {}

  @Post()
  @UsePipes(new ZodValidationPipe(CreateFeedbackDtoSchema))
  create(@Body() createFeedbackDto: CreateFeedbackDto) {
    return this.feedbackService.create(createFeedbackDto);
  }

  @Post('batch')
  @UsePipes(new ZodValidationPipe(BatchFeedbackDtoSchema))
  createBatch(@Body() batchFeedbackDto: BatchFeedbackDto) {
    return this.feedbackService.createBatch(batchFeedbackDto);
  }

  @Get('user/:userId')
  getUserFeedback(
    @Param('userId') userId: string,
    @Query('limit') limit?: string,
  ) {
    return this.feedbackService.getUserFeedback(
      userId,
      limit ? parseInt(limit) : 50,
    );
  }

  @Get('user/:userId/stats')
  getUserStats(@Param('userId') userId: string) {
    return this.feedbackService.getFeedbackStats(userId);
  }

  @Get('user/:userId/profile')
  getUserProfile(@Param('userId') userId: string) {
    return this.feedbackService.getUserProfile(userId);
  }

  @Get('user/:userId/top-genres')
  getTopGenres(
    @Param('userId') userId: string,
    @Query('limit') limit?: string,
  ) {
    return this.feedbackService.getTopSubgenres(
      userId,
      limit ? parseInt(limit) : 5,
    );
  }

  @Get('user/:userId/top-subgenres')
  getTopSubgenres(
    @Param('userId') userId: string,
    @Query('limit') limit?: string,
  ) {
    return this.feedbackService.getTopSubgenres(
      userId,
      limit ? parseInt(limit) : 5,
    );
  }

  @Get('user/:userId/top-facets')
  getTopFacets(
    @Param('userId') userId: string,
    @Query('limit') limit?: string,
  ) {
    return this.feedbackService.getTopFacets(
      userId,
      limit ? parseInt(limit) : 5,
    );
  }

  @Delete('user/:userId/artist/:artistId')
  removeFeedback(
    @Param('userId') userId: string,
    @Param('artistId') artistId: string,
  ) {
    return this.feedbackService.removeFeedback(userId, artistId);
  }

  @Post('user/:userId/update-profile')
  updateProfile(@Param('userId') userId: string) {
    return this.feedbackService.updateUserProfile(userId);
  }
}
