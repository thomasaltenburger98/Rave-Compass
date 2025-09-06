import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Feedback to Recommendation Flow (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let testUserId: string;
  let technoArtistId: string;
  let houseArtistId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    prisma = app.get<PrismaService>(PrismaService);
    
    await app.init();

    // Create test data
    const user = await prisma.user.create({
      data: {
        email: 'test@example.com',
        passwordHash: 'hash',
      },
    });
    testUserId = user.id;

    // Create test genres
    await prisma.genre.createMany({
      data: [
        { id: 'techno.peak', label: 'Peak Time Techno' },
        { id: 'house.tech', label: 'Tech House' },
      ],
      skipDuplicates: true,
    });

    // Create test artists
    const technoArtist = await prisma.artist.create({
      data: {
        name: 'Techno Artist',
        genres: {
          create: [
            { genreId: 'techno.peak', weight: 1.0 },
          ],
        },
      },
    });
    technoArtistId = technoArtist.id;

    const houseArtist = await prisma.artist.create({
      data: {
        name: 'House Artist',
        genres: {
          create: [
            { genreId: 'house.tech', weight: 1.0 },
          ],
        },
      },
    });
    houseArtistId = houseArtist.id;

    // Create more artists for recommendations
    await prisma.artist.createMany({
      data: [
        { name: 'Techno Artist 2' },
        { name: 'House Artist 2' },
      ],
    });
  });

  afterAll(async () => {
    // Clean up test data
    await prisma.feedback.deleteMany({ where: { userId: testUserId } });
    await prisma.userGenreProfile.deleteMany({ where: { userId: testUserId } });
    await prisma.artistGenre.deleteMany();
    await prisma.artist.deleteMany();
    await prisma.genre.deleteMany();
    await prisma.user.delete({ where: { id: testUserId } });
    
    await app.close();
  });

  describe('POST /api/feedback', () => {
    it('should create feedback and update user profile', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/feedback')
        .send({
          userId: testUserId,
          artistId: technoArtistId,
          action: 'LIKE',
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.action).toBe('LIKE');
    });

    it('should handle multiple feedbacks', async () => {
      // Add more feedbacks
      for (let i = 0; i < 5; i++) {
        await request(app.getHttpServer())
          .post('/api/feedback')
          .send({
            userId: testUserId,
            artistId: i % 2 === 0 ? technoArtistId : houseArtistId,
            action: i % 2 === 0 ? 'LIKE' : 'DISLIKE',
          });
      }

      // Check profile was updated
      const profileResponse = await request(app.getHttpServer())
        .get(`/api/feedback/user/${testUserId}/profile`)
        .expect(200);

      expect(profileResponse.body.scores).toBeDefined();
      expect(Object.keys(profileResponse.body.scores).length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/recommend/artists', () => {
    it('should return artist recommendations based on feedback', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/recommend/artists?userId=${testUserId}&limit=5`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeLessThanOrEqual(5);
      
      if (response.body.length > 0) {
        expect(response.body[0]).toHaveProperty('artist');
        expect(response.body[0]).toHaveProperty('score');
        expect(response.body[0]).toHaveProperty('reason');
      }
    });
  });

  describe('GET /api/feedback/user/:userId/stats', () => {
    it('should return user feedback statistics', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/feedback/user/${testUserId}/stats`)
        .expect(200);

      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('likes');
      expect(response.body).toHaveProperty('dislikes');
      expect(response.body).toHaveProperty('topGenres');
      expect(Array.isArray(response.body.topGenres)).toBe(true);
    });
  });
});
