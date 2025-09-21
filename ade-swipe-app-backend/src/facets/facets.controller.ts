import { Controller, Get, Param } from '@nestjs/common';
import { FacetsService } from './facets.service';

@Controller('facets')
export class FacetsController {
  constructor(private facetsService: FacetsService) {}

  @Get()
  async findAll() {
    return this.facetsService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.facetsService.findById(id);
  }
}
