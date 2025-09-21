import {
  Controller,
  Post,
  Delete,
  Body,
  Param,
  UsePipes,
} from '@nestjs/common';
import { DevicesService } from './devices.service';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { CreateDeviceTokenDto } from './dto/device-token.dto';
import { CreateDeviceTokenDtoSchema } from './dto/device-token.dto';

@Controller('devices')
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Post()
  @UsePipes(new ZodValidationPipe(CreateDeviceTokenDtoSchema))
  create(@Body() dto: CreateDeviceTokenDto) {
    return this.devicesService.create(dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.devicesService.remove(id);
  }
}
