import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateETADto, UpdateETADto } from './dto/eta.dto';
import { UserService } from 'src/user/user.service';
import { EventsService } from 'src/events/events.service';
import {
  GoogleMapsService,
  RouteResponse,
} from './services/google-maps.service';
import { ETA, Event } from '@prisma/client';

@Injectable()
export class ETAService {
  private readonly logger = new Logger(ETAService.name);

  constructor(
    private prisma: PrismaService,
    private userService: UserService,
    private eventService: EventsService,
    private googleMapsService: GoogleMapsService,
  ) {}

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

    if (!eta || (eta && !this.isEtaValid(eta.lastUpdated))) {
      const user = await this.userService.findOne(userId);
      this.logger.log(
        `Calculating new ETA for user ${user?.id} to event ${eventId}`,
      );

      const event = await this.eventService.findOne(eventId);

      if (!user) {
        this.logger.error(`User ${userId} not found`);
        throw new NotFoundException(`User not found`);
      }

      // 1. Get event location from event (longitude, latitude)
      if (!event || !event.latitude || !event.longitude) {
        this.logger.error(`Event ${eventId} missing location coordinates`);
        throw new NotFoundException(`Event location not available`);
      }

      // 2. Get user location from user (longitude, latitude)
      if (!user.latitude || !user.longitude) {
        this.logger.error(`User ${userId} missing location coordinates`);
        throw new NotFoundException(`User location not available`);
      }

      // 3. Calculate ETA via Google Maps Routes API
      const transportMode = eta?.transportMode || 'walking'; // Use existing transport mode or default to walking

      let routeData = await this.googleMapsService.calculateRoute(
        user.latitude,
        user.longitude,
        event.latitude,
        event.longitude,
        transportMode,
      );

      // Fallback to straight-line calculation if Google Maps API fails
      if (!routeData) {
        this.logger.warn('Google Maps API failed, using fallback calculation');
        routeData = this.googleMapsService.calculateFallbackRoute(
          user.latitude,
          user.longitude,
          event.latitude,
          event.longitude,
          transportMode,
        );
      }

      const newETA: ETA = {
        id: '',
        userId,
        eventId,
        estimatedMinutes: routeData.estimatedMinutes,
        distanceKm: routeData.distanceKm,
        transportMode: routeData.transportMode,
        lastUpdated: new Date(),
        createdAt: new Date(),
      };

      // 4. Update ETA in database
      const updatedEta = this.prisma.eTA.upsert({
        where: {
          userId_eventId: {
            userId,
            eventId,
          },
        },
        update: {
          estimatedMinutes: newETA.estimatedMinutes,
          distanceKm: newETA.distanceKm,
          transportMode: newETA.transportMode,
          lastUpdated: new Date(),
        },
        create: {
          userId,
          eventId,
          estimatedMinutes: routeData.estimatedMinutes,
          distanceKm: routeData.distanceKm,
          transportMode: routeData.transportMode,
          createdAt: new Date(),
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

      // 5. Return ETA
      return newETA;
    }

    return eta;
  }

  async findByUserAndEvents(
    userId: string,
    events: Event[],
    transportMode: string = 'walking',
  ): Promise<RouteResponse[]> {
    const user = await this.userService.findOne(userId);
    this.logger.log(`Calculating new ETA for user ${user?.id} to events `);

    if (!user) {
      this.logger.error(`User ${userId} not found`);
      throw new NotFoundException(`User not found`);
    }

    // Use the actual user ID from the database, not the parameter
    const actualUserId = user.id;

    // Get user location from user (longitude, latitude)
    if (!user.latitude || !user.longitude) {
      this.logger.error(`User ${userId} missing location coordinates`);
      throw new NotFoundException(`User location not available`);
    }

    const recalculateEvents: Event[] = [];
    const restEventsETAs: ETA[] = [];

    console.log('ETA count: ' + (await this.prisma.eTA.count()));

    for (let i = 0; i < events.length; i++) {
      const event = events[i];
      const eta = await this.prisma.eTA.findUnique({
        where: { userId_eventId: { userId: actualUserId, eventId: event.id } },
      });
      if (!eta) {
        recalculateEvents.push(event);
      } else {
        restEventsETAs.push(eta);
      }
    }

    let routeData = await this.googleMapsService.calculateRoutes(
      user.latitude,
      user.longitude,
      recalculateEvents,
      transportMode,
    );
    console.log('Route data length: ' + routeData?.length);
    // save routeData into DB asynchronously (don't await for performance)
    if (routeData && routeData.length > 0) {
      const savePromises = routeData.map((e) => {
        console.log('Event ID: ' + e.eventId);
        if (e.eventId) {
          console.log('Saving ETA for event: ' + e.eventId);
          return this.prisma.eTA.create({
            data: {
              userId: actualUserId,
              eventId: e.eventId,
              estimatedMinutes: e.estimatedMinutes,
              distanceKm: e.distanceKm,
              transportMode: e.transportMode,
              lastUpdated: new Date(),
              createdAt: new Date(),
            },
          });
        }
      });

      // Fire and forget - don't await, but handle errors in background
      Promise.all(savePromises).catch((error) => {
        this.logger.error('Failed to save ETA records:', error);
      });
    }

    if (!routeData) {
      routeData = [];
    }
    console.log('Rest events ETAs length: ' + restEventsETAs.length);
    // TODO: merge routeData with restEventsETAs
    restEventsETAs.forEach((e) =>
      routeData?.push({
        distanceKm: e.distanceKm ?? 0,
        estimatedMinutes: e.estimatedMinutes,
        transportMode: e.transportMode,
        eventId: e.eventId,
      }),
    );
    console.log('Route data length: ' + routeData?.length);

    if (!routeData) {
      this.logger.warn('Google Maps API failed!');
      throw new Error('Google Maps API failed!');
    }

    return routeData;
  }

  private isEtaValid(date: Date | undefined) {
    return date && date > new Date(Date.now() - 1000 * 60 * 60 * 24); // TODO: use Threshold from config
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
      throw new NotFoundException(
        `ETA not found for user ${userId} and event ${eventId}`,
      );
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
      throw new NotFoundException(
        `ETA not found for user ${userId} and event ${eventId}`,
      );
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

  // Additional methods for ETA management
  async calculateETAFromLocation(
    userLat: number,
    userLng: number,
    eventId: string,
    transportMode: string = 'walking',
  ) {
    this.logger.log(
      `Calculating ETA from location (${userLat}, ${userLng}) to event ${eventId}`,
    );

    const event = await this.eventService.findOne(eventId);

    if (!event?.latitude || !event?.longitude) {
      throw new NotFoundException(`Event location not available`);
    }

    let routeData = await this.googleMapsService.calculateRoute(
      userLat,
      userLng,
      event.latitude,
      event.longitude,
      transportMode,
    );

    if (!routeData) {
      this.logger.warn('Google Maps API failed, using fallback calculation');
      routeData = this.googleMapsService.calculateFallbackRoute(
        userLat,
        userLng,
        event.latitude,
        event.longitude,
        transportMode,
      );
    }

    return routeData;
  }

  async refreshETAsForUser(userId: string) {
    this.logger.log(`Refreshing all ETAs for user ${userId}`);

    const userETAs = await this.prisma.eTA.findMany({
      where: { userId },
      include: { event: true },
    });

    const refreshPromises = userETAs.map(async (eta) => {
      try {
        return await this.findByUserAndEvent(userId, eta.eventId);
      } catch (error) {
        this.logger.error(
          `Failed to refresh ETA for event ${eta.eventId}:`,
          error.message,
        );
        return null;
      }
    });

    const results = await Promise.allSettled(refreshPromises);
    const successful = results.filter(
      (result) => result.status === 'fulfilled',
    ).length;

    this.logger.log(
      `Refreshed ${successful}/${userETAs.length} ETAs for user ${userId}`,
    );
    return { total: userETAs.length, successful };
  }
}
