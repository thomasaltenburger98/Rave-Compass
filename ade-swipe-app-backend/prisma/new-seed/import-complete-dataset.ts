import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

const prisma = new PrismaClient();

// ========== DATABASE BACKUP ==========

async function backupDatabase() {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0] + '_' +
                      new Date().toISOString().replace(/[:.]/g, '-').split('T')[1].substring(0, 8);
    const backupPath = path.join(__dirname, `backup_complete_${timestamp}.sql`);

    console.log('📦 Creating complete database backup...');
    console.log(`   Backup file: ${backupPath}`);

    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error('DATABASE_URL environment variable not set');
    }

    // Parse DATABASE_URL to extract connection details
    const url = new URL(databaseUrl);
    const user = url.username;
    const password = url.password;
    const host = url.hostname;
    const port = url.port || '5432';
    const database = url.pathname.substring(1); // Remove leading '/'

    // Set PGPASSWORD environment variable for non-interactive backup
    const env = { ...process.env, PGPASSWORD: password };

    // Run pg_dump
    execSync(
      `pg_dump -h ${host} -p ${port} -U ${user} -d ${database} -F p -f "${backupPath}"`,
      { env, stdio: 'pipe' }
    );

    // Verify backup file was created and has content
    if (!fs.existsSync(backupPath)) {
      throw new Error('Backup file was not created');
    }

    const stats = fs.statSync(backupPath);
    if (stats.size === 0) {
      throw new Error('Backup file is empty');
    }

    console.log(`✅ Database backup successful (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
    console.log(`   To restore: psql -h ${host} -p ${port} -U ${user} -d ${database} < ${backupPath}\n`);

    return backupPath;
  } catch (error) {
    console.error('❌ Database backup failed!');
    console.error('   Error:', error instanceof Error ? error.message : String(error));
    console.error('\n⚠️  ABORTING IMPORT - No database changes will be made\n');
    throw error;
  }
}

// ========== INTERFACES ==========

interface EventUrlData {
  url: string;
  title: string;
  date: string;
  time: string;
  location: string;
  dateEnd?: string;
  timeEnd?: string;
  venue?: string;
  address?: string;
}

interface EventUrlsJson {
  [eventId: string]: EventUrlData;
}

interface EventArtistEntry {
  artist_id: string;
  artist_name: string;
  artist_url: string;
}

interface EventArtistsData {
  event_title: string;
  event_url: string;
  artists: EventArtistEntry[];
}

interface EventArtistsJson {
  [eventId: string]: EventArtistsData;
}

interface ArtistData {
  id: string;
  name: string;
  url: string;
  spotifyURL: string | null;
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

// ========== GENRE MAPPING (from import-new-artists.ts) ==========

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
  'jazz house': { mainGenre: 'house', facets: ['groovy', 'melodic'] },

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
  'gnawa': { mainGenre: 'ambient', facets: ['atmospheric', 'experimental'] },

  // Other
  'bounce': { mainGenre: 'house', facets: ['energetic', 'groovy'] },
  'melbourne bounce': { mainGenre: 'house', facets: ['energetic', 'driving'] },
  'freestyle': { mainGenre: 'house', facets: ['groovy', 'classic'] },
  'chillstep': { mainGenre: 'ambient', facets: ['atmospheric', 'melodic'] },
  'electro corridos': { mainGenre: 'house', facets: ['experimental', 'groovy'] },
  'epadunk': { mainGenre: 'house', facets: ['groovy', 'energetic'] },
  'private school piano': { mainGenre: 'ambient', facets: ['melodic', 'atmospheric'] },
};

// ========== HELPER FUNCTIONS ==========

function cleanArtistName(name: string): string {
  // Remove everything in parentheses (country, role, etc.)
  let cleaned = name.replace(/\s*\([^)]*\)/g, '');
  // Remove leading dots and spaces (e.g. ".VRIL" -> "VRIL")
  cleaned = cleaned.replace(/^\.+/, '');
  // Remove excessive whitespace
  cleaned = cleaned.split(/\s+/).join(' ').trim();
  return cleaned;
}

function normalizeArtistName(name: string): string {
  return cleanArtistName(name).toLowerCase();
}

function parseEventDateTime(date: string, time: string): Date | null {
  try {
    const dateMatch = date.match(/(\w+),\s+(\w+)\s+(\d+)/);
    if (!dateMatch) return null;

    const [, , monthStr, dayStr] = dateMatch;
    const year = 2025;

    const monthMap: { [key: string]: number } = {
      january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
      july: 6, august: 7, september: 8, october: 9, november: 10, december: 11
    };
    const month = monthMap[monthStr.toLowerCase()];
    if (month === undefined) return null;

    const day = parseInt(dayStr);

    const timeMatch = time.match(/(\d+):(\d+)/);
    if (!timeMatch) return null;

    const [, hourStr, minuteStr] = timeMatch;
    const hour = parseInt(hourStr);
    const minute = parseInt(minuteStr);

    return new Date(Date.UTC(year, month, day, hour, minute));
  } catch (error) {
    console.error(`Error parsing date/time: ${date} ${time}`, error);
    return null;
  }
}

// ========== DATA LOADING ==========

function loadEventUrls(): EventUrlsJson {
  const filePath = path.join(__dirname, 'event_urls.json');
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data);
}

function loadEventArtists(): EventArtistsJson {
  const filePath = path.join(__dirname, 'event_artists.json');
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data);
}

function loadArtists(): ArtistData[] {
  const filePath = path.join(__dirname, 'artists.json');
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data);
}

function loadSpotifyArtists(): SpotifyArtistData[] {
  const filePath = path.join(__dirname, 'artists_with_spotify_final.json');
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data);
}

// ========== TAXONOMY CREATION ==========

async function createTaxonomyFromMapping() {
  const genreSet = new Set<string>();
  const subgenreMap = new Map<string, string>();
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

  const genres: Record<string, any> = {};
  for (const genreId of Array.from(genreSet)) {
    const existing = await prisma.genre.findUnique({ where: { id: genreId } });
    if (!existing) {
      genres[genreId] = await prisma.genre.create({
        data: {
          id: genreId,
          label: genreLabels[genreId] || genreId,
        },
      });
    } else {
      genres[genreId] = existing;
    }
  }

  const subgenres: Record<string, any> = {};
  for (const [subgenreId, genreId] of Array.from(subgenreMap.entries())) {
    const existing = await prisma.subGenre.findUnique({ where: { id: subgenreId } });
    if (!existing) {
      subgenres[subgenreId] = await prisma.subGenre.create({
        data: {
          id: subgenreId,
          genreId: genreId,
          label: subgenreLabels[subgenreId] || subgenreId,
        },
      });
    } else {
      subgenres[subgenreId] = existing;
    }
  }

  const facets: Record<string, any> = {};
  for (const facetId of Array.from(facetSet)) {
    const existing = await prisma.facet.findUnique({ where: { id: facetId } });
    if (!existing) {
      facets[facetId] = await prisma.facet.create({
        data: {
          id: facetId,
          label: facetLabels[facetId] || facetId,
        },
      });
    } else {
      facets[facetId] = existing;
    }
  }

  return { genres, subgenres, facets };
}

// ========== ARTIST IMPORT ==========

async function importArtists(
  artistsJson: ArtistData[],
  spotifyArtists: SpotifyArtistData[],
  genreMap: any,
  subgenreMap: any,
  facetMap: any
) {
  console.log('\n📥 Starting artist import...');

  const spotifyMap = new Map<string, SpotifyArtistData>();
  spotifyArtists.forEach(sa => {
    spotifyMap.set(sa.ade_id, sa);
  });

  const artistMap = new Map<string, any>();
  const urlToNameMap = new Map<string, string>(); // URL -> normalized name mapping
  let created = 0;
  let updated = 0;
  let skipped = 0;

  // Deduplicate artists by normalized name (prefer entries with spotifyURL)
  const nameGroups = new Map<string, ArtistData[]>();
  for (const artistData of artistsJson) {
    const normalizedName = normalizeArtistName(artistData.name);
    if (!nameGroups.has(normalizedName)) {
      nameGroups.set(normalizedName, []);
    }
    nameGroups.get(normalizedName)!.push(artistData);
  }

  const deduplicatedArtists: ArtistData[] = [];
  const skippedDuplicates: Array<{ name: string; kept: string; skipped: number }> = [];

  for (const [normalizedName, group] of Array.from(nameGroups.entries())) {
    if (group.length === 1) {
      deduplicatedArtists.push(group[0]);
      // Store URL mapping for single artists too
      urlToNameMap.set(group[0].url, normalizedName);
    } else {
      // Multiple artists with same normalized name - prioritize by spotifyURL
      const withSpotify = group.filter(a => a.spotifyURL !== null);
      const selected = withSpotify.length > 0 ? withSpotify[0] : group[0];
      deduplicatedArtists.push(selected);

      // Store ALL URLs from duplicate group for lineup import
      // This ensures events can reference any duplicate's URL
      for (const artist of group) {
        urlToNameMap.set(artist.url, normalizedName);
      }

      skippedDuplicates.push({
        name: normalizedName,
        kept: `id: ${selected.id}${selected.spotifyURL ? ' (has Spotify)' : ''}`,
        skipped: group.length - 1,
      });
    }
  }

  if (skippedDuplicates.length > 0) {
    console.log(`\n⚠️  Deduplicated ${skippedDuplicates.length} artist names:`);
    skippedDuplicates.forEach(({ name, kept, skipped }) => {
      console.log(`   - "${name}": kept ${kept}, skipped ${skipped} duplicate${skipped > 1 ? 's' : ''}`);
    });
    console.log('');
  }

  for (const artistData of deduplicatedArtists) {
    const cleanedName = cleanArtistName(artistData.name);
    const normalizedName = normalizeArtistName(artistData.name);

    const spotifyData = spotifyMap.get(artistData.id);

    // Determine Spotify URL (prefer artists.json, fallback to spotify data)
    let spotifyId: string | null = null;
    if (artistData.spotifyURL) {
      const match = artistData.spotifyURL.match(/artist\/([a-zA-Z0-9]+)/);
      spotifyId = match ? match[1] : null;
    } else if (spotifyData?.spotify_id) {
      spotifyId = spotifyData.spotify_id;
    }

    // Process genres from spotify data
    const genreTags = new Set<string>();
    const subgenreTags: Array<{ subgenreId: string; weight: number }> = [];
    const facetTags = new Map<string, number>();

    if (spotifyData?.genres) {
      for (const genreStr of spotifyData.genres) {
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
    }

    const primaryGenreId = Array.from(genreTags)[0] || 'techno';

    if (!genreMap[primaryGenreId]) {
      console.warn(`⚠️  Genre ${primaryGenreId} not found for ${artistData.name} - skipping`);
      skipped++;
      continue;
    }

    const facetArray = Array.from(facetTags.entries()).map(([facetId, weight]) => ({
      facetId,
      weight: Math.min(weight, 1.0),
    }));

    try {
      // Search using cleaned name
      const existing = await prisma.artist.findFirst({
        where: { name: { equals: cleanedName, mode: 'insensitive' } },
      });

      let artist;

      if (existing) {
        await prisma.artistSubgenre.deleteMany({ where: { artistId: existing.id } });
        await prisma.artistFacet.deleteMany({ where: { artistId: existing.id } });

        artist = await prisma.artist.update({
          where: { id: existing.id },
          data: {
            name: cleanedName,
            genreId: primaryGenreId,
            spotifyId: spotifyId || undefined,
            subgenres: subgenreTags.length > 0 ? { create: subgenreTags } : undefined,
            facets: facetArray.length > 0 ? { create: facetArray } : undefined,
          },
        });

        updated++;
      } else {
        artist = await prisma.artist.create({
          data: {
            name: cleanedName,
            genreId: primaryGenreId,
            spotifyId: spotifyId || undefined,
            subgenres: subgenreTags.length > 0 ? { create: subgenreTags } : undefined,
            facets: facetArray.length > 0 ? { create: facetArray } : undefined,
          },
        });

        created++;
      }

      // Store in map using normalized name as key
      artistMap.set(normalizedName, artist);
      // Note: urlToNameMap is populated during deduplication phase
    } catch (error) {
      console.error(`❌ Failed to upsert ${artistData.name}:`, error);
      skipped++;
    }
  }

  console.log(`✅ Artist import complete: ${created} created, ${updated} updated, ${skipped} skipped`);

  // Find and remove obsolete artists with all associations
  const allDbArtists = await prisma.artist.findMany({
    include: {
      subgenres: true,
      facets: true,
      lineups: { include: { event: { select: { name: true } } } },
      feedbacks: true,
      artistFeedbacks: true,
      evidences: true
    }
  });
  const jsonArtistNames = new Set(artistsJson.map(a => normalizeArtistName(a.name)));
  const obsoleteArtists = allDbArtists.filter(
    dbArtist => !jsonArtistNames.has(normalizeArtistName(dbArtist.name))
  );

  if (obsoleteArtists.length > 0) {
    console.log(`\n📊 Removing ${obsoleteArtists.length} obsolete artists and their associations...`);

    // Count associations
    const associationCounts = {
      subgenres: obsoleteArtists.reduce((sum, a) => sum + a.subgenres.length, 0),
      facets: obsoleteArtists.reduce((sum, a) => sum + a.facets.length, 0),
      lineups: obsoleteArtists.reduce((sum, a) => sum + a.lineups.length, 0),
      feedbacks: obsoleteArtists.reduce((sum, a) => sum + a.feedbacks.length, 0),
      artistFeedbacks: obsoleteArtists.reduce((sum, a) => sum + a.artistFeedbacks.length, 0),
      evidences: obsoleteArtists.reduce((sum, a) => sum + a.evidences.length, 0),
    };

    console.log(`   - ${associationCounts.subgenres} subgenre associations`);
    console.log(`   - ${associationCounts.facets} facet associations`);
    console.log(`   - ${associationCounts.lineups} lineup associations`);
    console.log(`   - ${associationCounts.feedbacks} feedback records`);
    console.log(`   - ${associationCounts.artistFeedbacks} artist feedback records`);
    console.log(`   - ${associationCounts.evidences} recommendation evidence records`);

    // Save backup
    const backupPath = path.join(__dirname, 'backup_obsolete_artists.json');
    fs.writeFileSync(backupPath, JSON.stringify(obsoleteArtists, null, 2));
    console.log(`💾 Saved backup to ${backupPath}`);

    // Delete obsolete artists (cascade will handle all associations)
    const obsoleteIds = obsoleteArtists.map(a => a.id);
    await prisma.artist.deleteMany({ where: { id: { in: obsoleteIds } } });
    console.log(`✅ Deleted ${obsoleteArtists.length} obsolete artists and all associations`);
  }

  return { artistMap, urlToNameMap };
}

// ========== EVENT IMPORT ==========

async function importEvents(
  eventUrlsData: EventUrlsJson,
  eventArtistsData: EventArtistsJson,
  festivalId: string
) {
  console.log('\n📥 Starting event import...');

  let created = 0;
  let updated = 0;
  let urlMismatches = 0;

  const eventMap = new Map<string, any>();

  for (const [eventId, eventUrl] of Object.entries(eventUrlsData)) {
    const eventArtist = eventArtistsData[eventId];

    // Cross-validate URLs
    if (eventArtist && eventUrl.url !== eventArtist.event_url) {
      console.warn(`⚠️  URL mismatch for event ${eventId}:`);
      console.warn(`   event_urls.json: ${eventUrl.url}`);
      console.warn(`   event_artists.json: ${eventArtist.event_url}`);
      urlMismatches++;
    }

    const startAt = parseEventDateTime(eventUrl.date, eventUrl.time);
    let endAt: Date | null = null;

    if (eventUrl.dateEnd && eventUrl.timeEnd) {
      endAt = parseEventDateTime(eventUrl.dateEnd, eventUrl.timeEnd);
    } else if (startAt) {
      endAt = new Date(startAt.getTime() + 6 * 60 * 60 * 1000);
    }

    if (!startAt) {
      console.warn(`⚠️  Could not parse date for event: ${eventUrl.title}`);
      continue;
    }

    try {
      const existing = await prisma.event.findFirst({
        where: { ticketUrl: eventUrl.url },
      });

      let event;

      if (existing) {
        event = await prisma.event.update({
          where: { id: existing.id },
          data: {
            name: eventUrl.title,
            city: 'Amsterdam',
            venue: eventUrl.venue || eventUrl.location,
            venueAddress: eventUrl.address || undefined,
            startAt,
            endAt,
            ticketUrl: eventUrl.url,
            sourceUrl: eventUrl.url,
            festivalId,
          },
        });
        updated++;
      } else {
        event = await prisma.event.create({
          data: {
            name: eventUrl.title,
            city: 'Amsterdam',
            venue: eventUrl.venue || eventUrl.location,
            venueAddress: eventUrl.address || undefined,
            startAt,
            endAt,
            ticketUrl: eventUrl.url,
            sourceUrl: eventUrl.url,
            festivalId,
            likes: 0,
          },
        });
        created++;
      }

      eventMap.set(eventUrl.url, event);
    } catch (error) {
      console.error(`❌ Failed to upsert event ${eventUrl.title}:`, error);
    }
  }

  console.log(`✅ Event import complete: ${created} created, ${updated} updated`);
  if (urlMismatches > 0) {
    console.log(`⚠️  ${urlMismatches} URL mismatches detected`);
  }

  // Find and remove obsolete events with all associations
  const allDbEvents = await prisma.event.findMany({
    where: { festivalId },
    include: {
      lineup: { include: { artist: { select: { name: true } } } },
      etas: true,
      eventGenres: true,
      eventFacets: true,
      recommendations: true,
      reminderJobs: true,
    }
  });
  const jsonEventUrls = new Set(Object.values(eventUrlsData).map(e => e.url));
  const obsoleteEvents = allDbEvents.filter(
    dbEvent => dbEvent.ticketUrl && !jsonEventUrls.has(dbEvent.ticketUrl)
  );

  if (obsoleteEvents.length > 0) {
    console.log(`\n📊 Removing ${obsoleteEvents.length} obsolete events and their associations...`);

    // Count associations
    const associationCounts = {
      lineups: obsoleteEvents.reduce((sum, e) => sum + e.lineup.length, 0),
      etas: obsoleteEvents.reduce((sum, e) => sum + e.etas.length, 0),
      eventGenres: obsoleteEvents.reduce((sum, e) => sum + e.eventGenres.length, 0),
      eventFacets: obsoleteEvents.reduce((sum, e) => sum + e.eventFacets.length, 0),
      recommendations: obsoleteEvents.reduce((sum, e) => sum + e.recommendations.length, 0),
      reminderJobs: obsoleteEvents.reduce((sum, e) => sum + e.reminderJobs.length, 0),
    };

    console.log(`   - ${associationCounts.lineups} lineup associations`);
    console.log(`   - ${associationCounts.etas} ETA records`);
    console.log(`   - ${associationCounts.eventGenres} event genre associations`);
    console.log(`   - ${associationCounts.eventFacets} event facet associations`);
    console.log(`   - ${associationCounts.recommendations} recommendation records`);
    console.log(`   - ${associationCounts.reminderJobs} reminder jobs`);

    // Save backup
    const backupPath = path.join(__dirname, 'backup_obsolete_events.json');
    fs.writeFileSync(backupPath, JSON.stringify(obsoleteEvents, null, 2));
    console.log(`💾 Saved backup to ${backupPath}`);

    // Delete obsolete events (cascade will handle all associations)
    const obsoleteIds = obsoleteEvents.map(e => e.id);
    await prisma.event.deleteMany({ where: { id: { in: obsoleteIds } } });
    console.log(`✅ Deleted ${obsoleteEvents.length} obsolete events and all associations`);
  }

  return eventMap;
}

// ========== LINEUP IMPORT ==========

async function importLineups(
  eventArtistsData: EventArtistsJson,
  eventMap: Map<string, any>,
  artistMap: Map<string, any>,
  urlToNameMap: Map<string, string>
) {
  console.log('\n📥 Starting lineup import...');

  let created = 0;
  let skippedEvents = 0;
  let skippedArtists = 0;
  const obsoleteLineups: Array<{ eventName: string; artistName: string }> = [];

  for (const [eventId, eventData] of Object.entries(eventArtistsData)) {
    const event = eventMap.get(eventData.event_url);

    if (!event) {
      console.warn(`⚠️  Event not found for lineup: ${eventData.event_title}`);
      skippedEvents++;
      continue;
    }

    // Check for obsolete lineups before deleting
    const existingLineups = await prisma.lineup.findMany({
      where: { eventId: event.id },
      include: { artist: true },
    });

    const jsonArtistUrls = new Set(eventData.artists.map(a => a.artist_url));
    for (const lineup of existingLineups) {
      // Check if this lineup's artist is still in the JSON data
      const artistNormalizedName = normalizeArtistName(lineup.artist.name);
      const stillExists = eventData.artists.some(a => {
        const jsonNormalizedName = urlToNameMap.get(a.artist_url);
        return jsonNormalizedName === artistNormalizedName;
      });

      if (!stillExists) {
        obsoleteLineups.push({
          eventName: event.name,
          artistName: lineup.artist.name,
        });
      }
    }

    // Delete existing lineups
    await prisma.lineup.deleteMany({ where: { eventId: event.id } });

    // Create new lineups
    for (const artistEntry of eventData.artists) {
      const normalizedName = urlToNameMap.get(artistEntry.artist_url);
      const artist = normalizedName ? artistMap.get(normalizedName) : null;

      if (!artist) {
        console.warn(`⚠️  Artist not found for lineup: ${artistEntry.artist_name} (URL: ${artistEntry.artist_url})`);
        skippedArtists++;
        continue;
      }

      try {
        await prisma.lineup.create({
          data: {
            eventId: event.id,
            artistId: artist.id,
            slotTime: event.startAt,
          },
        });
        created++;
      } catch (error) {
        console.error(`❌ Failed to create lineup for ${event.name} - ${artist.name}:`, error);
      }
    }
  }

  console.log(`✅ Lineup import complete: ${created} created`);
  if (skippedEvents > 0) console.log(`⚠️  ${skippedEvents} events not found`);
  if (skippedArtists > 0) console.log(`⚠️  ${skippedArtists} artists not found`);

  if (obsoleteLineups.length > 0) {
    console.log(`\n📊 Found ${obsoleteLineups.length} obsolete lineup connections`);

    // Save backup
    const backupPath = path.join(__dirname, 'backup_obsolete_lineups.json');
    fs.writeFileSync(backupPath, JSON.stringify(obsoleteLineups, null, 2));
    console.log(`💾 Saved backup to ${backupPath}`);
    console.log(`✅ Obsolete lineups were already removed during event lineup refresh`);
  }
}

// ========== MAIN IMPORT ==========

async function main() {
  console.log('🎵 Starting complete dataset import...\n');

  // Phase 0: Database Backup
  //await backupDatabase();

  // Phase 1: Taxonomy
  console.log('Phase 1: Creating taxonomy...');
  const { genres, subgenres, facets } = await createTaxonomyFromMapping();
  console.log(`✅ Taxonomy ready: ${Object.keys(genres).length} genres, ${Object.keys(subgenres).length} subgenres, ${Object.keys(facets).length} facets\n`);

  // Load all data
  const eventUrlsData = loadEventUrls();
  const eventArtistsData = loadEventArtists();
  const artistsJson = loadArtists();
  const spotifyArtists = loadSpotifyArtists();

  console.log(`📊 Loaded data:`);
  console.log(`   - ${Object.keys(eventUrlsData).length} events (event_urls.json)`);
  console.log(`   - ${Object.keys(eventArtistsData).length} events (event_artists.json)`);
  console.log(`   - ${artistsJson.length} artists (artists.json)`);
  console.log(`   - ${spotifyArtists.length} spotify records (artists_with_spotify_final.json)`);

  // Find ADE festival
  const festival = await prisma.festival.findFirst({
    where: { name: { contains: 'ADE', mode: 'insensitive' } },
  });

  if (!festival) {
    console.error('❌ ADE Festival not found in database!');
    process.exit(1);
  }

  console.log(`✅ Using festival: ${festival.name} (ID: ${festival.id})\n`);

  // Phase 2: Artists
  const { artistMap, urlToNameMap } = await importArtists(artistsJson, spotifyArtists, genres, subgenres, facets);

  // Phase 3: Events
  const eventMap = await importEvents(eventUrlsData, eventArtistsData, festival.id);

  // Phase 4: Lineups
  await importLineups(eventArtistsData, eventMap, artistMap, urlToNameMap);

  console.log('\n🎉 Complete dataset import finished!');
}

main()
  .catch(error => {
    console.error('❌ Import failed:', error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
