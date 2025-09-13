import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting enhanced seed with SubGenres and Facets...');

  // Clear existing data
  await prisma.feedback.deleteMany();
  await prisma.userGenreProfile.deleteMany();
  await prisma.lineup.deleteMany();
  await prisma.artistFacet.deleteMany();
  await prisma.artistSubgenre.deleteMany();
  await prisma.eventRating.deleteMany();
  await prisma.eventComment.deleteMany();
  await prisma.event.deleteMany();
  await prisma.artist.deleteMany();
  await prisma.facet.deleteMany();
  await prisma.subGenre.deleteMany();
  await prisma.genre.deleteMany();
  await prisma.userFestivalSelection.deleteMany();
  await prisma.festival.deleteMany();
  await prisma.user.deleteMany();
  await prisma.eTA.deleteMany();

  // Create Genres, SubGenres, and Facets
  const { genres, subgenres, facets } = await createTaxonomy();
  console.log(`✅ Created ${Object.keys(genres).length} genres, ${Object.keys(subgenres).length} subgenres, ${Object.keys(facets).length} facets`);

  // Create Demo Users
  const users = await createUsers();
  console.log(`✅ Created ${users.length} users`);

  // Create Festivals
  const festivals = await createFestivals();
  console.log(`✅ Created ${festivals.length} festivals`);

  // Create Demo Artists with detailed tagging
  const artists = await createArtistsWithDetails(genres, subgenres, facets);
  console.log(`✅ Created ${artists.length} artists`);

  // Create Demo Events and associate with ADE festival
  const events = await createEvents(artists, festivals);
  console.log(`✅ Created ${events.length} events`);

  // Create Demo Comments
  const comments = await createComments(events, users);
  console.log(`✅ Created ${comments.length} comments`);

  // Create Demo ETA
  const etas = await createETA(events, users);
  console.log(`✅ Created ${etas.length} ETA`);

  console.log('🎉 Enhanced seed completed successfully!');
}

async function createTaxonomy() {
  // Main Genres
  const genreData = [
    { id: 'techno', label: 'Techno' },
    { id: 'house', label: 'House' },
    { id: 'trance', label: 'Trance' },
    { id: 'hard', label: 'Hard Dance' },
    { id: 'dnb', label: 'Drum & Bass' },
  ];

  const genres: Record<string, any> = {};
  for (const genre of genreData) {
    genres[genre.id] = await prisma.genre.create({ data: genre });
  }

  // SubGenres
  const subgenreData = [
    // Techno
    { id: 'techno.peak', genreId: 'techno', label: 'Peak Time Techno' },
    { id: 'techno.melodic', genreId: 'techno', label: 'Melodic Techno' },
    { id: 'techno.hypnotic', genreId: 'techno', label: 'Hypnotic Techno' },
    { id: 'techno.hard', genreId: 'techno', label: 'Hard Techno' },
    
    // House
    { id: 'house.tech', genreId: 'house', label: 'Tech House' },
    { id: 'house.progressive', genreId: 'house', label: 'Progressive House' },
    { id: 'house.deep', genreId: 'house', label: 'Deep House' },
    { id: 'house.afro', genreId: 'house', label: 'Afro House' },
    
    // Trance
    { id: 'trance.uplifting', genreId: 'trance', label: 'Uplifting Trance' },
    { id: 'trance.psy', genreId: 'trance', label: 'Psychedelic Trance' },
    { id: 'trance.progressive', genreId: 'trance', label: 'Progressive Trance' },
    
    // Hard Dance
    { id: 'hard.euphoric', genreId: 'hard', label: 'Euphoric Hardstyle' },
    { id: 'hard.raw', genreId: 'hard', label: 'Raw Hardstyle' },
    { id: 'hard.hardcore', genreId: 'hard', label: 'Hardcore' },
    
    // Drum & Bass
    { id: 'dnb.liquid', genreId: 'dnb', label: 'Liquid Drum & Bass' },
    { id: 'dnb.neuro', genreId: 'dnb', label: 'Neurofunk' },
    { id: 'dnb.jumpup', genreId: 'dnb', label: 'Jump Up' },
    { id: 'dnb.dancefloor', genreId: 'dnb', label: 'Dancefloor Drum & Bass' },
  ];

  const subgenres: Record<string, any> = {};
  for (const subgenre of subgenreData) {
    subgenres[subgenre.id] = await prisma.subGenre.create({ data: subgenre });
  }

  // Facets (cross-genre characteristics)
  const facetData = [
    { id: 'melodic', label: 'Melodic' },
    { id: 'dark', label: 'Dark' },
    { id: 'energetic', label: 'Energetic' },
    { id: 'vocals', label: 'Vocals' },
    { id: 'anthemic', label: 'Anthemic' },
    { id: 'rolling', label: 'Rolling' },
    { id: 'minimal', label: 'Minimal' },
    { id: 'groovy', label: 'Groovy' },
    { id: 'no-vocals', label: 'No Vocals' },
    { id: 'atmospheric', label: 'Atmospheric' },
    { id: 'driving', label: 'Driving' },
    { id: 'uplifting', label: 'Uplifting' },
  ];

  const facets: Record<string, any> = {};
  for (const facet of facetData) {
    facets[facet.id] = await prisma.facet.create({ data: facet });
  }

  return { genres, subgenres, facets };
}

async function createUsers() {
  const userData = [
    { email: 'demo@example.com', password: 'demo123', latitude: 52.3702, longitude: 4.8952 },
    { email: 'techno.lover@example.com', password: 'techno123', latitude: 52.3602, longitude: 4.8852 },
    { email: 'trance.fan@example.com', password: 'trance123', latitude: 52.3602, longitude: 4.8852 },
    { email: 'dnb.head@example.com', password: 'dnb123', latitude: 52.3652, longitude: 4.8902 },
  ];

  const users: any[] = [];
  for (const user of userData) {
    const hashedPassword = await bcrypt.hash(user.password, 10);
    const created = await prisma.user.create({
      data: {
        email: user.email,
        passwordHash: hashedPassword,
        latitude: user.latitude,
        longitude: user.longitude,
      },
    });
    users.push(created);
  }
  
  return users;
}

async function createFestivals() {
  const festivalData = [
    {
      name: 'Amsterdam Dance Event (ADE)',
      description: 'The world\'s largest club festival and business conference for electronic music',
      city: 'Amsterdam',
      country: 'Netherlands',
      startDate: new Date('2025-10-22T14:00:00Z'),
      endDate: new Date('2025-10-27T06:00:00Z'),
      image: 'https://ade.nl/content/uploads/2024/08/ADE-2024-logo.png',
      website: 'https://www.a-d-e.nl',
      ticketUrl: 'https://www.a-d-e.nl/tickets',
    },
    {
      name: 'Tomorrowland',
      description: 'Belgium\'s legendary EDM festival',
      city: 'Boom',
      country: 'Belgium',
      startDate: new Date('2026-07-17T14:00:00Z'),
      endDate: new Date('2026-07-19T23:59:00Z'),
      image: 'https://example.com/tomorrowland.jpg',
      website: 'https://www.tomorrowland.com',
      ticketUrl: 'https://www.tomorrowland.com/tickets',
    },
    {
      name: 'Sonar',
      description: 'Barcelona\'s premier electronic music and digital arts festival',
      city: 'Barcelona',
      country: 'Spain',
      startDate: new Date('2026-06-18T14:00:00Z'),
      endDate: new Date('2026-06-20T23:59:00Z'),
      image: 'https://example.com/sonar.jpg',
      website: 'https://sonar.es',
      ticketUrl: 'https://sonar.es/tickets',
    },
    {
      name: 'Ultra Music Festival',
      description: 'Miami\'s iconic EDM festival',
      city: 'Miami',
      country: 'United States',
      startDate: new Date('2026-03-27T14:00:00Z'),
      endDate: new Date('2026-03-29T23:59:00Z'),
      image: 'https://example.com/ultra.jpg',
      website: 'https://ultramusicfestival.com',
      ticketUrl: 'https://ultramusicfestival.com/tickets',
    },
    {
      name: 'Electric Daisy Carnival (EDC)',
      description: 'Las Vegas\' largest electronic music festival',
      city: 'Las Vegas',
      country: 'United States',
      startDate: new Date('2026-05-15T14:00:00Z'),
      endDate: new Date('2026-05-17T23:59:00Z'),
      image: 'https://example.com/edc.jpg',
      website: 'https://lasvegas.electricdaisycarnival.com',
      ticketUrl: 'https://lasvegas.electricdaisycarnival.com/tickets',
    },
  ];

  const festivals: any[] = [];
  for (const festivalInfo of festivalData) {
    const festival = await prisma.festival.create({
      data: festivalInfo,
    });
    festivals.push(festival);
  }
  
  return festivals;
}

async function createArtistsWithDetails(genres: any, subgenres: any, facets: any) {
  const artistData = [
    // Techno Artists
    {
      name: 'Charlotte de Witte',
      genreId: 'techno',
      image: 'https://example.com/charlotte.jpg',
      subgenres: [
        { subgenreId: 'techno.peak', weight: 1.0 },
        { subgenreId: 'techno.hard', weight: 0.5 },
      ],
      facets: [
        { facetId: 'dark', weight: 1.0 },
        { facetId: 'driving', weight: 0.5 },
        { facetId: 'no-vocals', weight: 0.25 },
      ],
    },
    {
      name: 'Amelie Lens',
      genreId: 'techno',
      subgenres: [
        { subgenreId: 'techno.peak', weight: 1.0 },
        { subgenreId: 'techno.hard', weight: 0.5 },
      ],
      facets: [
        { facetId: 'energetic', weight: 1.0 },
        { facetId: 'driving', weight: 0.5 },
        { facetId: 'no-vocals', weight: 0.25 },
      ],
    },
    {
      name: 'Tale of Us',
      genreId: 'techno',
      subgenres: [
        { subgenreId: 'techno.melodic', weight: 1.0 },
        { subgenreId: 'house.progressive', weight: 0.5 },
      ],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'atmospheric', weight: 0.5 },
        { facetId: 'no-vocals', weight: 0.25 },
      ],
    },
    {
      name: 'Stephan Bodzin',
      genreId: 'techno',
      subgenres: [
        { subgenreId: 'techno.melodic', weight: 1.0 },
        { subgenreId: 'techno.hypnotic', weight: 0.5 },
      ],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'atmospheric', weight: 0.5 },
        { facetId: 'minimal', weight: 0.25 },
      ],
    },
    
    // House Artists
    {
      name: 'Fisher',
      genreId: 'house',
      subgenres: [
        { subgenreId: 'house.tech', weight: 1.0 },
      ],
      facets: [
        { facetId: 'groovy', weight: 1.0 },
        { facetId: 'energetic', weight: 0.5 },
        { facetId: 'vocals', weight: 0.25 },
      ],
    },
    {
      name: 'Chris Lake',
      genreId: 'house',
      subgenres: [
        { subgenreId: 'house.tech', weight: 1.0 },
        { subgenreId: 'house.progressive', weight: 0.25 },
      ],
      facets: [
        { facetId: 'groovy', weight: 1.0 },
        { facetId: 'vocals', weight: 0.5 },
        { facetId: 'anthemic', weight: 0.25 },
      ],
    },
    {
      name: 'Eric Prydz',
      genreId: 'house',
      subgenres: [
        { subgenreId: 'house.progressive', weight: 1.0 },
        { subgenreId: 'techno.melodic', weight: 0.5 },
      ],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'atmospheric', weight: 0.5 },
        { facetId: 'no-vocals', weight: 0.25 },
      ],
    },
    {
      name: 'Solomun',
      genreId: 'house',
      subgenres: [
        { subgenreId: 'house.deep', weight: 1.0 },
        { subgenreId: 'techno.melodic', weight: 0.5 },
      ],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'groovy', weight: 0.5 },
        { facetId: 'vocals', weight: 0.25 },
      ],
    },
    
    // Drum & Bass Artists (Key for testing fine-grained recommendations)
    {
      name: 'Sub Focus',
      genreId: 'dnb',
      subgenres: [
        { subgenreId: 'dnb.neuro', weight: 1.0 },
        { subgenreId: 'dnb.dancefloor', weight: 0.5 },
      ],
      facets: [
        { facetId: 'dark', weight: 1.0 },
        { facetId: 'energetic', weight: 0.5 },
        { facetId: 'no-vocals', weight: 0.25 },
      ],
    },
    {
      name: 'Netsky',
      genreId: 'dnb',
      subgenres: [
        { subgenreId: 'dnb.liquid', weight: 1.0 },
      ],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'vocals', weight: 0.5 },
        { facetId: 'anthemic', weight: 0.25 },
      ],
    },
    {
      name: 'Noisia',
      genreId: 'dnb',
      subgenres: [
        { subgenreId: 'dnb.neuro', weight: 1.0 },
      ],
      facets: [
        { facetId: 'dark', weight: 1.0 },
        { facetId: 'minimal', weight: 0.5 },
        { facetId: 'no-vocals', weight: 0.25 },
      ],
    },
    {
      name: 'LTJ Bukem',
      genreId: 'dnb',
      subgenres: [
        { subgenreId: 'dnb.liquid', weight: 1.0 },
      ],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'atmospheric', weight: 0.5 },
        { facetId: 'no-vocals', weight: 0.25 },
      ],
    },
    
    // Trance Artists
    {
      name: 'Armin van Buuren',
      genreId: 'trance',
      subgenres: [
        { subgenreId: 'trance.uplifting', weight: 1.0 },
        { subgenreId: 'trance.progressive', weight: 0.5 },
      ],
      facets: [
        { facetId: 'uplifting', weight: 1.0 },
        { facetId: 'anthemic', weight: 0.5 },
        { facetId: 'vocals', weight: 0.25 },
      ],
    },
    {
      name: 'Above & Beyond',
      genreId: 'trance',
      subgenres: [
        { subgenreId: 'trance.progressive', weight: 1.0 },
        { subgenreId: 'trance.uplifting', weight: 0.5 },
      ],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'uplifting', weight: 0.5 },
        { facetId: 'vocals', weight: 0.25 },
      ],
    },
    {
      name: 'Vini Vici',
      genreId: 'trance',
      subgenres: [
        { subgenreId: 'trance.psy', weight: 1.0 },
      ],
      facets: [
        { facetId: 'energetic', weight: 1.0 },
        { facetId: 'driving', weight: 0.5 },
        { facetId: 'no-vocals', weight: 0.25 },
      ],
    },
    
    // Hard Dance Artists
    {
      name: 'Headhunterz',
      genreId: 'hard',
      subgenres: [
        { subgenreId: 'hard.euphoric', weight: 1.0 },
      ],
      facets: [
        { facetId: 'uplifting', weight: 1.0 },
        { facetId: 'anthemic', weight: 0.5 },
        { facetId: 'vocals', weight: 0.25 },
      ],
    },
    {
      name: 'Radical Redemption',
      genreId: 'hard',
      subgenres: [
        { subgenreId: 'hard.raw', weight: 1.0 },
        { subgenreId: 'hard.hardcore', weight: 0.5 },
      ],
      facets: [
        { facetId: 'dark', weight: 1.0 },
        { facetId: 'energetic', weight: 0.5 },
        { facetId: 'no-vocals', weight: 0.25 },
      ],
    },
  ];

  const artists: any[] = [];
  for (const artistInfo of artistData) {
    const { subgenres, facets, ...artistDataWithoutTags } = artistInfo;
    
    const artist = await prisma.artist.create({
      data: {
        ...artistDataWithoutTags,
        subgenres: {
          create: subgenres,
        },
        facets: {
          create: facets,
        },
      },
      include: {
        subgenres: {
          include: {
            subgenre: true,
          },
        },
        facets: {
          include: {
            facet: true,
          },
        },
      },
    });
    artists.push(artist);
  }
  
  return artists;
}

async function createEvents(artists: any[], festivals: any[]) {
  const adeFestival = festivals.find(f => f.name.includes('ADE'));
  const adeStartDate = new Date('2025-10-22T14:00:00Z');
  
  const eventData = [
    {
      name: 'Awakenings ADE 2025 - Techno Night',
      city: 'Amsterdam',
      venue: 'Gashouder',
      startAt: new Date('2025-10-23T22:00:00Z'),
      endAt: new Date('2025-10-24T07:00:00Z'),
      ticketUrl: 'https://awakenings.com/ade',
      lineup: ['Charlotte de Witte', 'Amelie Lens', 'Tale of Us'],
      likes: 10,
      latitude: 52.3861,
      longitude: 4.8776,
    },
    {
      name: 'Liquid DnB Sessions',
      city: 'Amsterdam',
      venue: 'Melkweg',
      startAt: new Date('2025-10-24T20:00:00Z'),
      endAt: new Date('2025-10-25T03:00:00Z'),
      ticketUrl: 'https://liquid-sessions.com',
      lineup: ['Netsky', 'LTJ Bukem'],
      likes: 20,
      latitude: 52.3635,
      longitude: 4.8811,
    },
    {
      name: 'Neuro DnB Underground',
      city: 'Amsterdam',
      venue: 'Shelter',
      startAt: new Date('2025-10-25T23:00:00Z'),
      endAt: new Date('2025-10-26T06:00:00Z'),
      ticketUrl: 'https://neuro-underground.com',
      lineup: ['Sub Focus', 'Noisia'],
      likes: 30,
      latitude: 52.3840,
      longitude: 4.9003,
    },
    {
      name: 'Progressive House Journey',
      city: 'Amsterdam',
      venue: 'Paradiso',
      startAt: new Date('2025-10-24T21:00:00Z'),
      endAt: new Date('2025-10-25T05:00:00Z'),
      ticketUrl: 'https://progressive-journey.com',
      lineup: ['Eric Prydz', 'Solomun'],
      likes: 45,
      latitude: 52.3638,
      longitude: 4.8835,
    },
    {
      name: 'Trance Classics',
      city: 'Amsterdam',
      venue: 'AFAS Live',
      startAt: new Date('2025-10-26T20:00:00Z'),
      endAt: new Date('2025-10-27T04:00:00Z'),
      ticketUrl: 'https://trance-classics.com',
      lineup: ['Armin van Buuren', 'Above & Beyond'],
      likes: 55,
      latitude: 52.3122,
      longitude: 4.9371,
    },
    {
      name: 'Hard Dance Madness',
      city: 'Amsterdam',
      venue: 'Ziggo Dome',
      startAt: new Date('2025-10-27T19:00:00Z'),
      endAt: new Date('2025-10-28T03:00:00Z'),
      ticketUrl: 'https://hard-dance.com',
      lineup: ['Headhunterz', 'Radical Redemption'],
      likes: 60,
      latitude: 52.3134,
      longitude: 4.9370,
    },
  ];

  const events: any[] = [];
  for (const eventInfo of eventData) {
    const { lineup, ...eventDataWithoutLineup } = eventInfo;
    
    // Find artist IDs for lineup
    const lineupData: any[] = [];
    for (const artistName of lineup) {
      const artist = artists.find(a => a.name === artistName);
      if (artist) {
        lineupData.push({
          artistId: artist.id,
          slotTime: eventDataWithoutLineup.startAt,
        });
      }
    }
    
    const event = await prisma.event.create({
      data: {
        ...eventDataWithoutLineup,
        festivalId: adeFestival?.id,
        lineup: {
          create: lineupData,
        },
      },
      include: {
        lineup: {
          include: {
            artist: {
              include: {
                subgenres: {
                  include: {
                    subgenre: true,
                  },
                },
                facets: {
                  include: {
                    facet: true,
                  },
                },
              },
            },
          },
        },
      },
    });
    events.push(event);
  }
  
  return events;
}

async function createComments(events: any[], users: any[]) {
  const commentData = [
    { eventId: events[0].id, userId: users[0].id, comment: 'Great event!' },
    { eventId: events[0].id, userId: users[1].id, comment: 'I loved it!' },
    { eventId: events[1].id, userId: users[2].id, comment: 'Great event!' },
    { eventId: events[1].id, userId: users[3].id, comment: 'I loved it!' },
    { eventId: events[2].id, userId: users[0].id, comment: 'Great event!' },
    { eventId: events[2].id, userId: users[1].id, comment: 'I loved it!' },
    { eventId: events[3].id, userId: users[2].id, comment: 'Great event!' },
    { eventId: events[3].id, userId: users[3].id, comment: 'I loved it!' },
    { eventId: events[4].id, userId: users[0].id, comment: 'Great event!' },
    { eventId: events[4].id, userId: users[1].id, comment: 'I loved it!' },
  ];
  const comments: any[] = [];
  for (const commentInfo of commentData) {
    const comment = await prisma.eventComment.create({
      data: commentInfo,
    });
    comments.push(comment);
  }
  return comments;
}

async function createETA(events: any[], users: any[]) {
  const etaData = [
    { userId: users[0].id, eventId: events[0].id, estimatedMinutes: 20, transportMode: 'public_transport', createdAt: new Date(), lastUpdated: new Date() },
    { userId: users[1].id, eventId: events[1].id, estimatedMinutes: 30, transportMode: 'public_transport', createdAt: new Date(), lastUpdated: new Date() },
    { userId: users[2].id, eventId: events[2].id, estimatedMinutes: 40, transportMode: 'public_transport', createdAt: new Date(), lastUpdated: new Date() },
  ];
  const etas: any[] = [];
  for (const etaInfo of etaData) {
    const eta = await prisma.eTA.create({
      data: etaInfo,
    });
    etas.push(eta);
  }
  return etas;
}
  

main()
  .catch((e) => {
    console.error('❌ Enhanced seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
