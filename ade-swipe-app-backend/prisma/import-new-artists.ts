import { PrismaClient } from '@prisma/client';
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
  const filePath = path.join(__dirname, 'seed-data/event_artists.json');
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data);
}

function loadArtistGenres(): ArtistGenresData {
  const filePath = path.join(__dirname, 'seed-data/artists_genres.json');
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data);
}

function loadSpotifyArtists(): SpotifyArtistData[] {
  const filePath = path.join(__dirname, 'seed-data/artists_with_spotify_all.json');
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

// Helper function to normalize artist names for better matching
function normalizeArtistName(name: string): string {
  return name
    // Remove leading dots
    .replace(/^\.+/, '')
    // Remove all parentheses and their contents (labels, roles, descriptions, country codes, etc.)
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    // Remove extra whitespace
    .trim()
    // Convert to lowercase for case-insensitive matching
    .toLowerCase();
}

async function importAllData() {
  console.log('🎵 Starting complete data import/update for production...');

  // Note: We no longer delete user data (feedback, recommendations, ETAs)
  // Artists and Events will be upserted to preserve user interactions
  console.log('🔄 Starting upsert mode (preserving user data)...');

  // Recreate taxonomy from genreMapping
  console.log('🗑️  Clearing existing genres, subgenres, and facets...');
  await prisma.facet.deleteMany();
  await prisma.subGenre.deleteMany();
  await prisma.genre.deleteMany();

  console.log('🏗️  Extracting taxonomy from genreMapping...');
  const { genres, subgenres, facets } = await createTaxonomyFromMapping();
  console.log(`✅ Created ${Object.keys(genres).length} genres, ${Object.keys(subgenres).length} subgenres, ${Object.keys(facets).length} facets`);

  const festivals = await prisma.festival.findMany();

  const genreMap = genres;
  const subgenreMap = subgenres;
  const facetMap = facets;

  // Load JSON data
  console.log('📥 Loading data from JSON files...');
  const eventArtistsData = loadEventArtists();
  const artistGenresData = loadArtistGenres();
  const spotifyArtists = loadSpotifyArtists();
  console.log(`✅ Loaded ${Object.keys(eventArtistsData).length} events, ${Object.keys(artistGenresData).length} artists, ${spotifyArtists.length} Spotify records`);

  // Import artists from JSON data
  const importedArtists = await createArtistsFromJson(artistGenresData, spotifyArtists, genreMap, subgenreMap, facetMap);
  console.log(`✅ Created ${importedArtists.length} artists from JSON`);

  // Import events from JSON data
  const importedEvents = await createEventsFromJson(eventArtistsData, importedArtists, festivals);
  console.log(`✅ Created ${importedEvents.length} events from JSON`);

  console.log(`\n🎉 Import completed!`);
  console.log(`👤 Artists: ${importedArtists.length} created`);
  console.log(`🎪 Events: ${importedEvents.length} created`);

  await prisma.$disconnect();
}

async function createArtistsFromJson(
  artistGenresData: ArtistGenresData,
  spotifyArtists: SpotifyArtistData[],
  genreMap: any,
  subgenreMap: any,
  facetMap: any
) {
  const artists: any[] = [];
  let createdCount = 0;
  let updatedCount = 0;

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

        if (mapping.subGenre && subgenreMap[mapping.subGenre]) {
          const existing = subgenreTags.find(sg => sg.subgenreId === mapping.subGenre);
          if (!existing) {
            subgenreTags.push({ subgenreId: mapping.subGenre, weight: 1.0 });
          }
        }

        for (const facetId of mapping.facets) {
          if (facetMap[facetId]) {
            facetTags.set(facetId, (facetTags.get(facetId) || 0) + 0.5);
          }
        }
      }
    }

    // Pick the first genre as primary (or default to 'techno' if none found)
    const primaryGenreId = Array.from(genreTags)[0] || 'techno';

    // Validate that primary genre exists
    if (!genreMap[primaryGenreId]) {
      console.warn(`⚠️  Genre ${primaryGenreId} not found for ${artistName} - skipping`);
      continue;
    }

    // Convert facet map to array
    const facetArray = Array.from(facetTags.entries()).map(([facetId, weight]) => ({
      facetId,
      weight: Math.min(weight, 1.0),
    }));

    // Look up Spotify data for this artist
    const normalizedName = normalizeArtistName(artistName);
    const spotifyData = spotifyMap.get(normalizedName);

    try {
      // Try to find existing artist by name (case-insensitive)
      const existingArtist = await prisma.artist.findFirst({
        where: {
          name: {
            equals: artistName,
            mode: 'insensitive',
          },
        },
      });

      let artist;

      if (existingArtist) {
        // Update existing artist - delete old subgenres/facets first
        await prisma.artistSubgenre.deleteMany({
          where: { artistId: existingArtist.id },
        });
        await prisma.artistFacet.deleteMany({
          where: { artistId: existingArtist.id },
        });

        artist = await prisma.artist.update({
          where: { id: existingArtist.id },
          data: {
            name: artistName, // Update in case of case differences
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

        updatedCount++;
        console.log(`🔄 Updated ${artist.name}`);
      } else {
        // Create new artist
        artist = await prisma.artist.create({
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

        createdCount++;
        console.log(`✅ Created ${artist.name}`);
      }

      artists.push(artist);
    } catch (error) {
      console.error(`❌ Failed to upsert ${artistName}:`, error);
    }
  }

  const withSpotify = artists.filter(a => a.spotifyId).length;
  console.log(`   📊 ${withSpotify}/${artists.length} artists have Spotify IDs (${(withSpotify/artists.length*100).toFixed(1)}%)`);
  console.log(`   ✨ Created: ${createdCount}, Updated: ${updatedCount}`);

  return artists;
}

async function createTaxonomyFromMapping() {
  // Extract unique genres, subgenres, and facets from genreMapping
  const genreSet = new Set<string>();
  const subgenreMap = new Map<string, string>(); // subgenreId -> genreId
  const facetSet = new Set<string>();

  for (const mapping of Object.values(genreMapping)) {
    genreSet.add(mapping.mainGenre);
    if (mapping.subGenre) {
      const genreId = mapping.subGenre.split('.')[0];
      subgenreMap.set(mapping.subGenre, genreId);
    }
    for (const facet of mapping.facets) {
      facetSet.add(facet);
    }
  }

  // Create genre labels
  const genreLabels: Record<string, string> = {
    'techno': 'Techno',
    'house': 'House',
    'trance': 'Trance',
    'hard': 'Hard Dance',
    'dnb': 'Drum & Bass',
    'progressive-house': 'Progressive House',
    'deep-house': 'Deep House',
    'tech-house': 'Tech House',
    'acid-techno': 'Acid Techno',
    'electro': 'Electro',
    'ambient': 'Ambient',
    'breakbeat': 'Breakbeat',
  };

  // Create subgenre labels
  const subgenreLabels: Record<string, string> = {
    'techno.hypnotic': 'Hypnotic Techno',
    'techno.hard': 'Hard Techno',
    'techno.melodic': 'Melodic Techno',
    'house.deep': 'Deep House',
    'house.afro': 'Afro House',
    'tech-house.raw': 'Raw Tech House',
    'deep-house.soulful': 'Soulful Deep House',
    'deep-house.afro': 'Afro Deep House',
    'progressive-house.melodic': 'Melodic Progressive',
    'acid-techno.classic': 'Classic Acid',
    'hard.euphoric': 'Euphoric Hardstyle',
    'hard.hardcore': 'Hardcore',
    'dnb.liquid': 'Liquid Drum & Bass',
    'dnb.neuro': 'Neurofunk',
    'trance.progressive': 'Progressive Trance',
    'trance.uplifting': 'Uplifting Trance',
    'trance.psy': 'Psychedelic Trance',
    'electro.classic': 'Classic Electro',
    'ambient.organic': 'Organic Ambient',
    'breakbeat.jungle': 'Jungle',
  };

  // Create facet labels
  const facetLabels: Record<string, string> = {
    'driving': 'Driving',
    'dark': 'Dark',
    'minimal': 'Minimal',
    'hypnotic': 'Hypnotic',
    'atmospheric': 'Atmospheric',
    'energetic': 'Energetic',
    'melodic': 'Melodic',
    'classic': 'Classic',
    'groovy': 'Groovy',
    'experimental': 'Experimental',
    'uplifting': 'Uplifting',
    'anthemic': 'Anthemic',
    'rolling': 'Rolling',
    'progressive': 'Progressive',
  };

  // Create genres
  const genres: Record<string, any> = {};
  for (const genreId of Array.from(genreSet)) {
    genres[genreId] = await prisma.genre.create({
      data: {
        id: genreId,
        label: genreLabels[genreId] || genreId,
      },
    });
  }

  // Create subgenres
  const subgenres: Record<string, any> = {};
  for (const [subgenreId, genreId] of subgenreMap.entries()) {
    subgenres[subgenreId] = await prisma.subGenre.create({
      data: {
        id: subgenreId,
        genreId: genreId,
        label: subgenreLabels[subgenreId] || subgenreId,
      },
    });
  }

  // Create facets
  const facets: Record<string, any> = {};
  for (const facetId of Array.from(facetSet)) {
    facets[facetId] = await prisma.facet.create({
      data: {
        id: facetId,
        label: facetLabels[facetId] || facetId,
      },
    });
  }

  return { genres, subgenres, facets };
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
  let createdCount = 0;
  let updatedCount = 0;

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

    // Remove duplicate artist name from lineupData
    const seenArtistIds = new Set<string>();
    const uniqueLineupData = lineupData.filter(entry => {
      if (seenArtistIds.has(entry.artistId)) {
        return false;
      } else {
        seenArtistIds.add(entry.artistId);
        return true;
      }
    });

    try {
      // Try to find existing event by name and festival
      const existingEvent = await prisma.event.findFirst({
        where: {
          name: {
            equals: eventData.event_title,
            mode: 'insensitive',
          },
          festivalId: adeFestival.id,
        },
      });

      let event;

      if (existingEvent) {
        // Update existing event - delete old lineup first
        await prisma.lineup.deleteMany({
          where: { eventId: existingEvent.id },
        });
        await prisma.eventFacet.deleteMany({
          where: { eventId: existingEvent.id },
        });
        await prisma.eventGenre.deleteMany({
          where: { eventId: existingEvent.id },
        });

        event = await prisma.event.update({
          where: { id: existingEvent.id },
          data: {
            name: eventData.event_title,
            city: 'Amsterdam',
            venue: 'TBA', // Venue info not in JSON
            startAt: adeFestival.startDate, // TODO korrigiere!!!
            endAt: new Date(adeFestival.startDate.getTime() + 6 * 60 * 60 * 1000), // TODO korrigiere!!!
            ticketUrl: eventData.event_url,
            lineup: {
              create: uniqueLineupData,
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

        updatedCount++;
        console.log(`🔄 Updated event ${event.name}`);
      } else {
        // Create new event
        event = await prisma.event.create({
          data: {
            name: eventData.event_title,
            city: 'Amsterdam',
            venue: 'TBA', // Venue info not in JSON
            startAt: adeFestival.startDate, // TODO korrigiere!!!
            endAt: new Date(adeFestival.startDate.getTime() + 6 * 60 * 60 * 1000), // TODO korrigiere!!!
            ticketUrl: eventData.event_url,
            //latitude: defaultLatitude,
            //longitude: defaultLongitude,
            likes: 0,
            festivalId: adeFestival.id,
            lineup: {
              create: uniqueLineupData,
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

        createdCount++;
        console.log(`✅ Created event ${event.name}`);
      }

      events.push(event);
    } catch (error) {
      console.error(`❌ Failed to upsert event ${eventData.event_title}:`, error);
    }
  }

  console.log(`   ✨ Events - Created: ${createdCount}, Updated: ${updatedCount}`);

  return events;
}

// Run the import
importAllData()
  .catch((error) => {
    console.error('Import failed:', error);
    process.exit(1);
  });
