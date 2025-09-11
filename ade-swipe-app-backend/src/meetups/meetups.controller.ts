import { Controller, Get, Query, Post, Param, Body, Request, UseGuards } from '@nestjs/common';
import { MeetupsService } from './meetups.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('meetups')
@UseGuards(JwtAuthGuard)
export class MeetupsController {
  constructor(private readonly service: MeetupsService) {}

  @Get()
  async getAll(@Query('taste') taste?: string, @Request() req?: any) {
    const filter = taste === 'true';
    const currentUserId = req?.user?.sub;
    return this.service.findAll(filter, currentUserId);
  }

  @Get(':id')
  async getOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post(':id/like')
  like(@Param('id') id: string, @Body('from') from?: string) {
    return this.service.like(id, from);
  }
}
