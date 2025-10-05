import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UsePipes,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  Put,
} from '@nestjs/common';
import { FestivalsService } from './festivals.service';
import {
  GetFestivalsQueryDto,
  FestivalResponseDto,
  FestivalSelectionRequestDto,
  UserFestivalSelectionResponseDto,
  GetFestivalsDtoSchema,
  FestivalSelectionDtoSchema,
} from './dto/festival.dto';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

interface AuthenticatedRequest {
  user: {
    userId: string;
    email: string;
  };
}

@Controller('festivals')
export class FestivalsController {
  constructor(private readonly festivalsService: FestivalsService) {}

  @Get()
  async findAll(
    @Query('city') city?: string,
    @Query('country') country?: string,
    @Query('year') year?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const query = {
      city,
      country,
      year: year ? parseInt(year) : undefined,
      skip: skip ? parseInt(skip) : undefined,
      take: take ? parseInt(take) : undefined,
    };

    // Validate query parameters
    const validatedQuery = GetFestivalsDtoSchema.parse(query);

    return this.festivalsService.findAll(validatedQuery);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.festivalsService.findOne(id);
  }

  @Post('select')
  @UsePipes(new ZodValidationPipe(FestivalSelectionDtoSchema))
  @HttpCode(HttpStatus.OK)
  async selectFestival(@Body() selectionDto: FestivalSelectionRequestDto) {
    return this.festivalsService.selectFestival(
      selectionDto.userId,
      selectionDto,
    );
  }

  @Get('user/selection')
  @UseGuards(JwtAuthGuard)
  async getUserSelection(@Request() req: AuthenticatedRequest) {
    const userId = req.user.userId;
    return this.festivalsService.getUserSelection(userId);
  }

  @Put('user/selection')
  @UseGuards(JwtAuthGuard)
  async updateUserSelection(@Request() req: AuthenticatedRequest, @Body() selectionDto: FestivalSelectionRequestDto) {
    const userId = req.user.userId;
    return this.festivalsService.updateUserSelection(userId, selectionDto);
  }
}
