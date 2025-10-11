import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

export interface HeatmapPoint {
  latitude: number;
  longitude: number;
  weight: number;
  radius: number;
}

@Injectable()
export class HeatmapService {
  private readonly logger = new Logger(HeatmapService.name);

  constructor(private prisma: PrismaService) {}

  async getHeatmapData(): Promise<HeatmapPoint[]> {
    const users = await this.prisma.user.findMany({
      where: {
        latitude: { not: null },
        longitude: { not: null },
      },
      select: { latitude: true, longitude: true },
    });

    const locationMap = new Map<
      string,
      { latitude: number; longitude: number; count: number }
    >();

    for (const u of users) {
      const lat = u.latitude!;
      const lng = u.longitude!;
      const key = `${lat.toFixed(3)},${lng.toFixed(3)}`; // cluster ~100m
      const existing = locationMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        locationMap.set(key, {
          latitude: parseFloat(lat.toFixed(3)),
          longitude: parseFloat(lng.toFixed(3)),
          count: 1,
        });
      }
    }

    const counts = Array.from(locationMap.values()).map((v) => v.count);
    const maxCount = counts.length > 0 ? Math.max(...counts) : 1;

    return Array.from(locationMap.values()).map((v) => {
      const weight = v.count / maxCount;
      return {
        latitude: v.latitude,
        longitude: v.longitude,
        weight,
        radius: 100 + weight * 100,
      };
    });
  }

}
