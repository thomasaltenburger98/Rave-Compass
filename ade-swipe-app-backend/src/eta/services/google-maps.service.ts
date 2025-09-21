import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosResponse } from 'axios';
import { Event } from '@prisma/client';

export interface RouteResponse {
  estimatedMinutes: number;
  distanceKm: number;
  transportMode: string;
  eventId?: string;
}

export interface GoogleMapsRouteResponse {
  routes: Array<{
    legs: Array<{
      duration: {
        text: string;
        value: number; // duration in seconds
      };
      distance: {
        text: string;
        value: number; // distance in meters
      };
    }>;
  }>;
  status: string;
}

@Injectable()
export class GoogleMapsService {
  private readonly logger = new Logger(GoogleMapsService.name);
  private readonly apiKey: string;
  private readonly baseUrl =
    'https://routes.googleapis.com/directions/v2:computeRoutes';

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>('GOOGLE_MAPS_API_KEY') || '';
    if (!this.apiKey) {
      this.logger.warn('Google Maps API key not configured');
    }
    this.logger.log(
      '[GoogleMapsService] Google Maps API key configured:' + this.apiKey,
    );
  }

  async calculateRoute(
    originLat: number,
    originLng: number,
    destinationLat: number,
    destinationLng: number,
    transportMode: string = 'walking',
  ): Promise<RouteResponse | null> {
    this.logger.log(
      `Calculating route from ${originLat},${originLng} to ${destinationLat},${destinationLng} via ${transportMode}`,
    );

    if (!this.apiKey) {
      this.logger.error('Google Maps API key not configured');
      return null;
    }

    const body = {
      origin: {
        location: { latLng: { latitude: originLat, longitude: originLng } },
      },
      destination: {
        location: {
          latLng: { latitude: destinationLat, longitude: destinationLng },
        },
      },
      travelMode: this.mapTransportMode(transportMode),
      // Für Autofahren mit Verkehr: routingPreference: 'TRAFFIC_AWARE',
      // Optional: languageCode: 'de-AT', units: 'METRIC'
    };

    try {
      const { data } = await axios.post(this.baseUrl, body, {
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': this.apiKey,
          // Liefere nur, was du brauchst → schneller & günstiger
          'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters',
        },
      });

      const route = data?.routes?.[0];
      if (!route) {
        this.logger.warn('No routes found');
        return null;
      }

      const minutes = Math.ceil(
        this.parseISODurationToSeconds(route.duration) / 60,
      );
      const km = Math.round((route.distanceMeters / 1000) * 100) / 100;

      return { estimatedMinutes: minutes, distanceKm: km, transportMode };
    } catch (e: any) {
      this.logger.error(
        `Routes API error: ${e?.response?.data?.error?.message ?? e.message}`,
      );
      return null;
    }
  }

  async calculateRoutes(
    originLat: number,
    originLng: number,
    events: Event[],
    transportMode: string = 'walking',
  ): Promise<RouteResponse[] | null> {
    // Compute Route Matrix (1 Origin → N Destinations)
    this.logger.log(
      `Calculating route from ${originLat},${originLng} to ${events.length} events via ${transportMode}`,
    );

    if (!this.apiKey) {
      this.logger.error('Google Maps API key not configured');
      return null;
    }
    if (!events?.length) return null;

    // Ziele aus Events extrahieren (latitude/longitude erwartet)
    const destinations = events.map((ev, idx) => {
      const latitude = ev.latitude;
      const longitude = ev.longitude;

      if (typeof latitude !== 'number' || typeof longitude !== 'number') {
        this.logger.warn(
          `Event[${idx}] missing coordinates – will be skipped in matrix request.`,
        );
      }

      return {
        waypoint: {
          location: { latLng: { latitude, longitude } },
        },
      };
    });

    // Events ohne Koordinaten herausfiltern (merken der Mapping-Indices)
    const validDestinations: any[] = [];
    const destIndexMap: number[] = []; // Zielindex -> Original events[] Index
    destinations.forEach((d, i) => {
      const lat = d?.waypoint?.location?.latLng?.latitude;
      const lng = d?.waypoint?.location?.latLng?.longitude;
      if (typeof lat === 'number' && typeof lng === 'number') {
        destIndexMap.push(i);
        validDestinations.push(d);
      }
    });

    if (!validDestinations.length) {
      this.logger.warn('No valid destinations with coordinates.');
      return null;
    }

    const body = {
      origins: [
        {
          waypoint: {
            location: { latLng: { latitude: originLat, longitude: originLng } },
          },
        },
      ],
      destinations: validDestinations,
      travelMode: this.mapTransportMode(transportMode),
      // routingPreference: 'TRAFFIC_AWARE', // optional für DRIVE
      // languageCode: 'de-AT', units: 'METRIC' // optional (Texte), Distanzen bleiben Meter
    };

    try {
      const { data } = await axios.post(
        'https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix',
        body,
        {
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': this.apiKey,
            // Nur benötigte Felder zurückgeben (schneller/günstiger)
            'X-Goog-FieldMask':
              'originIndex,destinationIndex,duration,distanceMeters,status',
          },
          // computeRouteMatrix streamt zeilenweise JSON → als Text entgegennehmen und selbst parsen
          responseType: 'text',
        },
      );

      this.logger.log('[calculateRoutes] data', data);
      const dataObject = JSON.parse(data);

      const results: RouteResponse[] = [];
      for (let i = 0; i < dataObject.length; i++) {
        console.log('[calculateRoutes] data[i]', dataObject[i]);
        const destinationIndex = dataObject[i].destinationIndex;
        const originalEventIndex = destIndexMap[destinationIndex];
        const minutes = Math.ceil(
          this.parseISODurationToSeconds(dataObject[i].duration) / 60,
        );
        const km = dataObject[i].distanceMeters / 1000;
        results.push({
          estimatedMinutes: minutes,
          distanceKm: km,
          transportMode,
          eventId: events[originalEventIndex].id,
        });
      }
      return results;
    } catch (e: any) {
      this.logger.error(
        `Route Matrix API error: ${e?.response?.data?.error?.message ?? e.message}`,
      );
      return null;
    }
  }

  private parseISODurationToSeconds(d: string): number {
    // einfache Fälle abdecken (z.B. "123s" oder "PT5M30S")
    if (/^\d+s$/.test(d)) return parseInt(d);
    const m =
      /P(?:\d+Y)?(?:\d+M)?(?:\d+D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?/.exec(
        d,
      );
    if (!m) return 0;
    const [_, h, min, s] = m;
    return Number(h || 0) * 3600 + Number(min || 0) * 60 + Number(s || 0);
  }

  private mapTransportMode(transportMode: string): string {
    const modeMap: Record<string, string> = {
      walking: 'WALK',
      driving: 'DRIVE',
      public_transport: 'TRANSIT',
      cycling: 'BICYCLE',
    };

    return modeMap[transportMode] || 'WALK';
  }

  // Fallback method for when Google Maps API is unavailable
  calculateFallbackRoute(
    originLat: number,
    originLng: number,
    destinationLat: number,
    destinationLng: number,
    transportMode: string = 'walking',
  ): RouteResponse {
    // Calculate straight-line distance using Haversine formula
    const distanceKm = this.calculateHaversineDistance(
      originLat,
      originLng,
      destinationLat,
      destinationLng,
    );

    // Estimate time based on transport mode and distance
    const estimatedMinutes = this.estimateTravelTime(distanceKm, transportMode);

    this.logger.log(
      `Fallback route calculated: ${estimatedMinutes} minutes, ${distanceKm.toFixed(2)} km via ${transportMode}`,
    );

    return {
      estimatedMinutes,
      distanceKm: Math.round(distanceKm * 100) / 100,
      transportMode,
    };
  }

  private calculateHaversineDistance(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
  ): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(lat2 - lat1);
    const dLng = this.toRadians(lng2 - lng1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) *
        Math.cos(this.toRadians(lat2)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  private estimateTravelTime(
    distanceKm: number,
    transportMode: string,
  ): number {
    // Average speeds in km/h for different transport modes
    const speeds: Record<string, number> = {
      walking: 5, // 5 km/h
      cycling: 15, // 15 km/h
      driving: 30, // 30 km/h (city traffic)
      public_transport: 20, // 20 km/h (including waiting time)
    };

    const speed = speeds[transportMode] || speeds.walking;
    const timeHours = distanceKm / speed;
    return Math.ceil(timeHours * 60); // Convert to minutes
  }
}
