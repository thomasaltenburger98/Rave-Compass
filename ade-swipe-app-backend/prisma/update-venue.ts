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
    let errors = 0;

    // Process each event
    for (const [eventId, eventData] of Object.entries(eventsData)) {
      try {
        // Find event by title (name in DB)
        const event = await prisma.event.findFirst({
          where: {
            name: eventData.title,
          },
        });

        if (event) {
          // Update venue field
          await prisma.event.update({
            where: { id: event.id },
            data: { venue: eventData.location },
          });
          updated++;
          console.log(`✓ Updated: "${eventData.title}" -> venue: "${eventData.location}"`);
        } else {
          notFound++;
          console.log(`✗ Not found in DB: "${eventData.title}"`);
        }
      } catch (error) {
        errors++;
        console.error(`✗ Error processing "${eventData.title}":`, error);
      }
    }

    console.log('\n--- Summary ---');
    console.log(`Total events in JSON: ${Object.keys(eventsData).length}`);
    console.log(`Updated: ${updated}`);
    console.log(`Not found: ${notFound}`);
    console.log(`Errors: ${errors}`);
  } catch (error) {
    console.error('Fatal error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateVenues();
