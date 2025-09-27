import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function importNewArtists() {
  console.log('🎵 Starting selective artist import for production...');

  // Get existing genres, subgenres, and facets (assuming they exist in production)
  const genres = await prisma.genre.findMany();
  const subgenres = await prisma.subGenre.findMany();
  const facets = await prisma.facet.findMany();

  const genreMap = Object.fromEntries(genres.map(g => [g.id, g]));
  const subgenreMap = Object.fromEntries(subgenres.map(sg => [sg.id, sg]));
  const facetMap = Object.fromEntries(facets.map(f => [f.id, f]));

  // Only the newly added artists from the recent commit
  const newArtistData = [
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
  ];

  const importedArtists: any[] = [];
  let skippedCount = 0;

  for (const artistInfo of newArtistData) {
    try {
      // Check if artist already exists
      const existingArtist = await prisma.artist.findFirst({
        where: {
          OR: [
            { name: artistInfo.name },
            { spotifyId: artistInfo.spotifyId }
          ]
        }
      });

      if (existingArtist) {
        console.log(`⏭️  Skipping ${artistInfo.name} - already exists`);
        skippedCount++;
        continue;
      }

      // Validate that genre exists
      if (!genreMap[artistInfo.genreId]) {
        console.warn(`⚠️  Genre ${artistInfo.genreId} not found for ${artistInfo.name} - skipping`);
        skippedCount++;
        continue;
      }

      // Filter valid subgenres and facets
      const validSubgenres = artistInfo.subgenres.filter(sg => subgenreMap[sg.subgenreId]);
      const validFacets = artistInfo.facets.filter(f => facetMap[f.facetId]);

      if (validSubgenres.length !== artistInfo.subgenres.length) {
        console.warn(`⚠️  Some subgenres missing for ${artistInfo.name}`);
      }
      if (validFacets.length !== artistInfo.facets.length) {
        console.warn(`⚠️  Some facets missing for ${artistInfo.name}`);
      }

      const { subgenres, facets, ...artistDataWithoutTags } = artistInfo;

      const artist = await prisma.artist.create({
        data: {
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
      console.log(`✅ Imported ${artist.name}`);

    } catch (error) {
      console.error(`❌ Failed to import ${artistInfo.name}:`, error);
      skippedCount++;
    }
  }

  console.log(`\n🎉 Import completed!`);
  console.log(`✅ Successfully imported: ${importedArtists.length} artists`);
  console.log(`⏭️  Skipped: ${skippedCount} artists`);
  console.log(`📊 Total processed: ${newArtistData.length} artists`);

  await prisma.$disconnect();
}

// Run the import
importNewArtists()
  .catch((error) => {
    console.error('Import failed:', error);
    process.exit(1);
  });