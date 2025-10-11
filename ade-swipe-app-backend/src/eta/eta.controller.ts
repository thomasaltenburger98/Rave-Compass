import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  UsePipes,
} from '@nestjs/common';
import { ETAService } from './eta.service';
import * as etaDto from './dto/eta.dto';
import {
  CreateETADtoSchema,
  UpdateETADtoSchema,
  GetETAQuerySchema,
} from './dto/eta.dto';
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
  create(
    @Body() createETADto: etaDto.CreateETADto,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user.userId;
    return this.etaService.create(userId, createETADto);
  }

  @Get('event/:eventId')
  getETAForEvent(
    @Param('eventId') eventId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.etaService.findByUserAndEvent(req.user.userId, eventId);
  }

  @Post('calculate')
  calculateETAFromLocation(
    @Body()
    body: {
      userLat: number;
      userLng: number;
      eventId: string;
      transportMode?: string;
    },
  ) {
    const { userLat, userLng, eventId, transportMode = 'walking' } = body;
    return this.etaService.calculateETAFromLocation(
      userLat,
      userLng,
      eventId,
      transportMode,
    );
  }

  @Post('refresh')
  refreshAllETAs() {
    // @Request() req: AuthenticatedRequest,
    const userId = '1';
    return this.etaService.refreshETAsForUser(userId);
  }
}
