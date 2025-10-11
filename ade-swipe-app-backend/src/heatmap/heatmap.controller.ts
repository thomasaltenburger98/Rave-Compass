import { Controller, Get } from '@nestjs/common';
import { HeatmapService } from './heatmap.service';

@Controller('heatmap')
export class HeatmapController {
  constructor(private readonly heatmapService: HeatmapService) {}

  /* @Get('')
  getHeatmap() {
    return this.heatmapService.getHeatmapData();
  } */
}
