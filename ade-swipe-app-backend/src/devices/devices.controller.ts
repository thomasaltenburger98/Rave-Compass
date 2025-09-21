import {
  Controller,
  Post,
  Delete,
  Body,
  Param,
  UsePipes,
  UseGuards,
  Request,
} from '@nestjs/common';
import { DevicesService } from './devices.service';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { CreateDeviceTokenDto } from './dto/device-token.dto';
import { CreateDeviceTokenDtoSchema } from './dto/device-token.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from 'src/user/user.controller';

@Controller('devices')
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Post()
  @UsePipes(new ZodValidationPipe(CreateDeviceTokenDtoSchema))
  @UseGuards(JwtAuthGuard)
  create(
    @Request() req: AuthenticatedRequest,
    @Body() dto: CreateDeviceTokenDto,
  ) {
    req.user.sub; // userId from JWT payload
    return this.devicesService.create(req.user.sub, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(@Param('id') id: string) {
    return this.devicesService.remove(id);
  }
}
