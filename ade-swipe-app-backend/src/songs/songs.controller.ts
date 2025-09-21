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
import { SongsService } from './songs.service';
import type { CreateSongDto, UpdateSongDto } from './dto/song.dto';
import { CreateSongDtoSchema, UpdateSongDtoSchema } from './dto/song.dto';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('songs')
export class SongsController {
  constructor(private songsService: SongsService) {}

  @Post()
  @UsePipes(new ZodValidationPipe(CreateSongDtoSchema))
  create(@Body() createSongDto: CreateSongDto) {
    return this.songsService.create(createSongDto);
  }

  /* Get 10 random songs: 
     First: 10 random songs 
     Then: each 10 songs which are based on the liked (sub-)genres and facets; songs from artists the user might like */
  // TODO

  @Get()
  findAll(
    @Query('skip') skip?: string,
    @Query('take') take?: string,
    @Query('search') search?: string,
  ) {
    if (search) {
      return this.songsService.search(search, take ? parseInt(take) : 20);
    }

    return this.songsService.findAll({
      skip: skip ? parseInt(skip) : undefined,
      take: take ? parseInt(take) : undefined,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.songsService.findOne(id);
  }

  @Patch(':id')
  @UsePipes(new ZodValidationPipe(UpdateSongDtoSchema))
  update(@Param('id') id: string, @Body() updateSongDto: UpdateSongDto) {
    return this.songsService.update(id, updateSongDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.songsService.remove(id);
  }
}
