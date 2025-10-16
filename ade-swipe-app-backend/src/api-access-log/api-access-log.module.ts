import { Module } from '@nestjs/common';
import { ApiAccessLogService } from './api-access-log.service';
import { ApiAccessLogController } from './api-access-log.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [ApiAccessLogController],
  providers: [ApiAccessLogService],
  exports: [ApiAccessLogService],
})
export class ApiAccessLogModule {}
