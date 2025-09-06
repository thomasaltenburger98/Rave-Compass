import { Controller, Get, Param } from '@nestjs/common';
import { GenresService } from './genres.service';

@Controller('genres')
export class GenresController {
  constructor(private genresService: GenresService) {}

  @Get()
  async findAll() {
    return this.genresService.findAll();
  }

  @Get('hierarchy')
  async getHierarchy() {
    return this.genresService.getGenreHierarchy();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.genresService.findById(id);
  }
}
