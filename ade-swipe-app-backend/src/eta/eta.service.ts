import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateETADto, UpdateETADto } from './dto/eta.dto';

@Injectable()
export class ETAService {
  private readonly logger = new Logger(ETAService.name);

  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreateETADto) {
    this.logger.log(`Creating ETA for user ${userId} to event ${dto.eventId}`);
    
    // Check if event exists
    const event = await this.prisma.event.findUnique({
      where: { id: dto.eventId },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${dto.eventId} not found`);
    }

    // Upsert ETA (create or update if exists)
    return this.prisma.eTA.upsert({
      where: {
        userId_eventId: {
          userId,
          eventId: dto.eventId,
        },
      },
      update: {
        estimatedMinutes: dto.estimatedMinutes,
        distanceKm: dto.distanceKm,
        transportMode: dto.transportMode,
        lastUpdated: new Date(),
      },
      create: {
        userId,
        eventId: dto.eventId,
        estimatedMinutes: dto.estimatedMinutes,
        distanceKm: dto.distanceKm,
        transportMode: dto.transportMode,
        createdAt: new Date(),
      },
      include: {
        event: {
          select: {
            id: true,
            name: true,
            venue: true,
            startAt: true,
          },
        },
      },
    });
  }

  async findByUserAndEvent(userId: string, eventId: string) {
    const eta = await this.prisma.eTA.findUnique({
      where: {
        userId_eventId: {
          userId,
          eventId,
        },
      },
      include: {
        event: {
          select: {
            id: true,
            name: true,
            venue: true,
            startAt: true,
            latitude: true,
            longitude: true,
          },
        },
      },
    });

    if (!eta) {
      throw new NotFoundException(`ETA not found for user ${userId} and event ${eventId}`);
    }

    return eta;
  }

  async findAllByUser(userId: string, limit: number = 20, skip: number = 0) {
    return this.prisma.eTA.findMany({
      where: { userId },
      include: {
        event: {
          select: {
            id: true,
            name: true,
            venue: true,
            startAt: true,
            latitude: true,
            longitude: true,
          },
        },
      },
      orderBy: {
        lastUpdated: 'desc',
      },
      take: limit,
      skip,
    });
  }

  /* async findAllByEvent(eventId: string, limit: number = 20, skip: number = 0) {
    return this.prisma.eTA.findMany({
      where: { eventId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
          },
        },
      },
      orderBy: {
        estimatedMinutes: 'asc',
      },
      take: limit,
      skip,
    });
  } */

  async update(userId: string, eventId: string, dto: UpdateETADto) {
    this.logger.log(`Updating ETA for user ${userId} to event ${eventId}`);

    // Check if ETA exists
    const existingETA = await this.prisma.eTA.findUnique({
      where: {
        userId_eventId: {
          userId,
          eventId,
        },
      },
    });

    if (!existingETA) {
      throw new NotFoundException(`ETA not found for user ${userId} and event ${eventId}`);
    }

    return this.prisma.eTA.update({
      where: {
        userId_eventId: {
          userId,
          eventId,
        },
      },
      data: {
        ...dto,
        lastUpdated: new Date(),
      },
      include: {
        event: {
          select: {
            id: true,
            name: true,
            venue: true,
            startAt: true,
          },
        },
      },
    });
  }

  async delete(userId: string, eventId: string) {
    this.logger.log(`Deleting ETA for user ${userId} to event ${eventId}`);

    const eta = await this.prisma.eTA.findUnique({
      where: {
        userId_eventId: {
          userId,
          eventId,
        },
      },
    });

    if (!eta) {
      throw new NotFoundException(`ETA not found for user ${userId} and event ${eventId}`);
    }

    return this.prisma.eTA.delete({
      where: {
        userId_eventId: {
          userId,
          eventId,
        },
      },
    });
  }

  // Future: Add methods for external API integrations
  // async calculateETAFromLocation(userLat: number, userLng: number, eventId: string, transportMode: string)
  // async refreshETAsForUser(userId: string)
  // async getTrafficUpdates(userId: string, eventId: string)
}
