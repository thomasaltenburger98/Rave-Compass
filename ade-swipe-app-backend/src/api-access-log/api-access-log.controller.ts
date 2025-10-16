import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiAccessLogService } from './api-access-log.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('api-access-log')
@UseGuards(JwtAuthGuard)
export class ApiAccessLogController {
  constructor(private readonly apiAccessLogService: ApiAccessLogService) {}

  @Get('by-user')
  async getLogsByUser(
    @Query('userId') userId: string,
    @Query('limit') limit?: number,
  ) {
    return this.apiAccessLogService.getLogsByUser(userId, limit);
  }

  @Get('by-endpoint')
  async getLogsByEndpoint(
    @Query('endpoint') endpoint: string,
    @Query('limit') limit?: number,
  ) {
    return this.apiAccessLogService.getLogsByEndpoint(endpoint, limit);
  }

  @Get('by-ip')
  async getLogsByIp(
    @Query('ipAddress') ipAddress: string,
    @Query('limit') limit?: number,
  ) {
    return this.apiAccessLogService.getLogsByIp(ipAddress, limit);
  }
}
