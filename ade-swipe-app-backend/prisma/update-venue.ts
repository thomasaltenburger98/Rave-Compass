import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

interface EventData {
  url: string;
  title: string;
  date: string;
  time: string;
  location: string;
}

interface EventUrlsData {
  [key: string]: EventData;
}

interface Coordinates {
  latitude: number;
  longitude: number;
}

const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;
const BATCH_SIZE = 10;
const BATCH_DELAY_MS = 100;

async function geocodeAddress(venue: string, city: string): Promise<Coordinates | null> {
  if (!GOOGLE_MAPS_API_KEY) {
    throw new Error('GOOGLE_MAPS_API_KEY environment variable is not set');
  }

  const address = `${venue}, ${city}, Netherlands`;
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${GOOGLE_MAPS_API_KEY}`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'OK' && data.results.length > 0) {
      const location = data.results[0].geometry.location;
      return {
        latitude: location.lat,
        longitude: location.lng,
      };
    } else {
      console.warn(`Geocoding failed for "${address}": ${data.status}`);
      return null;
    }
  } catch (error) {
    console.error(`Geocoding error for "${address}":`, error);
    return null;
  }
}

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function processBatch<T>(items: T[], batchSize: number, processor: (item: T) => Promise<void>): Promise<void> {
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    await Promise.all(batch.map(processor));

    if (i + batchSize < items.length) {
      await sleep(BATCH_DELAY_MS);
    }
  }
}

async function updateVenues() {
  try {
    // Load JSON file
    const jsonPath = path.join(
      __dirname,
      'seed-data/event_urls.json'
    );

    console.log('Reading JSON file...');
    const rawData = fs.readFileSync(jsonPath, 'utf-8');
    const eventsData: EventUrlsData = JSON.parse(rawData);

    console.log(`Found ${Object.keys(eventsData).length} events in JSON file`);

    let updated = 0;
    let notFound = 0;
    let geocoded = 0;
    let geocodeFailed = 0;
    let errors = 0;

    // Create cache for venue coordinates to avoid duplicate API calls
    const venueCache = new Map<string, Coordinates | null>();

    const entries = Object.entries(eventsData);

    // Process in batches
    await processBatch(entries, BATCH_SIZE, async ([eventId, eventData]) => {
      try {
        // Find event by title (name in DB)
        const event = await prisma.event.findFirst({
          where: {
            name: eventData.title,
          },
        });

        if (event) {
          // Get or fetch coordinates
          let coordinates: Coordinates | null = null;

          if (venueCache.has(eventData.location)) {
            coordinates = venueCache.get(eventData.location)!;
          } else {
            coordinates = await geocodeAddress(eventData.location, event.city);
            venueCache.set(eventData.location, coordinates);

            if (coordinates) {
              geocoded++;
            } else {
              geocodeFailed++;
            }
          }

          // Update venue and coordinates
          await prisma.event.update({
            where: { id: event.id },
            data: {
              venue: eventData.location,
              latitude: coordinates?.latitude,
              longitude: coordinates?.longitude,
            },
          });

          updated++;
          const coordsStr = coordinates
            ? `(${coordinates.latitude.toFixed(6)}, ${coordinates.longitude.toFixed(6)})`
            : '(no coords)';
          console.log(`✓ Updated: "${eventData.title}" -> venue: "${eventData.location}" ${coordsStr}`);
        } else {
          notFound++;
          console.log(`✗ Not found in DB: "${eventData.title}"`);
        }
      } catch (error) {
        errors++;
        console.error(`✗ Error processing "${eventData.title}":`, error);
      }
    });

    console.log('\n--- Summary ---');
    console.log(`Total events in JSON: ${entries.length}`);
    console.log(`Updated: ${updated}`);
    console.log(`Geocoded: ${geocoded}`);
    console.log(`Geocode failed: ${geocodeFailed}`);
    console.log(`Not found: ${notFound}`);
    console.log(`Errors: ${errors}`);
    console.log(`Unique venues: ${venueCache.size}`);
  } catch (error) {
    console.error('Fatal error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateVenues();
