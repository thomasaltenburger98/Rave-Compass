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
import type {
  CreateFeedbackDto,
  BatchFeedbackDto,
  CreateUserArtistFeedbackDto,
  BatchUserArtistFeedbackDto,
} from './dto/feedback.dto';
import {
  CreateFeedbackDtoSchema,
  BatchFeedbackDtoSchema,
  CreateUserArtistFeedbackDtoSchema,
  BatchUserArtistFeedbackDtoSchema,
} from './dto/feedback.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { UserService } from 'src/user/user.service';

interface AuthenticatedRequest {
  user: {
    sub: string; // userId from JWT payload
    email?: string;
    isGuest: boolean;
  };
}

@Controller('feedback')
export class FeedbackController {
  constructor(
    private feedbackService: FeedbackService,
    private userService: UserService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ZodValidationPipe(CreateFeedbackDtoSchema))
  create(
    @Body() createFeedbackDto: CreateFeedbackDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user.sub;
    return this.feedbackService.create({ ...createFeedbackDto, userId });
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

  // New UserArtistFeedback endpoints
  @Post('artist')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ZodValidationPipe(CreateUserArtistFeedbackDtoSchema))
  async createUserArtistFeedback(
    @Body() dto: CreateUserArtistFeedbackDto,
    @Request() req: AuthenticatedRequest,
  ) {
    console.log('#### I AM HERE: createUserArtistFeedback ####');
    const authenticatedUserId = req.user.sub;
    console.log('Authenticated user ID:', authenticatedUserId);
    return this.feedbackService.createUserArtistFeedback({
      ...dto,
      userId: authenticatedUserId,
    });
  }

  @Post('artist/batch')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ZodValidationPipe(BatchUserArtistFeedbackDtoSchema))
  createBatchUserArtistFeedback(@Request() req: AuthenticatedRequest, @Body() dto: BatchUserArtistFeedbackDto) {
    return this.feedbackService.createBatchUserArtistFeedback(
      {
      ...dto,
      userId: req.user.sub,
    }
    );
  }

  @Get('artist/:userId')
  getUserArtistFeedback(
    @Param('userId') userId: string,
    @Query('limit') limit?: string,
  ) {
    return this.feedbackService.getUserArtistFeedback(
      userId,
      limit ? parseInt(limit) : 50,
    );
  }

  @Get('artist/:userId/stats')
  getUserArtistFeedbackStats(@Param('userId') userId: string) {
    return this.feedbackService.getUserArtistFeedbackStats(userId);
  }

  @Delete('artist/:userId/:artistId')
  removeUserArtistFeedback(
    @Param('userId') userId: string,
    @Param('artistId') artistId: string,
  ) {
    return this.feedbackService.removeUserArtistFeedback(userId, artistId);
  }
}
