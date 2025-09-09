import { Controller, Get } from '@nestjs/common';
import { VibesService } from './vibes.service';

@Controller('vibes')
export class VibesController {
  constructor(private vibesService: VibesService) {}

  @Get()
  async findAll() {
    return this.vibesService.findAll();
  }
}
