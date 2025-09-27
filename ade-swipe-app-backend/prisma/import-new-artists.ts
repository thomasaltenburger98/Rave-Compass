import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function importAllData() {
  console.log('🎵 Starting complete data import/update for production...');

  // Get existing data from production
  const genres = await prisma.genre.findMany();
  const subgenres = await prisma.subGenre.findMany();
  const facets = await prisma.facet.findMany();
  const festivals = await prisma.festival.findMany();

  const genreMap = Object.fromEntries(genres.map(g => [g.id, g]));
  const subgenreMap = Object.fromEntries(subgenres.map(sg => [sg.id, sg]));
  const facetMap = Object.fromEntries(facets.map(f => [f.id, f]));

  // ALL artists from seed.ts (complete data)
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

  // ALL events from seed.ts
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
      lineup: ['Agents of Time', 'Enrico Sangiuliano'],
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
      lineup: ['Black Coffee', 'Jamie Jones', 'Camelphat'],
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
      lineup: ['I Hate Models', 'Dubfire'],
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
      lineup: ['Carl Craig', 'Dave Clarke', 'Andrea Oliva'],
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
      lineup: ['Don Diablo', 'Jan Blomqvist', 'East End Dubs', 'Ilario Alicante'],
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

  // Import artists with upsert logic
  const importedArtists: any[] = [];
  let updatedArtistCount = 0;
  let createdArtistCount = 0;

  for (const artistInfo of artistData) {
    try {
      // Validate that genre exists
      if (!genreMap[artistInfo.genreId]) {
        console.warn(`⚠️  Genre ${artistInfo.genreId} not found for ${artistInfo.name} - skipping`);
        continue;
      }

      // Filter valid subgenres and facets
      const validSubgenres = artistInfo.subgenres.filter(sg => subgenreMap[sg.subgenreId]);
      const validFacets = artistInfo.facets.filter(f => facetMap[f.facetId]);

      const { subgenres, facets, ...artistDataWithoutTags } = artistInfo;

      // Check if artist exists
      const existingArtist = await prisma.artist.findFirst({
        where: {
          OR: [
            { name: artistInfo.name },
            { spotifyId: artistInfo.spotifyId || 'never-match' }
          ]
        }
      });

      // Use upsert to create or update artist
      const artist = await prisma.artist.upsert({
        where: {
          id: existingArtist?.id || 'new-artist',
        },
        update: {
          ...artistDataWithoutTags,
          // Clear existing relationships and recreate them
          subgenres: {
            deleteMany: {},
            create: validSubgenres,
          },
          facets: {
            deleteMany: {},
            create: validFacets,
          },
        },
        create: {
          ...artistDataWithoutTags,
          subgenres: {
            create: validSubgenres,
          },
          facets: {
            create: validFacets,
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

      importedArtists.push(artist);

      if (existingArtist) {
        updatedArtistCount++;
        console.log(`🔄 Updated ${artist.name}`);
      } else {
        createdArtistCount++;
        console.log(`✅ Created ${artist.name}`);
      }

    } catch (error) {
      console.error(`❌ Failed to import ${artistInfo.name}:`, error);
    }
  }

  // Import events with upsert logic
  const importedEvents: any[] = [];
  let updatedEventCount = 0;
  let createdEventCount = 0;

  for (const eventInfo of eventData) {
    try {
      const { lineup, ...eventDataWithoutLineup } = eventInfo;

      // Find artist IDs for lineup
      const lineupData: any[] = [];
      for (const artistName of lineup) {
        const artist = importedArtists.find(a => a.name === artistName);
        if (artist) {
          lineupData.push({
            artistId: artist.id,
            slotTime: eventDataWithoutLineup.startAt,
          });
        }
      }

      // Determine festival
      const adeFestival = festivals.find(f => f.name.includes('ADE'));
      const springFestival = festivals.find(f => f.name.includes('Spring Festival'));
      let festivalId = adeFestival?.id;
      if (eventDataWithoutLineup.city === 'Graz') {
        festivalId = springFestival?.id;
      }

      // Check if event exists
      const existingEvent = await prisma.event.findFirst({
        where: { name: eventInfo.name }
      });

      // Use upsert for events
      const event = await prisma.event.upsert({
        where: {
          id: existingEvent?.id || 'new-event',
        },
        update: {
          ...eventDataWithoutLineup,
          festivalId: festivalId,
          lineup: {
            deleteMany: {},
            create: lineupData,
          },
        },
        create: {
          ...eventDataWithoutLineup,
          festivalId: festivalId,
          lineup: {
            create: lineupData,
          },
        },
        include: {
          lineup: {
            include: {
              artist: true,
            },
          },
        },
      });

      importedEvents.push(event);

      if (existingEvent) {
        updatedEventCount++;
        console.log(`🔄 Updated event ${event.name}`);
      } else {
        createdEventCount++;
        console.log(`✅ Created event ${event.name}`);
      }

    } catch (error) {
      console.error(`❌ Failed to import event ${eventInfo.name}:`, error);
    }
  }

  console.log(`\n🎉 Import completed!`);
  console.log(`👤 Artists: ${createdArtistCount} created, ${updatedArtistCount} updated`);
  console.log(`🎪 Events: ${createdEventCount} created, ${updatedEventCount} updated`);
  console.log(`📊 Total processed: ${artistData.length} artists, ${eventData.length} events`);

  await prisma.$disconnect();
}

// Run the import
importAllData()
  .catch((error) => {
    console.error('Import failed:', error);
    process.exit(1);
  });