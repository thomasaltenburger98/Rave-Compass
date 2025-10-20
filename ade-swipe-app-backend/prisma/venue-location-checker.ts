import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

interface VenueAddressData {
  event: string;
  venue: string;
  address: string | null;
}

interface Coordinates {
  latitude: number;
  longitude: number;
}

interface VenueGroup {
  venueName: string;
  address: string;
  eventTitles: string[];
  eventsInDb: Array<{
    id: string;
    name: string;
    latitude: number | null;
    longitude: number | null;
  }>;
}

interface LocationIssue {
  venueName: string;
  address: string;
  oldCoordinates: Coordinates | null;
  newCoordinates: Coordinates;
  distanceMeters: number;
  affectedEvents: string[];
}

const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;
const DISTANCE_THRESHOLD_METERS = 20;
const BATCH_DELAY_MS = 100;

/**
 * Calculate distance between two coordinates using Haversine formula.
 * Returns distance in meters.
 */
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Earth radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

async function geocodeAddress(address: string): Promise<Coordinates | null> {
  if (!GOOGLE_MAPS_API_KEY) {
    throw new Error('GOOGLE_MAPS_API_KEY environment variable is not set');
  }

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
      if (data.status === 'REQUEST_DENIED') {
        console.error(`ERROR: REQUEST_DENIED for "${address}"`);
        console.error(`   Error: ${data.error_message || 'No error message'}`);
      } else {
        console.warn(`WARNING: Geocoding failed for "${address}": ${data.status}`);
      }
      return null;
    }
  } catch (error) {
    console.error(`ERROR: Network error for "${address}":`, error);
    return null;
  }
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function loadVenueAddresses(): VenueAddressData[] {
  const jsonPath = path.join(
    __dirname,
    'seed-data/event_venues_addresses.json'
  );

  try {
    const rawData = fs.readFileSync(jsonPath, 'utf-8');
    return JSON.parse(rawData);
  } catch (error) {
    console.error('ERROR: loading event_venues_addresses.json:', error);
    throw error;
  }
}

/**
 * Group events by venue name and aggregate addresses.
 */
async function groupVenuesByName(
  venueAddresses: VenueAddressData[]
): Promise<Map<string, VenueGroup>> {
  const venueMap = new Map<string, VenueGroup>();

  // Group by venue name
  for (const item of venueAddresses) {
    if (!item.address) continue; // Skip items without address

    if (!venueMap.has(item.venue)) {
      venueMap.set(item.venue, {
        venueName: item.venue,
        address: item.address,
        eventTitles: [],
        eventsInDb: [],
      });
    }

    const group = venueMap.get(item.venue)!;
    group.eventTitles.push(item.event);
  }

  // Fetch DB events for each venue
  for (const [venueName, group] of venueMap.entries()) {
    const events = await prisma.event.findMany({
      where: { venue: venueName },
      select: {
        id: true,
        name: true,
        latitude: true,
        longitude: true,
      },
    });

    group.eventsInDb = events;
  }

  return venueMap;
}

async function checkVenueLocations() {
  try {
    console.log('Loading venue address data...\n');
    const venueAddresses = loadVenueAddresses();
    console.log(`Found ${venueAddresses.length} venue records in JSON`);

    console.log('\nGrouping venues by name...\n');
    const venueGroups = await groupVenuesByName(venueAddresses);
    console.log(`Found ${venueGroups.size} unique venues`);

    const issues: LocationIssue[] = [];
    let processed = 0;
    let needsUpdate = 0;
    let alreadyCorrect = 0;
    let noCoordinates = 0;

    console.log('\nStarting geocoding and validation...\n');

    for (const [venueName, group] of venueGroups.entries()) {
      processed++;

      if (group.eventsInDb.length === 0) {
        console.log(
          `[${processed}/${venueGroups.size}] WARNING: "${venueName}" - No events in DB`
        );
        continue;
      }
      if (group.venueName.includes('TBA') || group.venueName.includes('Secret Venue') || group.address.includes('Soon, To Be Announced')) {
        console.log(
          `[${processed}/${venueGroups.size}] INFO: "${venueName}" - Skipping TBA venue`
        );
        continue;
      }

      // Geocode the venue address
      console.log(
        `[${processed}/${venueGroups.size}] Geocoding "${venueName}" (${group.address})...`
      );
      const newCoords = await geocodeAddress(group.venueName + ', ' + group.address);

      if (!newCoords) {
        console.log(`  ERROR: Geocoding failed`);
        await sleep(BATCH_DELAY_MS);
        continue;
      }

      console.log(
        `  OK: New coords: (${newCoords.latitude.toFixed(6)}, ${newCoords.longitude.toFixed(6)})`
      );

      // Get existing coordinates from first event (should all be same for this venue)
      const firstEvent = group.eventsInDb[0];
      const oldCoords =
        firstEvent.latitude !== null && firstEvent.longitude !== null
          ? { latitude: firstEvent.latitude, longitude: firstEvent.longitude }
          : null;

      if (!oldCoords) {
        console.log(
          `  INFO: No existing coordinates in DB (${group.eventsInDb.length} events will be updated)`
        );
        noCoordinates++;

        // Update all events with this venue name
        await prisma.event.updateMany({
          where: { venue: venueName },
          data: {
            latitude: newCoords.latitude,
            longitude: newCoords.longitude,
            venueAddress: group.address,
          },
        });

        console.log(`  SUCCESS: Updated ${group.eventsInDb.length} events with new coordinates and address`);
      } else {
        // Calculate distance
        const distance = calculateDistance(
          oldCoords.latitude,
          oldCoords.longitude,
          newCoords.latitude,
          newCoords.longitude
        );

        console.log(
          `  Old coords: (${oldCoords.latitude.toFixed(6)}, ${oldCoords.longitude.toFixed(6)})`
        );
        console.log(`  Distance: ${distance.toFixed(2)}m`);

        if (distance > DISTANCE_THRESHOLD_METERS) {
          console.log(
            `  WARNING: DISCREPANCY > ${DISTANCE_THRESHOLD_METERS}m detected! Updating ${group.eventsInDb.length} events...`
          );

          issues.push({
            venueName,
            address: group.address,
            oldCoordinates: oldCoords,
            newCoordinates: newCoords,
            distanceMeters: distance,
            affectedEvents: group.eventsInDb.map((e) => e.name),
          });

          // Update all events with this venue name
          await prisma.event.updateMany({
            where: { venue: venueName },
            data: {
              latitude: newCoords.latitude,
              longitude: newCoords.longitude,
              venueAddress: group.address,
            },
          });

          console.log(`  SUCCESS: Updated coordinates and address in DB`);
          needsUpdate++;
        } else {
          console.log(`  SUCCESS: Coordinates are correct (within ${DISTANCE_THRESHOLD_METERS}m)`);

          // Still update venue address even if coordinates are correct
          await prisma.event.updateMany({
            where: { venue: venueName },
            data: {
              venueAddress: group.address,
            },
          });
          console.log(`  INFO: Updated venue address for ${group.eventsInDb.length} events`);

          alreadyCorrect++;
        }
      }

      await sleep(BATCH_DELAY_MS);
    }

    // Save report
    if (issues.length > 0) {
      const reportPath = path.join(__dirname, 'venue-location-issues.json');
      fs.writeFileSync(reportPath, JSON.stringify(issues, null, 2));
      console.log(`\nSaved detailed report to venue-location-issues.json`);
    }

    // Summary
    console.log('\n' + '='.repeat(70));
    console.log('VALIDATION SUMMARY');
    console.log('='.repeat(70));
    console.log(`Total unique venues processed: ${processed}`);
    console.log(`Already correct (<= ${DISTANCE_THRESHOLD_METERS}m): ${alreadyCorrect}`);
    console.log(`Updated (> ${DISTANCE_THRESHOLD_METERS}m discrepancy): ${needsUpdate}`);
    console.log(`No previous coordinates (newly added): ${noCoordinates}`);
    console.log(`Issues found: ${issues.length}`);
    console.log('='.repeat(70));

    if (issues.length > 0) {
      console.log('\nVENUES WITH LOCATION DISCREPANCIES:');
      console.log('='.repeat(70));
      for (const issue of issues) {
        console.log(`\n${issue.venueName}`);
        console.log(`   Address: ${issue.address}`);
        console.log(`   Distance: ${issue.distanceMeters.toFixed(2)}m`);
        console.log(`   Affected events: ${issue.affectedEvents.length}`);
        console.log(
          `   Old: (${issue.oldCoordinates?.latitude.toFixed(6)}, ${issue.oldCoordinates?.longitude.toFixed(6)})`
        );
        console.log(
          `   New: (${issue.newCoordinates.latitude.toFixed(6)}, ${issue.newCoordinates.longitude.toFixed(6)})`
        );
      }
    }
  } catch (error) {
    console.error('FATAL ERROR:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkVenueLocations();
