import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UsePipes,
  Sse,
  MessageEvent,
  UseGuards,
  Request,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { EventsService } from './events.service';
import { ETAService } from '../eta/eta.service';
import type {
  CreateEventDto,
  UpdateEventDto,
  SearchEventDto,
  SearchEventResultDto,
} from './dto/event.dto';
import { CreateEventDtoSchema, UpdateEventDtoSchema } from './dto/event.dto';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

interface AuthenticatedRequest {
  user: {
    userId: string;
    email: string;
  };
}

@Controller('events')
export class EventsController {
  constructor(
    private eventsService: EventsService,
    private etaService: ETAService,
  ) {}

  @Post()
  @UsePipes(new ZodValidationPipe(CreateEventDtoSchema))
  create(@Body() createEventDto: CreateEventDto) {
    return this.eventsService.create(createEventDto);
  }

  @Get()
  findAll(@Query('skip') skip?: string, @Query('take') take?: string) {
    return this.eventsService.findAll({
      skip: skip ? parseInt(skip) : undefined,
      take: take ? parseInt(take) : undefined,
    });
  }

  @Get('search')
  @UseGuards(JwtAuthGuard)
  async search(
    @Request() req: AuthenticatedRequest,
    @Query('city') city?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('q') q?: string,
    @Query('genres') genres?: string,
    @Query('vibes') vibes?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
    @Query('sortBy') sortBy?: string,
    @Query('personalized') personalized?: string,
    @Query('eta') eta?: string,
  ): Promise<SearchEventResultDto> {
    const userId = req.user.userId;
    console.log('[EventsController] search for user:', userId);
    const dto: SearchEventDto = {
      city,
      from,
      to,
      q,
      genres: genres ? genres.split(',') : undefined,
      vibes: vibes ? vibes.split(',') : undefined,
      skip: skip ? parseInt(skip) : undefined,
      take: take ? parseInt(take) : undefined,
      sortBy: sortBy as 'likes' | 'time' | 'distance' | undefined,
      personalized: personalized === 'true',
    };
    const result = await this.eventsService.search(dto, userId);
    result.events = await this.mergeEventsWithETA(result.events, userId);


    // Filter by ETA if 'eta' query param is provided
    if (eta) {
      const etaLimit = parseInt(eta);
      result.events = result.events.filter((event) => {
        // Only include events with eta <= etaLimit (and eta not null)
        return event.eta !== null && event.eta <= etaLimit;
      });
    }

    // Handle distance sorting after ETA data is merged
    if (dto.sortBy === 'distance') {
      result.events = result.events.sort((a, b) => {
        const etaA = a.eta ?? Infinity;
        const etaB = b.eta ?? Infinity;
        return etaA - etaB;
      });
    }

    return result;
  }

  // @Get('upcoming')
  /*   findUpcoming(
    @Query('city') city?: string,
    @Query('limit') limit?: string,
    @Query('skip') skip?: string,
  ) {
    return this.eventsService.findUpcoming(
      city,
      limit ? parseInt(limit) : 20,
      skip ? parseInt(skip) : 0,
    );
  } */

  @Get('upcoming')
  @UseGuards(JwtAuthGuard)
  findUpcomingWithETA(
    @Request() req: AuthenticatedRequest,
    @Query('city') city?: string,
    @Query('limit') limit?: string,
    @Query('skip') skip?: string,
  ) {
    const events = this.eventsService.findUpcoming(
      city,
      limit ? parseInt(limit) : 20,
      skip ? parseInt(skip) : 0,
      req.user.userId,
    );

    return this.mergeEventsWithETA(events, req.user.userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.eventsService.findOne(id);
  }

  @Patch(':id')
  @UsePipes(new ZodValidationPipe(UpdateEventDtoSchema))
  update(@Param('id') id: string, @Body() updateEventDto: UpdateEventDto) {
    return this.eventsService.update(id, updateEventDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.eventsService.remove(id);
  }

  @Post(':id/like')
  like(@Param('id') id: string, @Body() body: { like: boolean }) {
    if (body.like) {
      return this.eventsService.like(id);
    } else {
      return this.eventsService.dislike(id);
    }
  }

  @Post(':id/rate')
  rate(
    @Param('id') id: string,
    @Body() body: { mood: number; capacity: number },
  ) {
    return this.eventsService.rateEvent(id, body.mood, body.capacity);
  }

  @Get(':id/comments')
  comments(
    @Param('id') id: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.eventsService.getComments(
      id,
      skip ? parseInt(skip) : 0,
      take ? parseInt(take) : 10,
    );
  }

  @Post(':id/comment')
  //@UseGuards(JwtAuthGuard)
  comment(
    @Param('id') id: string,
    @Body() body: { comment: string },
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user.userId; // Extract authenticated user ID from JWT token
    return this.eventsService.addComment(id, userId, body.comment);
  }

  @Sse(':id/comments/sse')
  commentsSse(@Param('id') id: string): Observable<MessageEvent> {
    return this.eventsService.commentStream(id);
  }

  // New EventGenre and EventFacet endpoints
  @Post(':id/update-tags')
  updateEventTags(@Param('id') id: string) {
    return this.eventsService.updateEventTags(id);
  }

  @Get(':id/genres')
  getEventGenres(@Param('id') id: string) {
    return this.eventsService.getEventGenres(id);
  }

  @Get(':id/facets')
  getEventFacets(@Param('id') id: string) {
    return this.eventsService.getEventFacets(id);
  }

  @Post(':id/genres')
  updateEventGenres(
    @Param('id') id: string,
    @Body() body: { genres: { genreId: string; weight: number }[] },
  ) {
    return this.eventsService.updateEventGenres(id, body.genres);
  }

  @Post(':id/facets')
  updateEventFacets(
    @Param('id') id: string,
    @Body() body: { facets: { facetId: string; weight: number }[] },
  ) {
    return this.eventsService.updateEventFacets(id, body.facets);
  }

  /**
   * Merges ETA data with events for a specific user
   * @param eventsParam Promise that resolves to events array
   * @param userId User ID to fetch ETA data for
   * @returns Events with ETA data merged in
   */
  private async mergeEventsWithETA(
    eventsParam: Promise<any[]> | any[],
    userId: string,
  ) {
    console.log('[mergeEventsWithETA]', userId);
    const events = await eventsParam;

    // Process events in parallel to get ETA data
    let etaData;
    try {
      console.log('[mergeEventsWithETA] findByUserAndEvents: ');
      etaData = await this.etaService.findByUserAndEvents(
        userId,
        events,
        'walking',
      );
    } catch (error) {
      return events;
    }

    const eventsWithETA = events.map((event) => {
      const eta = etaData.find((eta) => eta.eventId === event.id);
      return {
        ...event,
        eta: eta?.estimatedMinutes || null,
      };
    });

    return eventsWithETA;
  }
}
