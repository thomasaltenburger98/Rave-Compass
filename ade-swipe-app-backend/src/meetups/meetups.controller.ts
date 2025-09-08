import { Controller, Get, Query, Post, Param, Body } from '@nestjs/common';
import { MeetupsService } from './meetups.service';

@Controller('meetups')
export class MeetupsController {
  constructor(private readonly service: MeetupsService) {}

  @Get()
  getAll(@Query('taste') taste?: string) {
    const filter = taste === 'true';
    return this.service.findAll(filter);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post(':id/like')
  like(@Param('id') id: string, @Body('from') from?: string) {
    return this.service.like(id, from);
  }
}
