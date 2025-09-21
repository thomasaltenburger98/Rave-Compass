import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting enhanced seed with SubGenres and Facets...');

  // Clear existing data in correct order (respecting foreign key constraints)
  await prisma.recommendationEvidence.deleteMany();
  await prisma.recommendation.deleteMany();
  await prisma.userArtistFeedback.deleteMany();
  await prisma.eventFacet.deleteMany();
  await prisma.eventGenre.deleteMany();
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
  //const users = await createUsers();
  //console.log(`✅ Created ${users.length} users`);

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
  //const comments = await createComments(events, users);
  //console.log(`✅ Created ${comments.length} comments`);

  // Create Demo ETA
  //const etas = await createETA(events, users);
  //console.log(`✅ Created ${etas.length} ETA`);

  // Create EventGenres and EventFacets based on lineups
  await createEventTags(events, genres, facets);
  console.log('✅ Created event genres and facets');

  // Create sample UserArtistFeedback
  //const userArtistFeedback = await createUserArtistFeedback(users, artists);
  //console.log(`✅ Created ${userArtistFeedback.length} user artist feedback`);

  // Create tracks from frontend seed data
  const tracks = await createTracks(artists);
  console.log(`✅ Prepared ${tracks.length} track entries`);

  // Generate recommended feed items
  //const feedItems = await generateRecommendedFeed(events, artists, users);
  //console.log(`✅ Generated ${feedItems.length} feed recommendation items`);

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
    { id: 'progressive-house', label: 'Progressive House' },
    { id: 'deep-house', label: 'Deep House' },
    { id: 'tech-house', label: 'Tech House' },
    { id: 'minimal-techno', label: 'Minimal Techno' },
    { id: 'acid-techno', label: 'Acid Techno' },
    { id: 'electro', label: 'Electro' },
    { id: 'ambient', label: 'Ambient' },
    { id: 'breakbeat', label: 'Breakbeat' },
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
    
    // Progressive House
    { id: 'progressive-house.uplifting', genreId: 'progressive-house', label: 'Uplifting Progressive' },
    { id: 'progressive-house.deep', genreId: 'progressive-house', label: 'Deep Progressive' },
    { id: 'progressive-house.melodic', genreId: 'progressive-house', label: 'Melodic Progressive' },
    
    // Deep House
    { id: 'deep-house.afro', genreId: 'deep-house', label: 'Afro Deep House' },
    { id: 'deep-house.soulful', genreId: 'deep-house', label: 'Soulful Deep House' },
    
    // Tech House
    { id: 'tech-house.raw', genreId: 'tech-house', label: 'Raw Tech House' },
    { id: 'tech-house.minimal', genreId: 'tech-house', label: 'Minimal Tech House' },
    
    // Minimal Techno
    { id: 'minimal-techno.hypnotic', genreId: 'minimal-techno', label: 'Hypnotic Minimal' },
    { id: 'minimal-techno.dub', genreId: 'minimal-techno', label: 'Dub Minimal' },
    
    // Acid Techno
    { id: 'acid-techno.classic', genreId: 'acid-techno', label: 'Classic Acid' },
    { id: 'acid-techno.modern', genreId: 'acid-techno', label: 'Modern Acid' },
    
    // Electro
    { id: 'electro.classic', genreId: 'electro', label: 'Classic Electro' },
    { id: 'electro.futuristic', genreId: 'electro', label: 'Futuristic Electro' },
    
    // Ambient
    { id: 'ambient.drone', genreId: 'ambient', label: 'Drone Ambient' },
    { id: 'ambient.organic', genreId: 'ambient', label: 'Organic Ambient' },
    
    // Breakbeat
    { id: 'breakbeat.jungle', genreId: 'breakbeat', label: 'Jungle' },
    { id: 'breakbeat.big-beat', genreId: 'breakbeat', label: 'Big Beat' },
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
    { id: 'emotional', label: 'Emotional' },
    { id: 'hypnotic', label: 'Hypnotic' },
    { id: 'progressive', label: 'Progressive' },
    { id: 'experimental', label: 'Experimental' },
    { id: 'classic', label: 'Classic' },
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
      image: 'https://assets.bitwig.net/media/image/bitwig-event_2210_ade_story/Bitwig-Event_2209-ADE-HD.jpg',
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
      image: '',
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
      image: '',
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
      image: '',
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
      image: '',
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
      soundcloudUrl: 'https://soundcloud.com/charlottedewittemusic',
      spotifyId: '1lJhME1ZpzsEa5M0wW6Mso',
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
      soundcloudUrl: 'https://soundcloud.com/AMELIELENS',
      spotifyId: '5Ho1vKl1Uz8bJlk4vbmvmf',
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
      soundcloudUrl: 'https://soundcloud.com/taleofus',
      spotifyId: '1UL813H5aj3e8ekE5RqWqc',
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
      soundcloudUrl: 'https://soundcloud.com/stephanbodzin',
      spotifyId: '2nq2BeSbzExGAv3Y4HgUf7',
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
      soundcloudUrl: 'https://soundcloud.com/fish-tales',
      spotifyId: '1VJ0briNOlXRtJUAzoUJdt',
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
      soundcloudUrl: 'https://soundcloud.com/chrislake',
      spotifyId: '5Igpc9iLZ3YGtKeYfSrrOE',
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
      soundcloudUrl: 'https://soundcloud.com/arminvanbuuren/sets/a-state-of-trance-ibiza-2025',
      spotifyId: '0SfsnGyD8FpIN4U4WCkBZ5',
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

  // Merge original events with mock data from frontend
  const eventData = [
    // Original backend events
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
    // Frontend mock events (integrated)
    {
      name: 'ADE Opening Night',
      city: 'Amsterdam',
      venue: 'Warehouse',
      startAt: new Date('2025-10-15T20:00:00Z'),
      endAt: new Date('2025-10-16T04:00:00Z'),
      ticketUrl: 'https://ade.nl/opening',
      lineup: ['Mau P'],
      likes: 15,
      latitude: 52.3702,
      longitude: 4.8952,
    },
    {
      name: 'Techno Marathon',
      city: 'Amsterdam',
      venue: 'Industrial Complex',
      startAt: new Date('2025-10-16T22:00:00Z'),
      endAt: new Date('2025-10-17T08:00:00Z'),
      ticketUrl: 'https://techno-marathon.com',
      lineup: ['Hard Prism', 'Amelie Lens'],
      likes: 25,
      latitude: 52.3676,
      longitude: 4.8931,
    },
    {
      name: 'Bass Underground',
      city: 'Amsterdam',
      venue: 'Underground Bunker',
      startAt: new Date('2025-10-17T23:00:00Z'),
      endAt: new Date('2025-10-18T06:00:00Z'),
      ticketUrl: 'https://bass-underground.com',
      lineup: ['DNB Ghost', 'Noisia'],
      likes: 35,
      latitude: 52.3598,
      longitude: 4.8856,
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
    { eventId: events[0].id, userId: users[0].id, comment: 'Stimmung brilliant' },
    { eventId: events[0].id, userId: users[1].id, comment: 'Musik ist unglaublich' },
    { eventId: events[0].id, userId: users[2].id, comment: 'Beste Location' },
    { eventId: events[1].id, userId: users[3].id, comment: 'Hammer Lineup!' },
    { eventId: events[1].id, userId: users[0].id, comment: 'Sound war perfekt' },
    { eventId: events[2].id, userId: users[1].id, comment: 'Krasse Atmosphäre' },
    { eventId: events[2].id, userId: users[2].id, comment: 'Bass war so heftig' },
    { eventId: events[3].id, userId: users[3].id, comment: 'Melodien waren göttlich' },
    { eventId: events[3].id, userId: users[0].id, comment: 'Progressive at its best' },
    { eventId: events[4].id, userId: users[1].id, comment: 'Trance Vibes pur' },
    { eventId: events[4].id, userId: users[2].id, comment: 'Emotionale Reise' },
    { eventId: events[5].id, userId: users[3].id, comment: 'Hard Dance Wahnsinn' },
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

async function createEventTags(events: any[], genres: any, facets: any) {
  for (const event of events) {
    // Calculate genre and facet weights from lineup
    const genreWeights = new Map<string, number>();
    const facetWeights = new Map<string, number>();

    for (const lineup of event.lineup) {
      const artist = lineup.artist;

      // Add genre weight
      if (artist.genreId) {
        const current = genreWeights.get(artist.genreId) || 0;
        genreWeights.set(artist.genreId, current + 1.0);
      }

      // Add subgenre weights (contribute to main genre)
      for (const artistSubgenre of artist.subgenres) {
        const subgenre = artistSubgenre.subgenre;
        const current = genreWeights.get(subgenre.genreId) || 0;
        genreWeights.set(subgenre.genreId, current + artistSubgenre.weight * 0.5);
      }

      // Add facet weights
      for (const artistFacet of artist.facets) {
        const facetId = artistFacet.facet.id;
        const current = facetWeights.get(facetId) || 0;
        facetWeights.set(facetId, current + artistFacet.weight);
      }
    }

    // Create EventGenre entries
    for (const [genreId, weight] of genreWeights) {
      await prisma.eventGenre.create({
        data: {
          eventId: event.id,
          genreId,
          weight: Math.min(weight, 5.0), // Cap at 5.0
        },
      });
    }

    // Create EventFacet entries (top 5 facets only)
    const sortedFacets = Array.from(facetWeights.entries())
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5);

    for (const [facetId, weight] of sortedFacets) {
      await prisma.eventFacet.create({
        data: {
          eventId: event.id,
          facetId,
          weight,
        },
      });
    }
  }
}

async function createUserArtistFeedback(users: any[], artists: any[]) {
  const feedbackData = [
    // User 0 likes liquid dnb and melodic techno
    { userId: users[0].id, artistId: artists.find(a => a.name === 'Netsky')?.id, action: 'LIKE', source: 'seed' },
    { userId: users[0].id, artistId: artists.find(a => a.name === 'LTJ Bukem')?.id, action: 'LIKE', source: 'seed' },
    { userId: users[0].id, artistId: artists.find(a => a.name === 'Tale of Us')?.id, action: 'LIKE', source: 'seed' },
    { userId: users[0].id, artistId: artists.find(a => a.name === 'Stephan Bodzin')?.id, action: 'LIKE', source: 'seed' },
    { userId: users[0].id, artistId: artists.find(a => a.name === 'Radical Redemption')?.id, action: 'DISLIKE', source: 'seed' },

    // User 1 likes tech house and progressive house
    { userId: users[1].id, artistId: artists.find(a => a.name === 'Fisher')?.id, action: 'LIKE', source: 'seed' },
    { userId: users[1].id, artistId: artists.find(a => a.name === 'Chris Lake')?.id, action: 'LIKE', source: 'seed' },
    { userId: users[1].id, artistId: artists.find(a => a.name === 'Eric Prydz')?.id, action: 'LIKE', source: 'seed' },
    { userId: users[1].id, artistId: artists.find(a => a.name === 'Solomun')?.id, action: 'LIKE', source: 'seed' },
    { userId: users[1].id, artistId: artists.find(a => a.name === 'Noisia')?.id, action: 'DISLIKE', source: 'seed' },

    // User 2 likes trance
    { userId: users[2].id, artistId: artists.find(a => a.name === 'Armin van Buuren')?.id, action: 'LIKE', source: 'seed' },
    { userId: users[2].id, artistId: artists.find(a => a.name === 'Above & Beyond')?.id, action: 'LIKE', source: 'seed' },
    { userId: users[2].id, artistId: artists.find(a => a.name === 'Vini Vici')?.id, action: 'LIKE', source: 'seed' },
    { userId: users[2].id, artistId: artists.find(a => a.name === 'Charlotte de Witte')?.id, action: 'DISLIKE', source: 'seed' },

    // User 3 likes neuro dnb and hard techno
    { userId: users[3].id, artistId: artists.find(a => a.name === 'Sub Focus')?.id, action: 'LIKE', source: 'seed' },
    { userId: users[3].id, artistId: artists.find(a => a.name === 'Noisia')?.id, action: 'LIKE', source: 'seed' },
    { userId: users[3].id, artistId: artists.find(a => a.name === 'Charlotte de Witte')?.id, action: 'LIKE', source: 'seed' },
    { userId: users[3].id, artistId: artists.find(a => a.name === 'Amelie Lens')?.id, action: 'LIKE', source: 'seed' },
    { userId: users[3].id, artistId: artists.find(a => a.name === 'Netsky')?.id, action: 'DISLIKE', source: 'seed' },
  ];

  const userArtistFeedback: any[] = [];
  for (const feedback of feedbackData) {
    if (feedback.artistId) {
      const created = await prisma.userArtistFeedback.create({
        data: {
          userId: feedback.userId,
          artistId: feedback.artistId,
          action: feedback.action as any,
          source: feedback.source,
        },
      });
      userArtistFeedback.push(created);
    }
  }

  return userArtistFeedback;
}

// Create tracks with media URLs from frontend seed data
async function createTracks(artists: any[]) {
  const trackData = [
    { artistName: 'Mau P', title: 'Hyperlight', source: 'soundcloud', previewUrl: 'https://soundcloud.com/forss/flickermood', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/293&color=%23ff5500&auto_play=false&hide_related=false&show_comments=true&show_user=true&show_reposts=false&show_teaser=true"></iframe>' },
    { artistName: 'Hard Prism', title: 'Voltage Rush', source: 'spotify', previewUrl: null },
    { artistName: 'DNB Ghost', title: 'Submerge', source: 'soundcloud', previewUrl: 'https://soundcloud.com/bonobo/kiara', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/2967&color=%23ff5500&auto_play=false&hide_related=false&show_comments=true&show_user=true&show_reposts=false&show_teaser=true"></iframe>' },
    { artistName: 'Synth Wave', title: 'Neon Dreams', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/sample1.mp3' },
    { artistName: 'Beat Machine', title: 'Digital Storm', source: 'soundcloud', previewUrl: 'https://soundcloud.com/odesza/say-my-name-feat-zyra' },
    { artistName: 'Armin van Buuren', title: 'In and out of Love', source: 'youtube', videoId: 'vFm8hAk6iPM', channelId: 'UCuAXFkgsw1L7xaCfnd5JJOw', channelName: 'Armin Van Buuren', thumbnailUrl: 'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg', videoDuration: 420 },
    { artistName: 'Tale Of Us', title: 'Monument', source: 'youtube', videoId: 'M7lc1UVf-VE', channelId: 'UCWcHjkpkgNh8z5B7FJiFB0g', channelName: 'Tale Of Us', thumbnailUrl: 'https://img.youtube.com/vi/M7lc1UVf-VE/maxresdefault.jpg', videoDuration: 380 },
    { artistName: 'Amelie Lens', title: 'Higher', source: 'youtube', videoId: 'jNQXAC9IVRw', channelId: 'UCmSynKP6bHN4xIC8czaRcAA', channelName: 'Amelie Lens', thumbnailUrl: 'https://img.youtube.com/vi/jNQXAC9IVRw/maxresdefault.jpg', videoDuration: 360 },
    { artistName: 'Ben Böhmer', title: 'Beyond Beliefs', source: 'youtube', videoId: 'RxvLLl-wQ3I', channelId: 'UCX9Q2LqRKYFktV3RDdQgYJw', channelName: 'Ben Böhmer', thumbnailUrl: 'https://img.youtube.com/vi/RxvLLl-wQ3I/maxresdefault.jpg', videoDuration: 480 },
    { artistName: 'Boris Brejcha', title: 'Black Pearl', source: 'youtube', videoId: 'Qskm9MTz2V4', channelId: 'UCCKWJCqIEZlWl4AE7SQO90Q', channelName: 'Boris Brejcha', thumbnailUrl: 'https://img.youtube.com/vi/Qskm9MTz2V4/maxresdefault.jpg', videoDuration: 500 }
  ];

  // Note: This is sample track data. In production, tracks would be stored in a separate Track model
  // For now, we're integrating this data conceptually with the artist data structure
  console.log(`📀 Track data prepared for ${trackData.length} tracks`);
  return trackData;
}

// Generate feed items with scoring similar to frontend seed data
async function generateRecommendedFeed(events: any[], artists: any[], users: any[]) {
  const feedItems: any[] = [];

  // Create sample feed items matching frontend structure
  for (let i = 0; i < Math.min(5, events.length); i++) {
    const event = events[i];
    const artist = event.lineup[0]?.artist || artists[i % artists.length];
    const user = users[0]; // Use first user for sample feed

    const feedItem = {
      userId: user.id,
      eventId: event.id,
      artistId: artist.id,
      score: 0.95 - (i * 0.05), // Descending scores
      type: 'RECOMMENDATION',
      createdAt: new Date(),
    };

    // In a real implementation, this would be stored in a Feed table
    feedItems.push(feedItem);
  }

  console.log(`📱 Generated ${feedItems.length} feed recommendation items`);
  return feedItems;
}

main()
  .catch((e) => {
    console.error('❌ Enhanced seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
