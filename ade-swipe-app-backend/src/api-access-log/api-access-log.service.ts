import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ApiAccessLogService {
  private readonly logger = new Logger(ApiAccessLogService.name);

  constructor(private prisma: PrismaService) {}

  async logAccess(data: {
    userId?: string;
    ipAddress: string;
    endpoint: string;
    method: string;
    statusCode: number;
    userAgent?: string;
  }): Promise<void> {
    try {
      // Anonymize IP address (remove last octet)
      const anonymizedIp = this.anonymizeIp(data.ipAddress);

      // Fire-and-forget logging to avoid blocking requests
      this.prisma.apiAccessLog
        .create({
          data: {
            userId: data.userId,
            ipAddress: anonymizedIp,
            endpoint: data.endpoint,
            method: data.method,
            statusCode: data.statusCode,
            userAgent: data.userAgent,
          },
        })
        .catch((error) => {
          this.logger.error('Failed to log API access', error);
        });
    } catch (error) {
      this.logger.error('Error in logAccess', error);
    }
  }

  private anonymizeIp(ip: string): string {
    if (!ip) return 'unknown';

    // Handle IPv4
    if (ip.includes('.')) {
      const parts = ip.split('.');
      if (parts.length === 4) {
        parts[3] = '0';
        return parts.join('.');
      }
    }

    // Handle IPv6 - remove last segment
    if (ip.includes(':')) {
      const parts = ip.split(':');
      if (parts.length > 1) {
        parts[parts.length - 1] = '0';
        return parts.join(':');
      }
    }

    return ip;
  }

  async getLogsByUser(userId: string, limit = 100) {
    return this.prisma.apiAccessLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async getLogsByEndpoint(endpoint: string, limit = 100) {
    return this.prisma.apiAccessLog.findMany({
      where: { endpoint },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async getLogsByIp(ipAddress: string, limit = 100) {
    return this.prisma.apiAccessLog.findMany({
      where: { ipAddress },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
