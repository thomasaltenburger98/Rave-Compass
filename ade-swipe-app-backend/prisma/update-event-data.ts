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
  dateEnd?: string;
  timeEnd?: string;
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
      // Detailed error logging
      if (data.status === 'REQUEST_DENIED') {
        console.error(`❌ REQUEST_DENIED for "${address}"`);
        console.error(`   Error message: ${data.error_message || 'No error message provided'}`);
        console.error(`   API Key (first 10 chars): ${GOOGLE_MAPS_API_KEY?.substring(0, 10)}...`);
        console.error(`   Please check:`);
        console.error(`   1. API key is valid and active`);
        console.error(`   2. Geocoding API is enabled in Google Cloud Console`);
        console.error(`   3. API key has proper restrictions/permissions`);
      } else {
        console.warn(`⚠️  Geocoding failed for "${address}": ${data.status}`);
        if (data.error_message) {
          console.warn(`   Error message: ${data.error_message}`);
        }
      }
      return null;
    }
  } catch (error) {
    console.error(`❌ Network/Fetch error for "${address}":`, error);
    return null;
  }
}

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function parseEventDateTime(date: string, time: string): Date | null {
  try {
    // Parse date format "Wednesday, October 22"
    const dateMatch = date.match(/(\w+),\s+(\w+)\s+(\d+)/);
    if (!dateMatch) return null;

    const [, , monthStr, dayStr] = dateMatch;
    const year = 2025; // ADE 2025

    // Parse month
    const monthMap: { [key: string]: number } = {
      january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
      july: 6, august: 7, september: 8, october: 9, november: 10, december: 11
    };
    const month = monthMap[monthStr.toLowerCase()];
    if (month === undefined) return null;

    const day = parseInt(dayStr);

    // Parse time format "23:59" or "16:00"
    const timeMatch = time.match(/(\d+):(\d+)/);
    if (!timeMatch) return null;

    const [, hourStr, minuteStr] = timeMatch;
    const hour = parseInt(hourStr);
    const minute = parseInt(minuteStr);

    // Create date in UTC
    return new Date(Date.UTC(year, month, day, hour, minute));
  } catch (error) {
    console.error(`Error parsing date/time: ${date} ${time}`, error);
    return null;
  }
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

    // Step 1: Collect all unique locations
    const uniqueLocations = new Set<string>();
    for (const eventData of Object.values(eventsData)) {
      uniqueLocations.add(eventData.location);
    }

    console.log(`\nFound ${uniqueLocations.size} unique locations`);
    console.log('Starting geocoding...\n');

    // Step 2: Geocode all unique locations in batches
    const venueCache = new Map<string, Coordinates | null>();
    const locationArray = Array.from(uniqueLocations);
    let geocoded = 0;
    let geocodeFailed = 0;

    let processedCount = 0;
    await processBatch(locationArray, BATCH_SIZE, async (location) => {
      // Get city from any event with this location
      const eventWithLocation = Object.values(eventsData).find(e => e.location === location);
      const city = 'Amsterdam'; // Default to Amsterdam since all ADE events are there

      let coordinates = await geocodeAddress(location, city);
      if (location === 'Eivissa Event Ship') {
        const location2 = '55, Danzigerkade, Minervahaven, Westpoort';
        coordinates = await geocodeAddress(location2, city);
      }
      venueCache.set(location, coordinates);

      processedCount++;
      if (coordinates) {
        geocoded++;
        console.log(`[${processedCount}/${locationArray.length}] ✓ Geocoded: "${location}" -> (${coordinates.latitude.toFixed(6)}, ${coordinates.longitude.toFixed(6)})`);
      } else {
        geocodeFailed++;
        console.log(`[${processedCount}/${locationArray.length}] ✗ Geocoding failed: "${location}"`);
      }
    });

    console.log(`\n✅ Geocoding API requests complete!`);
    console.log(`--- Geocoding Summary ---`);
    console.log(`Total locations processed: ${processedCount}`);
    console.log(`Successful: ${geocoded}`);
    console.log(`Failed: ${geocodeFailed}`);
    console.log('\nStarting database updates...\n');

    // Step 3: Update events in database
    let updated = 0;
    let notFound = 0;
    let errors = 0;

    for (const [eventId, eventData] of Object.entries(eventsData)) {
      try {
        // Find event by title (name in DB)
        const event = await prisma.event.findFirst({
          where: {
            name: eventData.title,
          },
        });

        if (event) {
          // Get cached coordinates
          const coordinates = venueCache.get(eventData.location);

          // Parse start and end dates if available
          const startAt = parseEventDateTime(eventData.date, eventData.time);
          let endAt: Date | null = null;

          if (eventData.dateEnd && eventData.timeEnd) {
            endAt = new Date(`${eventData.dateEnd}T${eventData.timeEnd}:00.000Z`);
          } else if (startAt) {
            // Fallback: estimate 6 hours if no end date/time
            endAt = new Date(startAt.getTime() + 6 * 60 * 60 * 1000);
          }

          // Update venue, coordinates, and dates
          await prisma.event.update({
            where: { id: event.id },
            data: {
              venue: eventData.location,
              latitude: coordinates?.latitude,
              longitude: coordinates?.longitude,
              ...(startAt && { startAt }),
              ...(endAt && { endAt }),
            },
          });

          updated++;
          const coordsStr = coordinates
            ? `(${coordinates.latitude.toFixed(6)}, ${coordinates.longitude.toFixed(6)})`
            : '(no coords)';
          const datesStr = eventData.dateEnd && eventData.timeEnd
            ? `[${eventData.date} ${eventData.time} - ${eventData.dateEnd} ${eventData.timeEnd}]`
            : `[${eventData.date} ${eventData.time} - estimated]`;
          console.log(`✓ Updated: "${eventData.title}" -> venue: "${eventData.location}" ${coordsStr} ${datesStr}`);
        } else {
          notFound++;
          console.log(`✗ Not found in DB: "${eventData.title}"`);
        }
      } catch (error) {
        errors++;
        console.error(`✗ Error processing "${eventData.title}":`, error);
      }
    }

    console.log('\n--- Final Summary ---');
    console.log(`Total events in JSON: ${Object.keys(eventsData).length}`);
    console.log(`Unique venues: ${venueCache.size}`);
    console.log(`Geocoded successfully: ${geocoded}`);
    console.log(`Geocode failed: ${geocodeFailed}`);
    console.log(`Events updated in DB: ${updated}`);
    console.log(`Events not found in DB: ${notFound}`);
    console.log(`Errors: ${errors}`);
  } catch (error) {
    console.error('Fatal error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateVenues();
