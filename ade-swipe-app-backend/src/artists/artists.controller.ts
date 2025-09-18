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
} from '@nestjs/common';
import { ArtistsService } from './artists.service';
import type { CreateArtistDto, UpdateArtistDto } from './dto/artist.dto';
import { CreateArtistDtoSchema, UpdateArtistDtoSchema } from './dto/artist.dto';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('artists')
export class ArtistsController {
  constructor(private artistsService: ArtistsService) {}

  @Post()
  @UsePipes(new ZodValidationPipe(CreateArtistDtoSchema))
  create(@Body() createArtistDto: CreateArtistDto) {
    return this.artistsService.create(createArtistDto);
  }

  @Get()
  findAll(
    @Query('skip') skip?: string,
    @Query('take') take?: string,
    @Query('search') search?: string,
  ) {
    if (search) {
      return this.artistsService.search(search, take ? parseInt(take) : 20);
    }

    return this.artistsService.findAll({
      skip: skip ? parseInt(skip) : undefined,
      take: take ? parseInt(take) : undefined,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.artistsService.findOne(id);
  }

  @Patch(':id')
  @UsePipes(new ZodValidationPipe(UpdateArtistDtoSchema))
  update(@Param('id') id: string, @Body() updateArtistDto: UpdateArtistDto) {
    return this.artistsService.update(id, updateArtistDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.artistsService.remove(id);
  }
}
