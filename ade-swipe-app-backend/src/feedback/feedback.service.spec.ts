import { Test, TestingModule } from '@nestjs/testing';
import { FeedbackService } from './feedback.service';
import { PrismaService } from '../prisma/prisma.service';
import { ArtistsService } from '../artists/artists.service';
import { FeedbackAction } from '@prisma/client';
import { ConflictException } from '@nestjs/common';

describe('FeedbackService', () => {
  let service: FeedbackService;
  let prismaService: PrismaService;

  const mockArtist = {
    id: 'artist1',
    name: 'Test Artist',
    genres: [
      { genreId: 'techno.peak', weight: 1.0 },
      { genreId: 'techno.melodic', weight: 0.5 },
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
            genre: {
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

  describe('create', () => {
    it('should create new feedback', async () => {
      const dto = {
        userId: 'user1',
        artistId: 'artist1',
        action: FeedbackAction.LIKE,
      };

      jest.spyOn(prismaService.feedback, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prismaService.feedback, 'create').mockResolvedValue({
        id: 'feedback1',
        ...dto,
        createdAt: new Date(),
        artist: mockArtist,
      } as any);

      const result = await service.create(dto);

      expect(result.id).toBe('feedback1');
      expect(prismaService.feedback.create).toHaveBeenCalledWith({
        data: dto,
        include: expect.any(Object),
      });
    });

    it('should update existing feedback if action changed', async () => {
      const dto = {
        userId: 'user1',
        artistId: 'artist1',
        action: FeedbackAction.DISLIKE,
      };

      const existing = {
        id: 'feedback1',
        userId: 'user1',
        artistId: 'artist1',
        action: FeedbackAction.LIKE,
      };

      jest
        .spyOn(prismaService.feedback, 'findUnique')
        .mockResolvedValue(existing as any);
      jest.spyOn(prismaService.feedback, 'update').mockResolvedValue({
        ...existing,
        action: FeedbackAction.DISLIKE,
      } as any);

      const result = await service.create(dto);

      expect(prismaService.feedback.update).toHaveBeenCalled();
      expect(result.action).toBe(FeedbackAction.DISLIKE);
    });

    it('should throw ConflictException if feedback exists with same action', async () => {
      const dto = {
        userId: 'user1',
        artistId: 'artist1',
        action: FeedbackAction.LIKE,
      };

      jest.spyOn(prismaService.feedback, 'findUnique').mockResolvedValue({
        id: 'feedback1',
        ...dto,
      } as any);

      await expect(service.create(dto)).rejects.toThrow(ConflictException);
    });
  });

  describe('updateUserProfile', () => {
    it('should calculate correct genre scores for likes', async () => {
      const feedbacks = [
        {
          id: 'f1',
          action: FeedbackAction.LIKE,
          artist: {
            genres: [
              { genreId: 'techno.peak', weight: 1.0 },
              { genreId: 'techno.melodic', weight: 0.5 },
            ],
          },
        },
        {
          id: 'f2',
          action: FeedbackAction.LIKE,
          artist: {
            genres: [{ genreId: 'techno.peak', weight: 1.0 }],
          },
        },
      ];

      jest
        .spyOn(prismaService.feedback, 'findMany')
        .mockResolvedValue(feedbacks as any);
      jest.spyOn(prismaService.userGenreProfile, 'upsert').mockResolvedValue({
        userId: 'user1',
        scores: {
          'techno.peak': 2.0,
          'techno.melodic': 0.5,
        },
      } as any);

      const result = await service.updateUserProfile('user1');

      expect(result.scores).toEqual({
        'techno.peak': 2.0,
        'techno.melodic': 0.5,
      });
    });

    it('should calculate correct genre scores for dislikes', async () => {
      const feedbacks = [
        {
          id: 'f1',
          action: FeedbackAction.DISLIKE,
          artist: {
            genres: [{ genreId: 'house.tech', weight: 1.0 }],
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
            scores: create?.scores || update?.scores,
            updatedAt: new Date(),
          }) as any,
      );

      const result = await service.updateUserProfile('user1');

      expect(result.scores['house.tech']).toBe(-0.7);
    });

    it('should return null for user with no feedbacks', async () => {
      jest.spyOn(prismaService.feedback, 'findMany').mockResolvedValue([]);

      const result = await service.updateUserProfile('user1');

      expect(result).toBeNull();
    });
  });

  describe('getTopGenres', () => {
    it('should return top genres sorted by score', async () => {
      const profile = {
        userId: 'user1',
        scores: {
          'techno.peak': 3.0,
          'house.tech': -1.0,
          'techno.melodic': 2.0,
          'trance.uplifting': 1.0,
        },
      };

      const genres = [
        { id: 'techno.peak', label: 'Peak Time Techno' },
        { id: 'techno.melodic', label: 'Melodic Techno' },
        { id: 'trance.uplifting', label: 'Uplifting Trance' },
      ];

      jest.spyOn(service, 'getUserProfile').mockResolvedValue(profile as any);
      jest
        .spyOn(prismaService.genre, 'findMany')
        .mockResolvedValue(genres as any);

      const result = await service.getTopGenres('user1', 3);

      expect(result).toHaveLength(3);
      expect(result[0].score).toBe(3.0);
      expect(result[1].score).toBe(2.0);
      expect(result[2].score).toBe(1.0);
    });
  });
});
