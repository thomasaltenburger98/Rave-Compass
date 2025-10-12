import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

// Load JSON data
interface EventArtistData {
  [eventId: string]: {
    event_title: string;
    event_url: string;
    artists: Array<{
      artist_id: string;
      artist_name: string;
      artist_url: string;
    }>;
  };
}

interface ArtistGenresData {
  [artistName: string]: string[];
}

interface SpotifyArtistData {
  ade_id: string;
  ade_name: string;
  ade_url: string;
  country_hint: string | null;
  spotify_id: string;
  spotify_name: string;
  spotify_url: string;
  popularity: number;
  followers: number;
  genres: string[];
  images: Array<{ url: string; height: number; width: number }>;
}

function loadEventArtists(): EventArtistData {
  const filePath = path.join(__dirname, '../../ade-swipe-ml/artist-similarity-matcher/mvp/web-scraper/event_artists.json');
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data);
}

function loadArtistGenres(): ArtistGenresData {
  const filePath = path.join(__dirname, '../../ade-swipe-ml/artist-similarity-matcher/mvp/web-scraper/artists_genres.json');
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data);
}

function loadSpotifyArtists(): SpotifyArtistData[] {
  const filePath = path.join(__dirname, '../../ade-swipe-ml/artist-similarity-matcher/mvp/web-scraper/artists_with_spotify_all.json');
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data);
}

// Genre mapping from scraped data to our DB structure
const genreMapping: Record<string, { mainGenre: string; subGenre?: string; facets: string[] }> = {
  // Techno variants
  'techno': { mainGenre: 'techno', facets: ['driving', 'dark'] },
  'minimal techno': { mainGenre: 'techno', subGenre: 'techno.hypnotic', facets: ['minimal', 'hypnotic'] },
  'dub techno': { mainGenre: 'techno', subGenre: 'techno.hypnotic', facets: ['atmospheric', 'hypnotic'] },
  'hard techno': { mainGenre: 'techno', subGenre: 'techno.hard', facets: ['dark', 'energetic'] },
  'melodic techno': { mainGenre: 'techno', subGenre: 'techno.melodic', facets: ['melodic', 'atmospheric'] },
  'acid techno': { mainGenre: 'acid-techno', subGenre: 'acid-techno.classic', facets: ['energetic', 'classic'] },
  'industrial techno': { mainGenre: 'techno', subGenre: 'techno.hard', facets: ['dark', 'experimental'] },
  'tekno': { mainGenre: 'techno', subGenre: 'techno.hard', facets: ['energetic', 'driving'] },
  'hardcore techno': { mainGenre: 'hard', subGenre: 'hard.hardcore', facets: ['energetic', 'dark'] },
  'hypertechno': { mainGenre: 'techno', subGenre: 'techno.hard', facets: ['energetic', 'driving'] },
  'minimalism': { mainGenre: 'techno', subGenre: 'techno.hypnotic', facets: ['minimal', 'hypnotic'] },
  
  // House variants
  'house': { mainGenre: 'house', facets: ['groovy'] },
  'tech house': { mainGenre: 'tech-house', subGenre: 'tech-house.raw', facets: ['groovy', 'driving'] },
  'deep house': { mainGenre: 'deep-house', subGenre: 'deep-house.soulful', facets: ['melodic', 'groovy'] },
  'progressive house': { mainGenre: 'progressive-house', subGenre: 'progressive-house.melodic', facets: ['melodic', 'progressive'] },
  'melodic house': { mainGenre: 'house', subGenre: 'house.deep', facets: ['melodic', 'atmospheric'] },
  'afro house': { mainGenre: 'house', subGenre: 'house.afro', facets: ['groovy', 'energetic'] },
  'afro tech': { mainGenre: 'house', subGenre: 'house.afro', facets: ['groovy', 'driving'] },
  'organic house': { mainGenre: 'deep-house', subGenre: 'deep-house.afro', facets: ['atmospheric', 'groovy'] },
  'funky house': { mainGenre: 'house', facets: ['groovy', 'energetic'] },
  'disco house': { mainGenre: 'house', facets: ['groovy', 'classic'] },
  'hard house': { mainGenre: 'house', facets: ['energetic', 'driving'] },
  'bass house': { mainGenre: 'house', facets: ['energetic', 'dark'] },
  'chicago house': { mainGenre: 'house', facets: ['classic', 'groovy'] },
  'french house': { mainGenre: 'house', facets: ['groovy', 'melodic'] },
  'future house': { mainGenre: 'house', facets: ['melodic', 'energetic'] },
  'g-house': { mainGenre: 'house', facets: ['groovy', 'dark'] },
  'latin house': { mainGenre: 'house', subGenre: 'house.afro', facets: ['groovy', 'energetic'] },
  'lo-fi house': { mainGenre: 'house', facets: ['atmospheric', 'minimal'] },
  'slap house': { mainGenre: 'house', facets: ['energetic', 'driving'] },
  'stutter house': { mainGenre: 'house', facets: ['experimental', 'groovy'] },
  'tribal house': { mainGenre: 'house', subGenre: 'house.afro', facets: ['groovy', 'energetic'] },
  'tropical house': { mainGenre: 'house', facets: ['melodic', 'atmospheric'] },
  'electro house': { mainGenre: 'house', facets: ['energetic', 'anthemic'] },
  'big room': { mainGenre: 'house', facets: ['anthemic', 'energetic'] },
  'hip house': { mainGenre: 'house', facets: ['groovy', 'classic'] },
  'acid house': { mainGenre: 'house', facets: ['classic', 'energetic'] },
  
  // Drum & Bass
  'drum and bass': { mainGenre: 'dnb', facets: ['energetic', 'rolling'] },
  'liquid funk': { mainGenre: 'dnb', subGenre: 'dnb.liquid', facets: ['melodic', 'rolling'] },
  'neurofunk': { mainGenre: 'dnb', subGenre: 'dnb.neuro', facets: ['dark', 'driving'] },
  'jungle': { mainGenre: 'breakbeat', subGenre: 'breakbeat.jungle', facets: ['energetic', 'classic'] },
  'bassline': { mainGenre: 'dnb', facets: ['energetic', 'groovy'] },
  'drumstep': { mainGenre: 'dnb', facets: ['energetic', 'driving'] },
  
  // Trance
  'trance': { mainGenre: 'trance', facets: ['uplifting', 'melodic'] },
  'progressive trance': { mainGenre: 'trance', subGenre: 'trance.progressive', facets: ['melodic', 'progressive'] },
  'uplifting trance': { mainGenre: 'trance', subGenre: 'trance.uplifting', facets: ['uplifting', 'anthemic'] },
  'psytrance': { mainGenre: 'trance', subGenre: 'trance.psy', facets: ['energetic', 'hypnotic'] },
  
  // Hard Dance
  'hardstyle': { mainGenre: 'hard', subGenre: 'hard.euphoric', facets: ['energetic', 'anthemic'] },
  'hardcore': { mainGenre: 'hard', subGenre: 'hard.hardcore', facets: ['energetic', 'dark'] },
  'frenchcore': { mainGenre: 'hard', subGenre: 'hard.hardcore', facets: ['energetic', 'driving'] },
  'gabber': { mainGenre: 'hard', subGenre: 'hard.hardcore', facets: ['energetic', 'dark'] },
  'happy hardcore': { mainGenre: 'hard', subGenre: 'hard.euphoric', facets: ['uplifting', 'energetic'] },
  'speedcore': { mainGenre: 'hard', subGenre: 'hard.hardcore', facets: ['energetic', 'dark'] },
  
  // Bass Music
  'dubstep': { mainGenre: 'dnb', facets: ['dark', 'energetic'] },
  'riddim': { mainGenre: 'dnb', facets: ['dark', 'minimal'] },
  'deathstep': { mainGenre: 'dnb', facets: ['dark', 'energetic'] },
  'bass music': { mainGenre: 'dnb', facets: ['dark', 'energetic'] },
  'melodic bass': { mainGenre: 'dnb', facets: ['melodic', 'energetic'] },
  'future bass': { mainGenre: 'dnb', facets: ['melodic', 'energetic'] },
  
  // Electro
  'electro': { mainGenre: 'electro', subGenre: 'electro.classic', facets: ['classic', 'groovy'] },
  'electroclash': { mainGenre: 'electro', facets: ['energetic', 'classic'] },
  'ebm': { mainGenre: 'electro', facets: ['dark', 'energetic'] },
  'industrial': { mainGenre: 'electro', facets: ['dark', 'experimental'] },
  
  // Ambient & Experimental
  'ambient': { mainGenre: 'ambient', subGenre: 'ambient.organic', facets: ['atmospheric', 'experimental'] },
  'idm': { mainGenre: 'ambient', facets: ['experimental', 'atmospheric'] },
  'experimental': { mainGenre: 'ambient', facets: ['experimental', 'atmospheric'] },
  'avant-garde': { mainGenre: 'ambient', facets: ['experimental', 'atmospheric'] },
  'downtempo': { mainGenre: 'ambient', facets: ['atmospheric', 'groovy'] },
  'glitch': { mainGenre: 'ambient', facets: ['experimental', 'minimal'] },
  'lo-fi beats': { mainGenre: 'ambient', facets: ['atmospheric', 'minimal'] },
  'dub': { mainGenre: 'ambient', facets: ['atmospheric', 'groovy'] },
  
  // Breakbeat & UK styles
  'breakbeat': { mainGenre: 'breakbeat', facets: ['energetic', 'groovy'] },
  'uk garage': { mainGenre: 'breakbeat', facets: ['groovy', 'classic'] },
  'uk funky': { mainGenre: 'breakbeat', facets: ['groovy', 'energetic'] },
  'grime': { mainGenre: 'breakbeat', facets: ['dark', 'energetic'] },
  'uk grime': { mainGenre: 'breakbeat', facets: ['dark', 'energetic'] },
  'footwork': { mainGenre: 'breakbeat', facets: ['energetic', 'experimental'] },
  '3 step': { mainGenre: 'breakbeat', facets: ['groovy', 'energetic'] },
  
  // Club styles
  'jersey club': { mainGenre: 'breakbeat', facets: ['energetic', 'groovy'] },
  'baltimore club': { mainGenre: 'breakbeat', facets: ['energetic', 'groovy'] },
  'philly club': { mainGenre: 'breakbeat', facets: ['energetic', 'groovy'] },
  'ballroom vogue': { mainGenre: 'house', facets: ['groovy', 'energetic'] },
  
  // Disco & Funk
  'disco': { mainGenre: 'house', facets: ['groovy', 'classic'] },
  'nu disco': { mainGenre: 'house', facets: ['groovy', 'classic'] },
  'italo disco': { mainGenre: 'house', facets: ['melodic', 'classic'] },
  'italo dance': { mainGenre: 'house', facets: ['energetic', 'classic'] },
  'funk melody': { mainGenre: 'house', facets: ['groovy', 'melodic'] },
  
  // Synthwave & Retro
  'synthwave': { mainGenre: 'electro', facets: ['melodic', 'atmospheric'] },
  'synthpop': { mainGenre: 'electro', facets: ['melodic', 'uplifting'] },
  'darkwave': { mainGenre: 'electro', facets: ['dark', 'atmospheric'] },
  'cold wave': { mainGenre: 'electro', facets: ['dark', 'atmospheric'] },
  'post-punk': { mainGenre: 'electro', facets: ['dark', 'experimental'] },
  'witch house': { mainGenre: 'ambient', facets: ['dark', 'atmospheric'] },
  
  // Latin & Global
  'moombahton': { mainGenre: 'house', facets: ['groovy', 'energetic'] },
  'brazilian bass': { mainGenre: 'house', facets: ['energetic', 'groovy'] },
  'brazilian trap': { mainGenre: 'house', facets: ['dark', 'energetic'] },
  'dembow belico': { mainGenre: 'house', facets: ['energetic', 'groovy'] },
  'neoperreo': { mainGenre: 'house', facets: ['experimental', 'groovy'] },
  'techengue': { mainGenre: 'house', facets: ['groovy', 'energetic'] },
  'amapiano': { mainGenre: 'house', subGenre: 'house.afro', facets: ['groovy', 'melodic'] },
  'gqom': { mainGenre: 'house', subGenre: 'house.afro', facets: ['dark', 'minimal'] },
  'afro soul': { mainGenre: 'house', subGenre: 'house.afro', facets: ['melodic', 'groovy'] },
  
  // Bass & Urban
  'dancehall': { mainGenre: 'breakbeat', facets: ['groovy', 'energetic'] },
  'phonk': { mainGenre: 'breakbeat', facets: ['dark', 'groovy'] },
  'drift phonk': { mainGenre: 'breakbeat', facets: ['dark', 'energetic'] },
  'miami bass': { mainGenre: 'house', facets: ['energetic', 'groovy'] },
  
  // Indie & Alternative
  'indie dance': { mainGenre: 'house', facets: ['melodic', 'groovy'] },
  'indie soul': { mainGenre: 'house', facets: ['melodic', 'atmospheric'] },
  'chinese indie': { mainGenre: 'ambient', facets: ['experimental', 'atmospheric'] },
  'neo-psychedelic': { mainGenre: 'ambient', facets: ['experimental', 'atmospheric'] },
  
  // EDM & Pop
  'edm': { mainGenre: 'house', facets: ['anthemic', 'energetic'] },
  'electronic': { mainGenre: 'house', facets: ['melodic', 'groovy'] },
  'electronica': { mainGenre: 'ambient', facets: ['atmospheric', 'experimental'] },
  'eurodance': { mainGenre: 'house', facets: ['anthemic', 'energetic'] },
  'europop': { mainGenre: 'house', facets: ['uplifting', 'melodic'] },
  'hi-nrg': { mainGenre: 'house', facets: ['energetic', 'uplifting'] },
  'hyperpop': { mainGenre: 'house', facets: ['experimental', 'energetic'] },
  'nightcore': { mainGenre: 'house', facets: ['energetic', 'uplifting'] },
  
  // Other
  'bounce': { mainGenre: 'house', facets: ['energetic', 'groovy'] },
  'melbourne bounce': { mainGenre: 'house', facets: ['energetic', 'driving'] },
  'freestyle': { mainGenre: 'house', facets: ['groovy', 'classic'] },
  'chillstep': { mainGenre: 'ambient', facets: ['atmospheric', 'melodic'] },
  'electro corridos': { mainGenre: 'house', facets: ['experimental', 'groovy'] },
  'epadunk': { mainGenre: 'house', facets: ['groovy', 'energetic'] },
  'private school piano': { mainGenre: 'ambient', facets: ['melodic', 'atmospheric'] },
};

async function main() {
  console.log('🌱 Starting seed with ADE data from JSON files...');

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
  await prisma.event.deleteMany();
  await prisma.artist.deleteMany();
  await prisma.facet.deleteMany();
  await prisma.subGenre.deleteMany();
  await prisma.genre.deleteMany();
  await prisma.userFestivalSelection.deleteMany();
  await prisma.festival.deleteMany();
  await prisma.user.deleteMany();
  await prisma.eTA.deleteMany();

  // Load JSON data
  console.log('📥 Loading data from JSON files...');
  const eventArtistsData = loadEventArtists();
  const artistGenresData = loadArtistGenres();
  console.log(`✅ Loaded ${Object.keys(eventArtistsData).length} events and ${Object.keys(artistGenresData).length} artists`);

  // Create Genres, SubGenres, and Facets
  const { genres, subgenres, facets } = await createTaxonomy();
  console.log(`✅ Created ${Object.keys(genres).length} genres, ${Object.keys(subgenres).length} subgenres, ${Object.keys(facets).length} facets`);

  // Create Demo Users
  const users = await createUsers();
  console.log(`✅ Created ${users.length} users`);

  // Create Festivals
  const festivals = await createFestivals();
  console.log(`✅ Created ${festivals.length} festivals`);

  // Load Spotify artist data
  const spotifyArtists = loadSpotifyArtists();
  console.log(`📥 Loaded ${spotifyArtists.length} Spotify artist records`);

  // Create Artists from JSON with genres and Spotify data
  const artists = await createArtistsFromJson(artistGenresData, spotifyArtists, genres, subgenres, facets);
  console.log(`✅ Created ${artists.length} artists from JSON`);

  // Create Events from JSON and link with artists
  const events = await createEventsFromJson(eventArtistsData, artists, festivals);
  console.log(`✅ Created ${events.length} events from JSON`);

  // Create EventGenres and EventFacets based on lineups
  await createEventTags(events, genres, facets);
  console.log('✅ Created event genres and facets');

  // Create sample UserArtistFeedback
  const userArtistFeedback = await createUserArtistFeedback(users, artists);
  console.log(`✅ Created ${userArtistFeedback.length} user artist feedback`);

  // Generate recommended feed items
  const feedItems = await generateRecommendedFeed(events, artists, users);
  console.log(`✅ Generated ${feedItems.length} feed recommendation items`);

  console.log('🎉 Seed completed successfully!');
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
    // Location 1: 47.075892, 15.438049 (12 users)
    { email: 'demo@example.com', password: 'demo123', latitude: 47.075892, longitude: 15.438049 },
    { email: 'techno.lover@example.com', password: 'techno123', latitude: 47.075892, longitude: 15.438049 },
    { email: 'trance.fan@example.com', password: 'trance123', latitude: 47.075892, longitude: 15.438049 },
    { email: 'dnb.head@example.com', password: 'dnb123', latitude: 47.075892, longitude: 15.438049 },
    { email: 'house.lover@example.com', password: 'house123', latitude: 47.075892, longitude: 15.438049 },
    { email: 'progressive.fan@example.com', password: 'prog123', latitude: 47.075892, longitude: 15.438049 },
    { email: 'melodic.vibes@example.com', password: 'melodic123', latitude: 47.075892, longitude: 15.438049 },
    { email: 'festival.goer@example.com', password: 'festival123', latitude: 47.075892, longitude: 15.438049 },
    { email: 'electronic.music@example.com', password: 'electronic123', latitude: 47.075892, longitude: 15.438049 },
    { email: 'spring.festival@example.com', password: 'spring123', latitude: 47.075892, longitude: 15.438049 },
    { email: 'graz.local@example.com', password: 'graz123', latitude: 47.075892, longitude: 15.438049 },
    { email: 'austria.beats@example.com', password: 'austria123', latitude: 47.075892, longitude: 15.438049 },
    
    // Location 2: 47.068265, 15.441480 (5 users)
    { email: 'city.center@example.com', password: 'city123', latitude: 47.068265, longitude: 15.441480 },
    { email: 'underground.scene@example.com', password: 'underground123', latitude: 47.068265, longitude: 15.441480 },
    { email: 'bass.head@example.com', password: 'bass123', latitude: 47.068265, longitude: 15.441480 },
    { email: 'vinyl.collector@example.com', password: 'vinyl123', latitude: 47.068265, longitude: 15.441480 },
    { email: 'rave.culture@example.com', password: 'rave123', latitude: 47.068265, longitude: 15.441480 },
    
    // Location 3: 47.074158, 15.445260 (8 users)
    { email: 'hard.dance@example.com', password: 'hard123', latitude: 47.074158, longitude: 15.445260 },
    { email: 'euphoric.hardstyle@example.com', password: 'euphoric123', latitude: 47.074158, longitude: 15.445260 },
    { email: 'psytrance.journey@example.com', password: 'psy123', latitude: 47.074158, longitude: 15.445260 },
    { email: 'liquid.dnb@example.com', password: 'liquid123', latitude: 47.074158, longitude: 15.445260 },
    { email: 'ambient.sounds@example.com', password: 'ambient123', latitude: 47.074158, longitude: 15.445260 },
    { email: 'minimal.techno@example.com', password: 'minimal123', latitude: 47.074158, longitude: 15.445260 },
    { email: 'deep.house@example.com', password: 'deep123', latitude: 47.074158, longitude: 15.445260 },
    { email: 'acid.techno@example.com', password: 'acid123', latitude: 47.074158, longitude: 15.445260 },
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
      name: 'Spring Festival',
      description: 'Graz\'s premier electronic music festival celebrating the arrival of spring',
      city: 'Graz',
      country: 'Austria',
      startDate: new Date('2026-05-01T14:00:00Z'),
      endDate: new Date('2026-05-03T23:59:00Z'),
      image: 'https://www.graztourismus.at/Sightseeing-Kultur/Sehensw%C3%BCrdigkeiten/Schlossberg/Schlossberg/19775/image-thumb__19775__lightbox/schlossberg-in-graz-%28c%29-graz-tourismus---eibl-%282%29.066baaff.jpg',
      website: 'https://www.springfestival-graz.at',
      ticketUrl: 'https://www.springfestival-graz.at/tickets',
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

async function createArtistsFromJson(
  artistGenresData: ArtistGenresData,
  spotifyArtists: SpotifyArtistData[],
  genres: any,
  subgenres: any,
  facets: any
) {
  const artists: any[] = [];
  const artistMap = new Map<string, any>(); // Map to track created artists by name

  // Build Spotify lookup map by normalized name
  const spotifyMap = new Map<string, SpotifyArtistData>();
  spotifyArtists.forEach(spotifyArtist => {
    const normalized = normalizeArtistName(spotifyArtist.ade_name);
    spotifyMap.set(normalized, spotifyArtist);
    // Also map by spotify_name in case it differs
    const normalizedSpotify = normalizeArtistName(spotifyArtist.spotify_name);
    if (normalizedSpotify !== normalized) {
      spotifyMap.set(normalizedSpotify, spotifyArtist);
    }
  });

  for (const [artistName, genreList] of Object.entries(artistGenresData)) {
    // Determine primary genre and collect subgenres/facets
    const genreTags = new Set<string>();
    const subgenreTags: Array<{ subgenreId: string; weight: number }> = [];
    const facetTags = new Map<string, number>();

    for (const genreStr of genreList) {
      const genreLower = genreStr.toLowerCase();
      const mapping = genreMapping[genreLower];

      if (mapping) {
        genreTags.add(mapping.mainGenre);

        if (mapping.subGenre && subgenres[mapping.subGenre]) {
          const existing = subgenreTags.find(sg => sg.subgenreId === mapping.subGenre);
          if (!existing) {
            subgenreTags.push({ subgenreId: mapping.subGenre, weight: 1.0 });
          }
        }

        for (const facetId of mapping.facets) {
          if (facets[facetId]) {
            facetTags.set(facetId, (facetTags.get(facetId) || 0) + 0.5);
          }
        }
      }
    }

    // Pick the first genre as primary (or default to 'techno' if none found)
    const primaryGenreId = Array.from(genreTags)[0] || 'techno';

    // Convert facet map to array
    const facetArray = Array.from(facetTags.entries()).map(([facetId, weight]) => ({
      facetId,
      weight: Math.min(weight, 1.0),
    }));

    // Look up Spotify data for this artist
    const normalizedName = normalizeArtistName(artistName);
    const spotifyData = spotifyMap.get(normalizedName);

    try {
      const artist = await prisma.artist.create({
        data: {
          name: artistName,
          genreId: primaryGenreId,
          spotifyId: spotifyData?.spotify_id || null,
          subgenres: subgenreTags.length > 0 ? { create: subgenreTags } : undefined,
          facets: facetArray.length > 0 ? { create: facetArray } : undefined,
        },
        include: {
          subgenres: {
            include: { subgenre: true },
          },
          facets: {
            include: { facet: true },
          },
        },
      });
      
      artists.push(artist);
      artistMap.set(artistName, artist);
    } catch (error) {
      console.warn(`⚠️  Could not create artist ${artistName}:`, error);
    }
  }

  const withSpotify = artists.filter(a => a.spotifyId).length;
  console.log(`   📊 ${withSpotify}/${artists.length} artists have Spotify IDs (${(withSpotify/artists.length*100).toFixed(1)}%)`);

  return artists;
}

async function createEventsFromJson(
  eventArtistsData: EventArtistData,
  artists: any[],
  festivals: any[]
) {
  const adeFestival = festivals.find(f => f.name.includes('ADE'));
  if (!adeFestival) {
    console.error('❌ ADE Festival not found!');
    return [];
  }

  const events: any[] = [];
  const artistMap = new Map<string, any>();
  
  // Build artist map with multiple name variations for better matching
  artists.forEach(artist => {
    const normalizedName = normalizeArtistName(artist.name);
    artistMap.set(normalizedName, artist);
    artistMap.set(artist.name, artist); // Also keep original
  });

  // Default location for Amsterdam events
  const defaultLatitude = 52.3702;
  const defaultLongitude = 4.8952;

  for (const [eventId, eventData] of Object.entries(eventArtistsData)) {
    const lineupData: any[] = [];
    
    // Build lineup from artists in the event
    for (const eventArtist of eventData.artists) {
      // Clean and normalize artist name
      const cleanName = normalizeArtistName(eventArtist.artist_name);

      const artist = artistMap.get(cleanName);
      if (artist) {
        lineupData.push({
          artistId: artist.id,
          slotTime: adeFestival.startDate, // Default to festival start
        });
      } else {
        console.warn(`⚠️  Artist not found for event ${eventData.event_title}: ${eventArtist.artist_name} (normalized: ${cleanName})`);
      }
    }

    // Skip events without any matched artists
    if (lineupData.length === 0) {
      console.warn(`⚠️  Skipping event ${eventData.event_title} - no artists matched`);
      continue;
    }

    try {
      const event = await prisma.event.create({
        data: {
          name: eventData.event_title,
          city: 'Amsterdam',
          venue: 'TBA', // Venue info not in JSON
          startAt: adeFestival.startDate,
          endAt: new Date(adeFestival.startDate.getTime() + 6 * 60 * 60 * 1000), // +6 hours
          ticketUrl: eventData.event_url,
          latitude: defaultLatitude,
          longitude: defaultLongitude,
          likes: 0,
          festivalId: adeFestival.id,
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
                    include: { subgenre: true },
                  },
                  facets: {
                    include: { facet: true },
                  },
                },
              },
            },
          },
        },
      });
      
      events.push(event);
    } catch (error) {
      console.warn(`⚠️  Could not create event ${eventData.event_title}:`, error);
    }
  }

  return events;
}

// Helper function to normalize artist names for better matching
function normalizeArtistName(name: string): string {
  return name
    // Remove leading dots
    .replace(/^\.+/, '')
    // Remove country codes like (DE), (NL), etc.
    .replace(/\s*\([A-Z]{2}\)\s*$/i, '')
    // Remove role descriptions like (Artist, DE), (DJ / Producer, DE), etc.
    .replace(/\s*\((Artist|DJ|Producer|Live|DJ \/ Producer)[^)]*\)\s*$/i, '')
    // Remove extra whitespace
    .trim()
    // Convert to lowercase for case-insensitive matching
    .toLowerCase();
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
    // Newly added ADE Techno / House / Progressive Artists
    {
      name: 'Adam Beyer',
      genreId: 'techno',
      spotifyId: '1btv9qmIpbp7q1ixCYNdHu',
      subgenres: [
        { subgenreId: 'techno.peak', weight: 1.0 },
        { subgenreId: 'techno.hard', weight: 0.5 },
      ],
      facets: [
        { facetId: 'driving', weight: 1.0 },
        { facetId: 'dark', weight: 0.5 },
        { facetId: 'energetic', weight: 0.25 },
      ],
    },
    {
      name: 'Black Coffee',
      genreId: 'house',
      spotifyId: '6wMr4zKPrrR0UVz08WtUWc',
      subgenres: [
        { subgenreId: 'house.afro', weight: 1.0 },
        { subgenreId: 'house.deep', weight: 0.5 },
      ],
      facets: [
        { facetId: 'groovy', weight: 1.0 },
        { facetId: 'vocals', weight: 0.5 },
        { facetId: 'melodic', weight: 0.25 },
      ],
    },
    {
      name: 'Carl Craig',
      genreId: 'techno',
      spotifyId: '17dbJyUCrxh4I7iyUrjaHU',
      subgenres: [
        { subgenreId: 'techno.melodic', weight: 1.0 },
        { subgenreId: 'techno.hypnotic', weight: 0.5 },
      ],
      facets: [
        { facetId: 'experimental', weight: 1.0 },
        { facetId: 'classic', weight: 0.5 },
        { facetId: 'melodic', weight: 0.25 },
      ],
    },
    {
      name: 'Chris Liebing',
      genreId: 'techno',
      spotifyId: '21444lX8gpmOX36icLmbFI',
      subgenres: [
        { subgenreId: 'techno.hard', weight: 1.0 },
        { subgenreId: 'techno.hypnotic', weight: 0.5 },
      ],
      facets: [
        { facetId: 'dark', weight: 1.0 },
        { facetId: 'driving', weight: 0.5 },
        { facetId: 'minimal', weight: 0.25 },
      ],
    },
    {
      name: 'Dave Clarke',
      genreId: 'techno',
      spotifyId: '6Fr9aJBxyMOkTFF0b9JZrQ',
      subgenres: [
        { subgenreId: 'techno.hard', weight: 1.0 },
        { subgenreId: 'techno.peak', weight: 0.5 },
      ],
      facets: [
        { facetId: 'dark', weight: 1.0 },
        { facetId: 'driving', weight: 0.5 },
        { facetId: 'classic', weight: 0.25 },
      ],
    },
    {
      name: 'Don Diablo',
      genreId: 'house',
      spotifyId: '1l2ekx5skC4gJH8djERwh1',
      subgenres: [
        { subgenreId: 'house.progressive', weight: 1.0 },
        { subgenreId: 'progressive-house.melodic', weight: 0.5 },
      ],
      facets: [
        { facetId: 'uplifting', weight: 1.0 },
        { facetId: 'anthemic', weight: 0.5 },
        { facetId: 'vocals', weight: 0.25 },
      ],
    },
    {
      name: 'Dubfire',
      genreId: 'techno',
      spotifyId: '3bVYqr2NfmwmL4YJisWhJI',
      subgenres: [
        { subgenreId: 'techno.hypnotic', weight: 1.0 },
        { subgenreId: 'minimal-techno.hypnotic', weight: 0.5 },
      ],
      facets: [
        { facetId: 'dark', weight: 1.0 },
        { facetId: 'minimal', weight: 0.5 },
        { facetId: 'hypnotic', weight: 0.25 },
      ],
    },
    {
      name: 'DVS1',
      genreId: 'techno',
      spotifyId: '2xrOogbM0l6NzOSp4zZ3IP',
      subgenres: [
        { subgenreId: 'techno.hypnotic', weight: 1.0 },
        { subgenreId: 'techno.hard', weight: 0.5 },
      ],
      facets: [
        { facetId: 'dark', weight: 1.0 },
        { facetId: 'hypnotic', weight: 0.5 },
        { facetId: 'minimal', weight: 0.25 },
      ],
    },
    {
      name: 'Enrico Sangiuliano',
      genreId: 'techno',
      spotifyId: '1u7DsNFbakULvxnDGtMm90',
      subgenres: [
        { subgenreId: 'techno.peak', weight: 1.0 },
        { subgenreId: 'techno.melodic', weight: 0.5 },
      ],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'driving', weight: 0.5 },
        { facetId: 'energetic', weight: 0.25 },
      ],
    },
    {
      name: 'I Hate Models',
      genreId: 'techno',
      spotifyId: '0KqSULB80ft2H3aFg6kJmN',
      subgenres: [
        { subgenreId: 'techno.hard', weight: 1.0 },
        { subgenreId: 'techno.melodic', weight: 0.5 },
      ],
      facets: [
        { facetId: 'dark', weight: 1.0 },
        { facetId: 'energetic', weight: 0.5 },
        { facetId: 'emotional', weight: 0.25 },
      ],
    },
    {
      name: 'Ilario Alicante',
      genreId: 'techno',
      spotifyId: '4dCGOzY3HL7dZnQ8XU7DDD',
      subgenres: [
        { subgenreId: 'techno.peak', weight: 1.0 },
        { subgenreId: 'techno.melodic', weight: 0.5 },
      ],
      facets: [
        { facetId: 'groovy', weight: 1.0 },
        { facetId: 'driving', weight: 0.5 },
        { facetId: 'melodic', weight: 0.25 },
      ],
    },
    {
      name: 'Jamie Jones',
      genreId: 'house',
      spotifyId: '4admDxmnri5Zco0xYrJ0ji',
      subgenres: [
        { subgenreId: 'house.tech', weight: 1.0 },
        { subgenreId: 'tech-house.raw', weight: 0.5 },
      ],
      facets: [
        { facetId: 'groovy', weight: 1.0 },
        { facetId: 'vocals', weight: 0.5 },
        { facetId: 'minimal', weight: 0.25 },
      ],
    },
    {
      name: 'Jan Blomqvist',
      genreId: 'techno',
      spotifyId: '5wMlMjOLeJfS5DfxqGfm83',
      subgenres: [
        { subgenreId: 'techno.melodic', weight: 1.0 },
        { subgenreId: 'progressive-house.melodic', weight: 0.5 },
      ],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'vocals', weight: 0.5 },
        { facetId: 'emotional', weight: 0.25 },
      ],
    },
    {
      name: 'Ben Klock',
      genreId: 'techno',
      spotifyId: '1vJHfCreWAS46V8RZ67ojo',
      subgenres: [
        { subgenreId: 'techno.hypnotic', weight: 1.0 },
        { subgenreId: 'techno.hard', weight: 0.5 },
      ],
      facets: [
        { facetId: 'dark', weight: 1.0 },
        { facetId: 'minimal', weight: 0.5 },
        { facetId: 'driving', weight: 0.25 },
      ],
    },
    {
      name: 'Andrea Oliva',
      genreId: 'house',
      spotifyId: '6oqv4rbOMlOZNOUoDFgBSp',
      subgenres: [
        { subgenreId: 'house.progressive', weight: 1.0 },
        { subgenreId: 'house.deep', weight: 0.5 },
      ],
      facets: [
        { facetId: 'groovy', weight: 1.0 },
        { facetId: 'melodic', weight: 0.5 },
        { facetId: 'driving', weight: 0.25 },
      ],
    },
    {
      name: 'Agents of Time',
      genreId: 'techno',
      spotifyId: '6Jbyd4qzEtbFtswZP1o6Ht',
      subgenres: [
        { subgenreId: 'techno.melodic', weight: 1.0 },
        { subgenreId: 'progressive-house.melodic', weight: 0.5 },
      ],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'atmospheric', weight: 0.5 },
        { facetId: 'hypnotic', weight: 0.25 },
      ],
    },
    {
      name: 'Camelphat',
      genreId: 'house',
      spotifyId: '240wlM8vDrf6S4zCyzGj2W',
      subgenres: [
        { subgenreId: 'house.progressive', weight: 1.0 },
        { subgenreId: 'house.tech', weight: 0.5 },
      ],
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'vocals', weight: 0.5 },
        { facetId: 'anthemic', weight: 0.25 },
      ],
    },
    {
      name: 'East End Dubs',
      genreId: 'tech-house',
      spotifyId: '5nw8Cj9x9XXKDuuNhl5mF7',
      subgenres: [
        { subgenreId: 'tech-house.minimal', weight: 1.0 },
        { subgenreId: 'house.tech', weight: 0.5 },
      ],
      facets: [
        { facetId: 'minimal', weight: 1.0 },
        { facetId: 'groovy', weight: 0.5 },
        { facetId: 'rolling', weight: 0.25 },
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
      spotifyId: '5sm0jQ1mq0dusiLtDJ2b4R',
      facets: [
        { facetId: 'melodic', weight: 1.0 },
        { facetId: 'atmospheric', weight: 0.5 },
        { facetId: 'no-vocals', weight: 0.25 },
      ],
    },
    {
      name: 'Solomun',
      genreId: 'house',
      spotifyId: '5wJK4kQAkVGjqM9x46KQOC',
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
      spotifyId: '0QaSiI5TLA4N7mcsdxShDO',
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
      spotifyId: '5TgQ66WuWkoQ2xYxaSTnVP',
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
      spotifyId: '6C0KWmCdqrLU2LzzWBPbOy',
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
  const springFestival = festivals.find(f => f.name.includes('Spring Festival'));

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
    // Newly added ADE events featuring the new artists
    {
      name: 'ADE Techno Icons Night',
      city: 'Amsterdam',
      venue: 'Warehouse Elementenstraat',
      startAt: new Date('2025-10-23T20:00:00Z'),
      endAt: new Date('2025-10-24T05:00:00Z'),
      ticketUrl: 'https://ade.nl/techno-icons',
      lineup: ['Adam Beyer', 'Ben Klock', 'Chris Liebing', 'DVS1'],
      likes: 48,
      latitude: 52.3865,
      longitude: 4.8422,
    },
    {
      name: 'ADE Melodic & Progressive Showcase',
      city: 'Amsterdam',
      venue: 'Paradiso',
      startAt: new Date('2025-10-24T19:00:00Z'),
      endAt: new Date('2025-10-25T04:30:00Z'),
      ticketUrl: 'https://ade.nl/melodic-progressive',
      lineup: ['Innellea', 'Agents of Time', 'Enrico Sangiuliano', 'Guy J'],
      likes: 52,
      latitude: 52.3638,
      longitude: 4.8835,
    },
    {
      name: 'ADE House & Groove Session',
      city: 'Amsterdam',
      venue: 'Shelter',
      startAt: new Date('2025-10-25T18:00:00Z'),
      endAt: new Date('2025-10-26T02:00:00Z'),
      ticketUrl: 'https://ade.nl/house-groove',
      lineup: ['Black Coffee', 'Jamie Jones', 'Camelphat', 'Hot Since 82'],
      likes: 44,
      latitude: 52.3840,
      longitude: 4.9003,
    },
    {
      name: 'ADE Underground Assault',
      city: 'Amsterdam',
      venue: 'Underground Bunker',
      startAt: new Date('2025-10-26T22:00:00Z'),
      endAt: new Date('2025-10-27T07:00:00Z'),
      ticketUrl: 'https://ade.nl/underground-assault',
      lineup: ['I Hate Models', 'Helena Hauff', '999999999', 'Dubfire'],
      likes: 41,
      latitude: 52.3598,
      longitude: 4.8856,
    },
    {
      name: 'ADE Legends & Classics',
      city: 'Amsterdam',
      venue: 'Melkweg',
      startAt: new Date('2025-10-24T21:00:00Z'),
      endAt: new Date('2025-10-25T05:30:00Z'),
      ticketUrl: 'https://ade.nl/legends-classics',
      lineup: ['Carl Craig', 'Dave Clarke', 'Andrea Oliva', 'Apollonia'],
      likes: 46,
      latitude: 52.3635,
      longitude: 4.8811,
    },
    {
      name: 'ADE Fusion Marathon',
      city: 'Amsterdam',
      venue: 'Gashouder',
      startAt: new Date('2025-10-25T14:00:00Z'),
      endAt: new Date('2025-10-25T23:00:00Z'),
      ticketUrl: 'https://ade.nl/fusion-marathon',
      lineup: ['Don Diablo', 'Jan Blomqvist', 'East End Dubs', 'Indira Paganotto', 'Guy Mantzur', 'Ilario Alicante'],
      likes: 50,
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
    
    // Spring Festival Events (September 21-22, 2025 in Graz, Austria)
    {
      name: 'Spring Festival Opening - Electronic Awakening',
      city: 'Graz',
      venue: 'Stadthalle Graz',
      startAt: new Date('2025-09-21T22:00:00Z'),
      endAt: new Date('2025-09-22T05:00:00Z'),
      ticketUrl: 'https://springfestival-graz.at/opening',
      lineup: ['Eric Prydz', 'Solomun', 'Tale of Us'],
      likes: 42,
      latitude: 47.0707,
      longitude: 15.4395,
    },
    {
      name: 'Spring Techno Night',
      city: 'Graz',
      venue: 'Dom im Berg',
      startAt: new Date('2025-09-21T22:00:00Z'),
      endAt: new Date('2025-09-22T06:00:00Z'),
      ticketUrl: 'https://springfestival-graz.at/techno',
      lineup: ['Charlotte de Witte', 'Amelie Lens', 'Stephan Bodzin'],
      likes: 38,
      latitude: 47.0738,
      longitude: 15.4357,
    },
    {
      name: 'Liquid Spring - DnB Sessions',
      city: 'Graz',
      venue: 'Orpheum',
      startAt: new Date('2025-09-22T14:00:00Z'),
      endAt: new Date('2025-09-22T21:00:00Z'),
      ticketUrl: 'https://springfestival-graz.at/dnb',
      lineup: ['Netsky', 'LTJ Bukem'],
      likes: 28,
      latitude: 47.0707,
      longitude: 15.4395,
    },
    {
      name: 'Spring House Garden',
      city: 'Graz',
      venue: 'Stadtpark Open Air',
      startAt: new Date('2025-09-22T10:00:00Z'),
      endAt: new Date('2025-09-22T17:00:00Z'),
      ticketUrl: 'https://springfestival-graz.at/house',
      lineup: ['Fisher', 'Chris Lake'],
      likes: 33,
      latitude: 47.0655,
      longitude: 15.4490,
    },
    {
      name: 'Trance Spring Euphoria',
      city: 'Graz',
      venue: 'Helmut List Halle',
      startAt: new Date('2025-09-22T18:00:00Z'),
      endAt: new Date('2025-09-23T02:00:00Z'),
      ticketUrl: 'https://springfestival-graz.at/trance',
      lineup: ['Armin van Buuren', 'Above & Beyond', 'Vini Vici'],
      likes: 45,
      latitude: 47.0590,
      longitude: 15.4541,
    },
    {
      name: 'Spring Festival Finale - Hard Energy',
      city: 'Graz',
      venue: 'Merkur Arena',
      startAt: new Date('2025-09-22T20:00:00Z'),
      endAt: new Date('2025-09-23T03:00:00Z'),
      ticketUrl: 'https://springfestival-graz.at/finale',
      lineup: ['Headhunterz', 'Radical Redemption'],
      likes: 37,
      latitude: 47.0583,
      longitude: 15.4608,
    },
    {
      name: 'Underground Spring - Neuro DnB',
      city: 'Graz',
      venue: 'Postgarage',
      startAt: new Date('2025-09-22T16:00:00Z'),
      endAt: new Date('2025-09-22T23:00:00Z'),
      ticketUrl: 'https://springfestival-graz.at/underground',
      lineup: ['Sub Focus', 'Noisia'],
      likes: 31,
      latitude: 47.0709,
      longitude: 15.4381,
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
    
    // Determine which festival this event belongs to based on city
    let festivalId = adeFestival?.id; // Default to ADE
    if (eventDataWithoutLineup.city === 'Graz') {
      festivalId = springFestival?.id;
    }
    
    const event = await prisma.event.create({
      data: {
        ...eventDataWithoutLineup,
        festivalId: festivalId,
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

/* async function createComments(events: any[], users: any[]) {
  // Find Spring Festival events (events in Graz)
  const springEvents = events.filter(e => e.city === 'Graz');
  const adeEvents = events.filter(e => e.city === 'Amsterdam');
  
  const commentData = [
    // ADE Comments
    { eventId: adeEvents[0]?.id, userId: users[0].id, comment: 'Stimmung brilliant' },
    { eventId: adeEvents[0]?.id, userId: users[1].id, comment: 'Musik ist unglaublich' },
    { eventId: adeEvents[0]?.id, userId: users[2].id, comment: 'Beste Location' },
    { eventId: adeEvents[1]?.id, userId: users[3].id, comment: 'Hammer Lineup!' },
    { eventId: adeEvents[1]?.id, userId: users[0].id, comment: 'Sound war perfekt' },
    { eventId: adeEvents[2]?.id, userId: users[1].id, comment: 'Krasse Atmosphäre' },
    { eventId: adeEvents[2]?.id, userId: users[2].id, comment: 'Bass war so heftig' },
    { eventId: adeEvents[3]?.id, userId: users[3].id, comment: 'Melodien waren göttlich' },
    { eventId: adeEvents[3]?.id, userId: users[0].id, comment: 'Progressive at its best' },
    { eventId: adeEvents[4]?.id, userId: users[1].id, comment: 'Trance Vibes pur' },
    { eventId: adeEvents[4]?.id, userId: users[2].id, comment: 'Emotionale Reise' },
    { eventId: adeEvents[5]?.id, userId: users[3].id, comment: 'Hard Dance Wahnsinn' },
    
    // Spring Festival Comments
    { eventId: springEvents[0]?.id, userId: users[0].id, comment: 'Frühlingsgefühle pur!' },
    { eventId: springEvents[0]?.id, userId: users[1].id, comment: 'Graz ist perfekt für Electronic Music' },
    { eventId: springEvents[1]?.id, userId: users[2].id, comment: 'Dom im Berg hat incredible Akustik' },
    { eventId: springEvents[1]?.id, userId: users[3].id, comment: 'Techno in den Bergen - einmalig!' },
    { eventId: springEvents[2]?.id, userId: users[0].id, comment: 'Liquid DnB passt perfekt zum Frühling' },
    { eventId: springEvents[2]?.id, userId: users[1].id, comment: 'Netsky war phenomenal' },
    { eventId: springEvents[3]?.id, userId: users[2].id, comment: 'Open Air House im Stadtpark - genial!' },
    { eventId: springEvents[3]?.id, userId: users[3].id, comment: 'Fisher hat den Park zum Beben gebracht' },
    { eventId: springEvents[4]?.id, userId: users[0].id, comment: 'Trance Euphoria - name says it all' },
    { eventId: springEvents[4]?.id, userId: users[1].id, comment: 'Armin van Buuren in Graz - Traum erfüllt' },
    { eventId: springEvents[5]?.id, userId: users[2].id, comment: 'Hard Energy Finale war brutal gut' },
    { eventId: springEvents[6]?.id, userId: users[3].id, comment: 'Underground Vibes in der Postgarage' },
  ];
  const comments: any[] = [];
  for (const commentInfo of commentData) {
    // Only create comment if eventId exists
    if (commentInfo.eventId) {
      const comment = await prisma.eventComment.create({
        data: commentInfo,
      });
      comments.push(comment);
    }
  }
  return comments;
} */

async function createETA(events: any[], users: any[]) {
  // Find Spring Festival events (events in Graz) and ADE events
  const springEvents = events.filter(e => e.city === 'Graz');
  const adeEvents = events.filter(e => e.city === 'Amsterdam');
  
  const etaData = [
    // ADE ETAs
    { userId: users[0].id, eventId: adeEvents[0]?.id, estimatedMinutes: 20, transportMode: 'public_transport', createdAt: new Date(), lastUpdated: new Date() },
    { userId: users[1].id, eventId: adeEvents[1]?.id, estimatedMinutes: 30, transportMode: 'public_transport', createdAt: new Date(), lastUpdated: new Date() },
    { userId: users[2].id, eventId: adeEvents[2]?.id, estimatedMinutes: 40, transportMode: 'public_transport', createdAt: new Date(), lastUpdated: new Date() },
    
    // Spring Festival ETAs
    { userId: users[0].id, eventId: springEvents[0]?.id, estimatedMinutes: 15, transportMode: 'public_transport', createdAt: new Date(), lastUpdated: new Date() },
    { userId: users[1].id, eventId: springEvents[1]?.id, estimatedMinutes: 25, transportMode: 'walking', createdAt: new Date(), lastUpdated: new Date() },
    { userId: users[2].id, eventId: springEvents[2]?.id, estimatedMinutes: 18, transportMode: 'public_transport', createdAt: new Date(), lastUpdated: new Date() },
    { userId: users[3].id, eventId: springEvents[3]?.id, estimatedMinutes: 12, transportMode: 'walking', createdAt: new Date(), lastUpdated: new Date() },
    { userId: users[0].id, eventId: springEvents[4]?.id, estimatedMinutes: 22, transportMode: 'public_transport', createdAt: new Date(), lastUpdated: new Date() },
    { userId: users[1].id, eventId: springEvents[5]?.id, estimatedMinutes: 35, transportMode: 'public_transport', createdAt: new Date(), lastUpdated: new Date() },
  ];
  const etas: any[] = [];
  for (const etaInfo of etaData) {
    // Only create ETA if eventId exists
    if (etaInfo.eventId) {
      const eta = await prisma.eTA.create({
        data: etaInfo,
      });
      etas.push(eta);
    }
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
    // Original tracks
    { artistName: 'Mau P', title: 'Hyperlight', source: 'soundcloud', previewUrl: 'https://soundcloud.com/forss/flickermood', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/293&color=%23ff5500&auto_play=false&hide_related=false&show_comments=true&show_user=true&show_reposts=false&show_teaser=true"></iframe>' },
    { artistName: 'Hard Prism', title: 'Voltage Rush', source: 'spotify', previewUrl: null },
    { artistName: 'DNB Ghost', title: 'Submerge', source: 'soundcloud', previewUrl: 'https://soundcloud.com/bonobo/kiara', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/2967&color=%23ff5500&auto_play=false&hide_related=false&show_comments=true&show_user=true&show_reposts=false&show_teaser=true"></iframe>' },
    { artistName: 'Synth Wave', title: 'Neon Dreams', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/sample1.mp3' },
    { artistName: 'Beat Machine', title: 'Digital Storm', source: 'soundcloud', previewUrl: 'https://soundcloud.com/odesza/say-my-name-feat-zyra' },
    
    // Tracks for Spring Festival artists
    { artistName: 'Armin van Buuren', title: 'In and out of Love', source: 'youtube', videoId: 'vFm8hAk6iPM', channelId: 'UCuAXFkgsw1L7xaCfnd5JJOw', channelName: 'Armin Van Buuren', thumbnailUrl: 'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg', videoDuration: 420 },
    { artistName: 'Armin van Buuren', title: 'Spring Festival Anthem', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/armin-spring.mp3' },
    { artistName: 'Tale Of Us', title: 'Monument', source: 'youtube', videoId: 'M7lc1UVf-VE', channelId: 'UCWcHjkpkgNh8z5B7FJiFB0g', channelName: 'Tale Of Us', thumbnailUrl: 'https://img.youtube.com/vi/M7lc1UVf-VE/maxresdefault.jpg', videoDuration: 380 },
    { artistName: 'Tale Of Us', title: 'Graz Sessions', source: 'soundcloud', previewUrl: 'https://soundcloud.com/taleofus/graz-sessions', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/tale-graz&color=%23ff5500&auto_play=false"></iframe>' },
    { artistName: 'Amelie Lens', title: 'Higher', source: 'youtube', videoId: 'jNQXAC9IVRw', channelId: 'UCmSynKP6bHN4xIC8czaRcAA', channelName: 'Amelie Lens', thumbnailUrl: 'https://img.youtube.com/vi/jNQXAC9IVRw/maxresdefault.jpg', videoDuration: 360 },
    { artistName: 'Charlotte de Witte', title: 'Spring Techno', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/charlotte-spring.mp3' },
    { artistName: 'Eric Prydz', title: 'Alpine Progressive', source: 'youtube', videoId: 'prydzAlpine', channelId: 'EricPrydzOfficial', channelName: 'Eric Prydz', thumbnailUrl: 'https://img.youtube.com/vi/prydzAlpine/maxresdefault.jpg', videoDuration: 540 },
    { artistName: 'Solomun', title: 'Graz Garden', source: 'soundcloud', previewUrl: 'https://soundcloud.com/solomun/graz-garden', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/solomun-graz&color=%23ff5500&auto_play=false"></iframe>' },
    { artistName: 'Fisher', title: 'Spring House Vibes', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/fisher-spring.mp3' },
    { artistName: 'Chris Lake', title: 'Stadtpark Sessions', source: 'youtube', videoId: 'chrisStadtpark', channelId: 'ChrisLakeOfficial', channelName: 'Chris Lake', thumbnailUrl: 'https://img.youtube.com/vi/chrisStadtpark/maxresdefault.jpg', videoDuration: 320 },
    { artistName: 'Netsky', title: 'Liquid Spring', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/netsky-liquid.mp3' },
    { artistName: 'Above & Beyond', title: 'Alpine Trance', source: 'youtube', videoId: 'aboveAlpine', channelId: 'AboveAndBeyond', channelName: 'Above & Beyond', thumbnailUrl: 'https://img.youtube.com/vi/aboveAlpine/maxresdefault.jpg', videoDuration: 450 },
    { artistName: 'Headhunterz', title: 'Spring Energy', source: 'soundcloud', previewUrl: 'https://soundcloud.com/headhunterz/spring-energy', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/headhunterz-spring&color=%23ff5500&auto_play=false"></iframe>' },
    
    // Tracks for newly added ADE artists
    { artistName: 'Adam Beyer', title: 'Teach Me', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/adam-beyer-teach-me.mp3' },
    { artistName: 'Adam Beyer', title: 'Your Mind', source: 'youtube', videoId: 'adamBeyerYourMind', channelId: 'AdamBeyerOfficial', channelName: 'Adam Beyer', thumbnailUrl: 'https://img.youtube.com/vi/adamBeyerYourMind/maxresdefault.jpg', videoDuration: 390 },
    { artistName: 'Black Coffee', title: 'Drive', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/black-coffee-drive.mp3' },
    { artistName: 'Black Coffee', title: 'Superman', source: 'youtube', videoId: 'blackCoffeeSuperman', channelId: 'BlackCoffeeOfficial', channelName: 'Black Coffee', thumbnailUrl: 'https://img.youtube.com/vi/blackCoffeeSuperman/maxresdefault.jpg', videoDuration: 420 },
    { artistName: 'Carl Craig', title: 'At Les', source: 'soundcloud', previewUrl: 'https://soundcloud.com/carl-craig/at-les', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/carl-craig-at-les&color=%23ff5500&auto_play=false"></iframe>' },
    { artistName: 'Carl Craig', title: 'Science Fiction', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/carl-craig-science-fiction.mp3' },
    { artistName: 'Chris Liebing', title: 'Burn Slow', source: 'youtube', videoId: 'chrisLiebingBurnSlow', channelId: 'ChrisLiebingOfficial', channelName: 'Chris Liebing', thumbnailUrl: 'https://img.youtube.com/vi/chrisLiebingBurnSlow/maxresdefault.jpg', videoDuration: 360 },
    { artistName: 'Chris Liebing', title: 'American Madness', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/chris-liebing-american-madness.mp3' },
    { artistName: 'Dave Clarke', title: 'Red Three', source: 'soundcloud', previewUrl: 'https://soundcloud.com/dave-clarke/red-three', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/dave-clarke-red-three&color=%23ff5500&auto_play=false"></iframe>' },
    { artistName: 'Dave Clarke', title: 'Protective Custody', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/dave-clarke-protective-custody.mp3' },
    { artistName: 'Don Diablo', title: 'Survive', source: 'youtube', videoId: 'donDiabloSurvive', channelId: 'DonDiabloOfficial', channelName: 'Don Diablo', thumbnailUrl: 'https://img.youtube.com/vi/donDiabloSurvive/maxresdefault.jpg', videoDuration: 200 },
    { artistName: 'Don Diablo', title: 'Chemicals', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/don-diablo-chemicals.mp3' },
    { artistName: 'Dubfire', title: 'Roadkill', source: 'soundcloud', previewUrl: 'https://soundcloud.com/dubfire/roadkill', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/dubfire-roadkill&color=%23ff5500&auto_play=false"></iframe>' },
    { artistName: 'Dubfire', title: 'Ribcage', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/dubfire-ribcage.mp3' },
    { artistName: 'DVS1', title: 'Transition', source: 'youtube', videoId: 'dvs1Transition', channelId: 'DVS1Official', channelName: 'DVS1', thumbnailUrl: 'https://img.youtube.com/vi/dvs1Transition/maxresdefault.jpg', videoDuration: 480 },
    { artistName: 'DVS1', title: 'Black Russian', source: 'soundcloud', previewUrl: 'https://soundcloud.com/dvs1/black-russian', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/dvs1-black-russian&color=%23ff5500&auto_play=false"></iframe>' },
    { artistName: 'Enrico Sangiuliano', title: 'Astral Projection', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/enrico-sangiuliano-astral-projection.mp3' },
    { artistName: 'Enrico Sangiuliano', title: 'Moon Rocks', source: 'youtube', videoId: 'enricoSangiulianoMoonRocks', channelId: 'EnricoSangiulianoOfficial', channelName: 'Enrico Sangiuliano', thumbnailUrl: 'https://img.youtube.com/vi/enricoSangiulianoMoonRocks/maxresdefault.jpg', videoDuration: 390 },
    { artistName: 'I Hate Models', title: 'Warehouse Memories', source: 'soundcloud', previewUrl: 'https://soundcloud.com/ihatemodels/warehouse-memories', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/ihatemodels-warehouse-memories&color=%23ff5500&auto_play=false"></iframe>' },
    { artistName: 'I Hate Models', title: 'Daydream', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/i-hate-models-daydream.mp3' },
    { artistName: 'Ilario Alicante', title: 'Vacaciones en Chile', source: 'youtube', videoId: 'ilarioAlicanteVacaciones', channelId: 'IlarioAlicanteOfficial', channelName: 'Ilario Alicante', thumbnailUrl: 'https://img.youtube.com/vi/ilarioAlicanteVacaciones/maxresdefault.jpg', videoDuration: 360 },
    { artistName: 'Ilario Alicante', title: 'Groove Theorem', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/ilario-alicante-groove-theorem.mp3' },
    { artistName: 'Jamie Jones', title: 'Hungry For The Power', source: 'soundcloud', previewUrl: 'https://soundcloud.com/jamie-jones/hungry-for-the-power', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/jamie-jones-hungry-for-the-power&color=%23ff5500&auto_play=false"></iframe>' },
    { artistName: 'Jamie Jones', title: 'Summertime', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/jamie-jones-summertime.mp3' },
    { artistName: 'Jan Blomqvist', title: 'More', source: 'youtube', videoId: 'janBlomqvistMore', channelId: 'JanBlomqvistOfficial', channelName: 'Jan Blomqvist', thumbnailUrl: 'https://img.youtube.com/vi/janBlomqvistMore/maxresdefault.jpg', videoDuration: 260 },
    { artistName: 'Jan Blomqvist', title: 'Dancing People Are Never Wrong', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/jan-blomqvist-dancing-people.mp3' },
    { artistName: 'Ben Klock', title: 'Subzero', source: 'soundcloud', previewUrl: 'https://soundcloud.com/ben-klock/subzero', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/ben-klock-subzero&color=%23ff5500&auto_play=false"></iframe>' },
    { artistName: 'Ben Klock', title: 'Before One', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/ben-klock-before-one.mp3' },
    { artistName: 'Andrea Oliva', title: 'Polunga', source: 'youtube', videoId: 'andreaOlivaPolunga', channelId: 'AndreaOlivaOfficial', channelName: 'Andrea Oliva', thumbnailUrl: 'https://img.youtube.com/vi/andreaOlivaPolunga/maxresdefault.jpg', videoDuration: 400 },
    { artistName: 'Andrea Oliva', title: 'Redemption', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/andrea-oliva-redemption.mp3' },
    { artistName: 'Agents of Time', title: 'Paradigm', source: 'soundcloud', previewUrl: 'https://soundcloud.com/agents-of-time/paradigm', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/agents-of-time-paradigm&color=%23ff5500&auto_play=false"></iframe>' },
    { artistName: 'Agents of Time', title: 'Wasted', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/agents-of-time-wasted.mp3' },
    { artistName: 'Camelphat', title: 'Cola', source: 'youtube', videoId: 'camelphatCola', channelId: 'CamelphatOfficial', channelName: 'Camelphat', thumbnailUrl: 'https://img.youtube.com/vi/camelphatCola/maxresdefault.jpg', videoDuration: 320 },
    { artistName: 'Camelphat', title: 'Breathe', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/camelphat-breathe.mp3' },
    { artistName: 'Apollonia', title: 'Tour à Tour', source: 'soundcloud', previewUrl: 'https://soundcloud.com/apollonia/tour-a-tour', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/apollonia-tour-a-tour&color=%23ff5500&auto_play=false"></iframe>' },
    { artistName: 'Apollonia', title: 'Mouche Toi', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/apollonia-mouche-toi.mp3' },
    { artistName: 'East End Dubs', title: 'If Ur Reading This', source: 'youtube', videoId: 'eastEndDubsIfUrReading', channelId: 'EastEndDubsOfficial', channelName: 'East End Dubs', thumbnailUrl: 'https://img.youtube.com/vi/eastEndDubsIfUrReading/maxresdefault.jpg', videoDuration: 350 },
    { artistName: 'East End Dubs', title: 'Peckham Soul', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/east-end-dubs-peckham-soul.mp3' },
    { artistName: 'Eats Everything', title: 'Dancing (Again!)', source: 'soundcloud', previewUrl: 'https://soundcloud.com/eats-everything/dancing-again', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/eats-everything-dancing-again&color=%23ff5500&auto_play=false"></iframe>' },
    { artistName: 'Eats Everything', title: 'Space Raiders', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/eats-everything-space-raiders.mp3' },
    { artistName: 'Hot Since 82', title: 'Buggin', source: 'youtube', videoId: 'hotSince82Buggin', channelId: 'HotSince82Official', channelName: 'Hot Since 82', thumbnailUrl: 'https://img.youtube.com/vi/hotSince82Buggin/maxresdefault.jpg', videoDuration: 380 },
    { artistName: 'Hot Since 82', title: 'Stronger', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/hot-since-82-stronger.mp3' },
    { artistName: 'Helena Hauff', title: 'Qualm', source: 'soundcloud', previewUrl: 'https://soundcloud.com/helena-hauff/qualm', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/helena-hauff-qualm&color=%23ff5500&auto_play=false"></iframe>' },
    { artistName: 'Helena Hauff', title: 'Steel', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/helena-hauff-steel.mp3' },
    { artistName: 'Guy J', title: 'Lamur', source: 'youtube', videoId: 'guyJLamur', channelId: 'GuyJOfficial', channelName: 'Guy J', thumbnailUrl: 'https://img.youtube.com/vi/guyJLamur/maxresdefault.jpg', videoDuration: 450 },
    { artistName: 'Guy J', title: 'Her', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/guy-j-her.mp3' },
    { artistName: 'Guy Mantzur', title: 'Moments Of Clarity', source: 'soundcloud', previewUrl: 'https://soundcloud.com/guy-mantzur/moments-of-clarity', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/guy-mantzur-moments-of-clarity&color=%23ff5500&auto_play=false"></iframe>' },
    { artistName: 'Guy Mantzur', title: 'Epika', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/guy-mantzur-epika.mp3' },
    { artistName: 'Indira Paganotto', title: 'Techno', source: 'youtube', videoId: 'indiraPaganottoTechno', channelId: 'IndiraPaganottoOfficial', channelName: 'Indira Paganotto', thumbnailUrl: 'https://img.youtube.com/vi/indiraPaganottoTechno/maxresdefault.jpg', videoDuration: 340 },
    { artistName: 'Indira Paganotto', title: 'Rave', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/indira-paganotto-rave.mp3' },
    { artistName: 'Innellea', title: 'Vigilans', source: 'soundcloud', previewUrl: 'https://soundcloud.com/innellea/vigilans', embedHtml: '<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/innellea-vigilans&color=%23ff5500&auto_play=false"></iframe>' },
    { artistName: 'Innellea', title: 'Hyena', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/innellea-hyena.mp3' },
    { artistName: '999999999', title: 'This Reality', source: 'youtube', videoId: 'nineNinesThisReality', channelId: 'NineNinesOfficial', channelName: '999999999', thumbnailUrl: 'https://img.youtube.com/vi/nineNinesThisReality/maxresdefault.jpg', videoDuration: 420 },
    { artistName: '999999999', title: 'Acid Storm', source: 'spotify', previewUrl: 'https://p.scdn.co/mp3-preview/999999999-acid-storm.mp3' },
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
