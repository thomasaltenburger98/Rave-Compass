import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request, UsePipes } from '@nestjs/common';
import { ETAService } from './eta.service';
import { CreateETADto, UpdateETADto, GetETAQuery } from './dto/eta.dto';
import { CreateETADtoSchema, UpdateETADtoSchema, GetETAQuerySchema } from './dto/eta.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

interface AuthenticatedRequest {
  user: {
    userId: string;
    email: string;
  };
}

@Controller('eta')
@UseGuards(JwtAuthGuard) // All ETA endpoints require authentication
export class ETAController {
  constructor(private etaService: ETAService) {}

  @Post()
  @UsePipes(new ZodValidationPipe(CreateETADtoSchema))
  create(@Body() createETADto: CreateETADto, @Request() req: AuthenticatedRequest) {
    const userId = req.user.userId;
    return this.etaService.create(userId, createETADto);
  }

  @Get('my-etas')
  getMyETAs(
    @Query('limit') limit?: string,
    @Query('skip') skip?: string,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user.userId;
    return this.etaService.findAllByUser(
      userId,
      limit ? parseInt(limit) : 20,
      skip ? parseInt(skip) : 0,
    );
  }

  @Get('event/:eventId')
  getETAForEvent(
    @Param('eventId') eventId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user.userId;
    return this.etaService.findByUserAndEvent(userId, eventId);
  }

/*   @Get('event/:eventId/all')
  getAllETAsForEvent(
    @Param('eventId') eventId: string,
    @Query('limit') limit?: string,
    @Query('skip') skip?: string,
  ) {
    return this.etaService.findAllByEvent(
      eventId,
      limit ? parseInt(limit) : 20,
      skip ? parseInt(skip) : 0,
    );
  } */

  @Put('event/:eventId')
  @UsePipes(new ZodValidationPipe(UpdateETADtoSchema))
  updateETA(
    @Param('eventId') eventId: string,
    @Body() updateETADto: UpdateETADto,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user.userId;
    return this.etaService.update(userId, eventId, updateETADto);
  }

  @Delete('event/:eventId')
  deleteETA(
    @Param('eventId') eventId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user.userId;
    return this.etaService.delete(userId, eventId);
  }
}
