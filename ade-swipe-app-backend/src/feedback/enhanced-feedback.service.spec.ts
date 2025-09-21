import { Test, TestingModule } from '@nestjs/testing';
import { FeedbackService } from './feedback.service';
import { PrismaService } from '../prisma/prisma.service';
import { ArtistsService } from '../artists/artists.service';
import { FeedbackAction } from '@prisma/client';

describe('Enhanced FeedbackService - Genre Guard', () => {
  let service: FeedbackService;
  let prismaService: PrismaService;

  const mockSubFocus = {
    id: 'subfocus1',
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
  };

  const mockNetsky = {
    id: 'netsky1',
    name: 'Netsky',
    genreId: 'dnb',
    subgenres: [{ subgenreId: 'dnb.liquid', weight: 1.0 }],
    facets: [
      { facetId: 'melodic', weight: 1.0 },
      { facetId: 'vocals', weight: 0.5 },
      { facetId: 'anthemic', weight: 0.25 },
    ],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeedbackService,
        {
          provide: PrismaService,
          useValue: {
            feedback: {
              findUnique: jest.fn(),
              findMany: jest.fn(),
              create: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
              count: jest.fn(),
            },
            userGenreProfile: {
              findUnique: jest.fn(),
              upsert: jest.fn(),
            },
            subGenre: {
              findMany: jest.fn(),
            },
            facet: {
              findMany: jest.fn(),
            },
          },
        },
        {
          provide: ArtistsService,
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<FeedbackService>(FeedbackService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  describe('updateUserProfile - Fine-grained scoring', () => {
    it('should create fine-grained profile from DnB feedback', async () => {
      const feedbacks = [
        {
          id: 'f1',
          action: FeedbackAction.LIKE,
          artist: mockNetsky, // Liquid DnB
        },
        {
          id: 'f2',
          action: FeedbackAction.DISLIKE,
          artist: mockSubFocus, // Neuro DnB
        },
      ];

      jest
        .spyOn(prismaService.feedback, 'findMany')
        .mockResolvedValue(feedbacks as any);
      jest.spyOn(prismaService.userGenreProfile, 'upsert').mockImplementation(
        async ({ create, update }) =>
          ({
            userId: 'user1',
            genreScores: create?.genreScores || update?.genreScores,
            subgenreScores: create?.subgenreScores || update?.subgenreScores,
            facetScores: create?.facetScores || update?.facetScores,
            updatedAt: new Date(),
          }) as any,
      );

      const result = await service.updateUserProfile('user1');

      const subgenreScores = result.subgenreScores as any;
      const facetScores = result.facetScores as any;
      const genreScores = result.genreScores as any;

      // SubGenre scores should be fine-grained
      expect(subgenreScores['dnb.liquid']).toBe(1.0); // LIKE Netsky
      expect(subgenreScores['dnb.neuro']).toBe(-1.0); // DISLIKE Sub Focus
      expect(subgenreScores['dnb.dancefloor']).toBe(-0.5); // DISLIKE Sub Focus (secondary)

      // Facet scores should reflect preferences
      expect(facetScores['melodic']).toBe(1.0); // LIKE Netsky
      expect(facetScores['vocals']).toBe(0.5); // LIKE Netsky
      expect(facetScores['dark']).toBe(-1.0); // DISLIKE Sub Focus

      // Genre score should be PROTECTED (not negative despite dislike)
      expect(genreScores['dnb']).toBeGreaterThanOrEqual(0);
    });

    it('should apply genre guard protection', async () => {
      const feedbacks = [
        {
          id: 'f1',
          action: FeedbackAction.LIKE,
          artist: mockNetsky, // Liquid DnB - creates positive subgenre
        },
        {
          id: 'f2',
          action: FeedbackAction.DISLIKE,
          artist: mockSubFocus, // Neuro DnB - would make genre negative
        },
        // Add more dislikes to try to make genre negative
        {
          id: 'f3',
          action: FeedbackAction.DISLIKE,
          artist: {
            ...mockSubFocus,
            id: 'subfocus2',
            name: 'Another Neuro Artist',
          },
        },
      ];

      jest
        .spyOn(prismaService.feedback, 'findMany')
        .mockResolvedValue(feedbacks as any);
      jest.spyOn(prismaService.userGenreProfile, 'upsert').mockImplementation(
        async ({ create, update }) =>
          ({
            userId: 'user1',
            genreScores: create?.genreScores || update?.genreScores,
            subgenreScores: create?.subgenreScores || update?.subgenreScores,
            facetScores: create?.facetScores || update?.facetScores,
            updatedAt: new Date(),
          }) as any,
      );

      const result = await service.updateUserProfile('user1');

      const genreScores = result.genreScores as any;
      const subgenreScores = result.subgenreScores as any;

      // DnB genre should be protected because liquid is positive
      expect(subgenreScores['dnb.liquid']).toBe(1.0); // Positive
      expect(genreScores['dnb']).toBe(0); // Protected, not negative
    });

    it('should allow genre to be negative if no positive subgenres', async () => {
      const feedbacks = [
        {
          id: 'f1',
          action: FeedbackAction.DISLIKE,
          artist: mockSubFocus, // Neuro DnB
        },
        {
          id: 'f2',
          action: FeedbackAction.DISLIKE,
          artist: {
            ...mockSubFocus,
            id: 'subfocus2',
            subgenres: [{ subgenreId: 'dnb.jumpup', weight: 1.0 }],
          },
        },
      ];

      jest
        .spyOn(prismaService.feedback, 'findMany')
        .mockResolvedValue(feedbacks as any);
      jest.spyOn(prismaService.userGenreProfile, 'upsert').mockImplementation(
        async ({ create, update }) =>
          ({
            userId: 'user1',
            genreScores: create?.genreScores || update?.genreScores,
            subgenreScores: create?.subgenreScores || update?.subgenreScores,
            facetScores: create?.facetScores || update?.facetScores,
            updatedAt: new Date(),
          }) as any,
      );

      const result = await service.updateUserProfile('user1');

      const genreScores = result.genreScores as any;

      // DnB genre can be negative because no positive subgenres
      expect(genreScores['dnb']).toBeLessThan(0);
    });
  });

  describe('getTopSubgenres', () => {
    it('should return top subgenres with details', async () => {
      const mockProfile = {
        userId: 'user1',
        genreScores: {},
        subgenreScores: {
          'dnb.liquid': 2.0,
          'dnb.neuro': -1.5,
          'techno.melodic': 1.0,
        },
        facetScores: {},
      };

      const mockSubgenres = [
        {
          id: 'dnb.liquid',
          label: 'Liquid Drum & Bass',
          genre: { id: 'dnb', label: 'Drum & Bass' },
        },
        {
          id: 'techno.melodic',
          label: 'Melodic Techno',
          genre: { id: 'techno', label: 'Techno' },
        },
      ];

      jest
        .spyOn(service, 'getUserProfile')
        .mockResolvedValue(mockProfile as any);
      jest
        .spyOn(prismaService.subGenre, 'findMany')
        .mockResolvedValue(mockSubgenres as any);

      const result = await service.getTopSubgenres('user1', 3);

      expect(result).toHaveLength(2);
      expect(result[0].score).toBe(2.0);
      expect(result[0].subgenre.label).toBe('Liquid Drum & Bass');
      expect(result[1].score).toBe(1.0);
      expect(result[1].subgenre.label).toBe('Melodic Techno');
    });
  });

  describe('getTopFacets', () => {
    it('should return top facets with details', async () => {
      const mockProfile = {
        userId: 'user1',
        genreScores: {},
        subgenreScores: {},
        facetScores: {
          melodic: 2.5,
          dark: -1.0,
          vocals: 1.5,
        },
      };

      const mockFacets = [
        { id: 'melodic', label: 'Melodic' },
        { id: 'vocals', label: 'Vocals' },
      ];

      jest
        .spyOn(service, 'getUserProfile')
        .mockResolvedValue(mockProfile as any);
      jest
        .spyOn(prismaService.facet, 'findMany')
        .mockResolvedValue(mockFacets as any);

      const result = await service.getTopFacets('user1', 3);

      expect(result).toHaveLength(2);
      expect(result[0].score).toBe(2.5);
      expect(result[0].facet.label).toBe('Melodic');
      expect(result[1].score).toBe(1.5);
      expect(result[1].facet.label).toBe('Vocals');
    });
  });
});
