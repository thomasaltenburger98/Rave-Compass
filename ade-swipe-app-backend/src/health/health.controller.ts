import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async check() {
    try {
      // Check database connection
      if (this.prisma) {
        await this.prisma.$queryRaw`SELECT 1`;
        return {
          status: 'ok',
          timestamp: new Date().toISOString(),
          database: 'connected',
        };
      } else {
        return {
          status: 'error',
          timestamp: new Date().toISOString(),
          database: 'disconnected',
          error: 'Prisma service not available',
        };
      }
    } catch (error) {
      return {
        status: 'error',
        timestamp: new Date().toISOString(),
        database: 'disconnected',
        error: error.message,
      };
    }
  }

  @Get('simple')
  simple() {
    return {
      status: 'ok',
      message: 'API is working',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('stats')
  async stats() {
    const [users, artists, events, genres, feedbacks] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.artist.count(),
      this.prisma.event.count(),
      this.prisma.genre.count(),
      this.prisma.feedback.count(),
    ]);

    return {
      users,
      artists,
      events,
      genres,
      feedbacks,
    };
  }
}
