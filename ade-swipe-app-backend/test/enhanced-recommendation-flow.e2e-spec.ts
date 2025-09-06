import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Enhanced Recommendation Flow - DnB Fine-Grained (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let testUserId: string;
  let subFocusId: string;
  let netskyId: string;
  let ltjBukemId: string;
  let noisiaId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    prisma = app.get<PrismaService>(PrismaService);
    
    await app.init();

    // Create test data with enhanced schema
    const user = await prisma.user.create({
      data: {
        email: 'dnbtest@example.com',
        passwordHash: 'hash',
      },
    });
    testUserId = user.id;

    // Create genres, subgenres, and facets
    await prisma.genre.createMany({
      data: [
        { id: 'dnb', label: 'Drum & Bass' },
      ],
      skipDuplicates: true,
    });

    await prisma.subGenre.createMany({
      data: [
        { id: 'dnb.liquid', genreId: 'dnb', label: 'Liquid Drum & Bass' },
        { id: 'dnb.neuro', genreId: 'dnb', label: 'Neurofunk' },
        { id: 'dnb.dancefloor', genreId: 'dnb', label: 'Dancefloor DnB' },
      ],
      skipDuplicates: true,
    });

    await prisma.facet.createMany({
      data: [
        { id: 'melodic', label: 'Melodic' },
        { id: 'dark', label: 'Dark' },
        { id: 'vocals', label: 'Vocals' },
        { id: 'no-vocals', label: 'No Vocals' },
        { id: 'energetic', label: 'Energetic' },
        { id: 'anthemic', label: 'Anthemic' },
        { id: 'minimal', label: 'Minimal' },
      ],
      skipDuplicates: true,
    });

    // Create test DnB artists with detailed tagging
    const subFocus = await prisma.artist.create({
      data: {
        name: 'Sub Focus',
        genreId: 'dnb',
        subgenres: {
          create: [
            { subgenreId: 'dnb.neuro', weight: 1.0 },
            { subgenreId: 'dnb.dancefloor', weight: 0.5 },
          ],
        },
        facets: {
          create: [
            { facetId: 'dark', weight: 1.0 },
            { facetId: 'energetic', weight: 0.5 },
            { facetId: 'no-vocals', weight: 0.25 },
          ],
        },
      },
    });
    subFocusId = subFocus.id;

    const netsky = await prisma.artist.create({
      data: {
        name: 'Netsky',
        genreId: 'dnb',
        subgenres: {
          create: [
            { subgenreId: 'dnb.liquid', weight: 1.0 },
          ],
        },
        facets: {
          create: [
            { facetId: 'melodic', weight: 1.0 },
            { facetId: 'vocals', weight: 0.5 },
            { facetId: 'anthemic', weight: 0.25 },
          ],
        },
      },
    });
    netskyId = netsky.id;

    const ltjBukem = await prisma.artist.create({
      data: {
        name: 'LTJ Bukem',
        genreId: 'dnb',
        subgenres: {
          create: [
            { subgenreId: 'dnb.liquid', weight: 1.0 },
          ],
        },
        facets: {
          create: [
            { facetId: 'melodic', weight: 1.0 },
            { facetId: 'minimal', weight: 0.5 },
            { facetId: 'no-vocals', weight: 0.25 },
          ],
        },
      },
    });
    ltjBukemId = ltjBukem.id;

    const noisia = await prisma.artist.create({
      data: {
        name: 'Noisia',
        genreId: 'dnb',
        subgenres: {
          create: [
            { subgenreId: 'dnb.neuro', weight: 1.0 },
          ],
        },
        facets: {
          create: [
            { facetId: 'dark', weight: 1.0 },
            { facetId: 'minimal', weight: 0.5 },
            { facetId: 'no-vocals', weight: 0.25 },
          ],
        },
      },
    });
    noisiaId = noisia.id;
  });

  afterAll(async () => {
    // Clean up test data
    await prisma.feedback.deleteMany({ where: { userId: testUserId } });
    await prisma.userGenreProfile.deleteMany({ where: { userId: testUserId } });
    await prisma.artistFacet.deleteMany();
    await prisma.artistSubgenre.deleteMany();
    await prisma.artist.deleteMany();
    await prisma.facet.deleteMany();
    await prisma.subGenre.deleteMany();
    await prisma.genre.deleteMany();
    await prisma.user.delete({ where: { id: testUserId } });
    
    await app.close();
  });

  describe('Fine-Grained DnB Recommendation Test', () => {
    it('should create feedback for DnB artists', async () => {
      // User likes Netsky (Liquid DnB)
      await request(app.getHttpServer())
        .post('/api/feedback')
        .send({
          userId: testUserId,
          artistId: netskyId,
          action: 'LIKE',
        })
        .expect(201);

      // User likes LTJ Bukem (also Liquid DnB)
      await request(app.getHttpServer())
        .post('/api/feedback')
        .send({
          userId: testUserId,
          artistId: ltjBukemId,
          action: 'LIKE',
        })
        .expect(201);

      // User dislikes Sub Focus (Neuro DnB)
      await request(app.getHttpServer())
        .post('/api/feedback')
        .send({
          userId: testUserId,
          artistId: subFocusId,
          action: 'DISLIKE',
        })
        .expect(201);

      // User dislikes Noisia (also Neuro DnB)
      await request(app.getHttpServer())
        .post('/api/feedback')
        .send({
          userId: testUserId,
          artistId: noisiaId,
          action: 'DISLIKE',
        })
        .expect(201);
    });

    it('should show fine-grained profile with subgenres and facets', async () => {
      const profileResponse = await request(app.getHttpServer())
        .get(`/api/feedback/user/${testUserId}/profile`)
        .expect(200);

      const profile = profileResponse.body;
      
      // Should have fine-grained scores
      expect(profile.subgenreScores).toBeDefined();
      expect(profile.facetScores).toBeDefined();
      expect(profile.genreScores).toBeDefined();

      // Liquid DnB should be positive
      expect(profile.subgenreScores['dnb.liquid']).toBeGreaterThan(0);
      
      // Neuro DnB should be negative
      expect(profile.subgenreScores['dnb.neuro']).toBeLessThan(0);
      
      // Melodic facet should be positive
      expect(profile.facetScores['melodic']).toBeGreaterThan(0);
      
      // Dark facet should be negative
      expect(profile.facetScores['dark']).toBeLessThan(0);
      
      // CRITICAL: Main DnB genre should be protected (>= 0) despite dislikes
      expect(profile.genreScores['dnb']).toBeGreaterThanOrEqual(0);
    });

    it('should get top subgenres and facets', async () => {
      const subgenresResponse = await request(app.getHttpServer())
        .get(`/api/feedback/user/${testUserId}/top-subgenres`)
        .expect(200);

      const facetsResponse = await request(app.getHttpServer())
        .get(`/api/feedback/user/${testUserId}/top-facets`)
        .expect(200);

      expect(Array.isArray(subgenresResponse.body)).toBe(true);
      expect(Array.isArray(facetsResponse.body)).toBe(true);

      // Top subgenre should be liquid
      if (subgenresResponse.body.length > 0) {
        expect(subgenresResponse.body[0].subgenre.id).toBe('dnb.liquid');
        expect(subgenresResponse.body[0].score).toBeGreaterThan(0);
      }

      // Top facet should be melodic
      if (facetsResponse.body.length > 0) {
        expect(facetsResponse.body[0].facet.id).toBe('melodic');
        expect(facetsResponse.body[0].score).toBeGreaterThan(0);
      }
    });

    it('should recommend liquid artists despite neuro dislikes', async () => {
      // Create another liquid artist for recommendation
      const liquidArtist = await prisma.artist.create({
        data: {
          name: 'Calibre',
          genreId: 'dnb',
          subgenres: {
            create: [
              { subgenreId: 'dnb.liquid', weight: 1.0 },
            ],
          },
          facets: {
            create: [
              { facetId: 'melodic', weight: 1.0 },
              { facetId: 'minimal', weight: 0.5 },
            ],
          },
        },
      });

      const response = await request(app.getHttpServer())
        .get(`/api/recommend/artists?userId=${testUserId}&limit=5`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      
      // Should recommend the liquid artist
      const recommendedNames = response.body.map(r => r.artist.name);
      expect(recommendedNames).toContain('Calibre');
      
      // Should NOT recommend neuro artists we haven't seen
      const neuroArtist = await prisma.artist.create({
        data: {
          name: 'Black Sun Empire',
          genreId: 'dnb',
          subgenres: {
            create: [
              { subgenreId: 'dnb.neuro', weight: 1.0 },
            ],
          },
          facets: {
            create: [
              { facetId: 'dark', weight: 1.0 },
            ],
          },
        },
      });

      const response2 = await request(app.getHttpServer())
        .get(`/api/recommend/artists?userId=${testUserId}&limit=10`)
        .expect(200);

      const allRecommendedNames = response2.body.map(r => r.artist.name);
      
      // Liquid artists should be ranked higher than neuro
      const calibreIndex = allRecommendedNames.indexOf('Calibre');
      const neuroIndex = allRecommendedNames.indexOf('Black Sun Empire');
      
      if (calibreIndex >= 0 && neuroIndex >= 0) {
        expect(calibreIndex).toBeLessThan(neuroIndex);
      }

      // Clean up
      await prisma.artist.delete({ where: { id: liquidArtist.id } });
      await prisma.artist.delete({ where: { id: neuroArtist.id } });
    });

    it('should show detailed recommendation reasons', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/recommend/artists?userId=${testUserId}&limit=3`)
        .expect(200);

      if (response.body.length > 0) {
        const recommendation = response.body[0];
        expect(recommendation).toHaveProperty('reason');
        expect(typeof recommendation.reason).toBe('string');
        
        // Reason should mention specific subgenres or facets
        expect(
          recommendation.reason.toLowerCase().includes('liquid') ||
          recommendation.reason.toLowerCase().includes('melodic')
        ).toBe(true);
      }
    });
  });

  describe('Genre Protection Test', () => {
    it('should not penalize entire DnB genre when liquid is liked', async () => {
      const statsResponse = await request(app.getHttpServer())
        .get(`/api/feedback/user/${testUserId}/stats`)
        .expect(200);

      const stats = statsResponse.body;
      
      // Should show both likes and dislikes
      expect(stats.likes).toBeGreaterThan(0);
      expect(stats.dislikes).toBeGreaterThan(0);
      
      // Top subgenres should include liquid positively
      const topSubgenres = stats.topSubgenres;
      expect(Array.isArray(topSubgenres)).toBe(true);
      
      if (topSubgenres.length > 0) {
        const liquidSubgenre = topSubgenres.find(s => s.subgenre?.id === 'dnb.liquid');
        expect(liquidSubgenre).toBeDefined();
        expect(liquidSubgenre.score).toBeGreaterThan(0);
      }
    });
  });
});
