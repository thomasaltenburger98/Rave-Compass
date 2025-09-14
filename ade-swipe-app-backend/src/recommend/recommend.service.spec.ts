import { Test, TestingModule } from '@nestjs/testing';
import { RecommendService } from './recommend.service';
import { PrismaService } from '../prisma/prisma.service';
import { FeedbackService } from '../feedback/feedback.service';

describe('RecommendService', () => {
  let service: RecommendService;
  let prismaService: PrismaService;
  let feedbackService: FeedbackService;

  const mockUserProfile = {
    userId: 'user1',
    scores: {
      'techno.peak': 3.0,
      'techno.melodic': 1.5,
      'house.tech': -1.0,
      'dnb.liquid': -2.0,
    },
  };

  const mockArtists = [
    {
      id: 'artist1',
      name: 'Charlotte de Witte',
      genres: [
        {
          genreId: 'techno.peak',
          weight: 1.0,
          genre: { id: 'techno.peak', label: 'Peak Time Techno' },
        },
        {
          genreId: 'techno.hard',
          weight: 0.5,
          genre: { id: 'techno.hard', label: 'Hard Techno' },
        },
      ],
    },
    {
      id: 'artist2',
      name: 'Fisher',
      genres: [
        {
          genreId: 'house.tech',
          weight: 1.0,
          genre: { id: 'house.tech', label: 'Tech House' },
        },
      ],
    },
    {
      id: 'artist3',
      name: 'Tale of Us',
      genres: [
        {
          genreId: 'techno.melodic',
          weight: 1.0,
          genre: { id: 'techno.melodic', label: 'Melodic Techno' },
        },
      ],
    },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecommendService,
        {
          provide: PrismaService,
          useValue: {
            feedback: {
              findMany: jest.fn(),
            },
            artist: {
              findMany: jest.fn(),
              findUnique: jest.fn(),
            },
            event: {
              findMany: jest.fn(),
              findUnique: jest.fn(),
            },
          },
        },
        {
          provide: FeedbackService,
          useValue: {
            getUserProfile: jest.fn(),
            getTopGenres: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<RecommendService>(RecommendService);
    prismaService = module.get<PrismaService>(PrismaService);
    feedbackService = module.get<FeedbackService>(FeedbackService);
  });

  describe('scoreArtist', () => {
    it('should calculate positive score for liked genres', async () => {
      jest
        .spyOn(feedbackService, 'getUserProfile')
        .mockResolvedValue(mockUserProfile);
      jest
        .spyOn(prismaService.artist, 'findUnique')
        .mockResolvedValue(mockArtists[0] as any);

      const score = await service.scoreArtist('user1', 'artist1');

      // techno.peak: 1.0 * 3.0 = 3.0
      // techno.hard: 0.5 * 0 = 0
      // Total: 3.0
      expect(score).toBe(3.0);
    });

    it('should calculate negative score for disliked genres', async () => {
      jest
        .spyOn(feedbackService, 'getUserProfile')
        .mockResolvedValue(mockUserProfile);
      jest
        .spyOn(prismaService.artist, 'findUnique')
        .mockResolvedValue(mockArtists[1] as any);

      const score = await service.scoreArtist('user1', 'artist2');

      // house.tech: 1.0 * -1.0 = -1.0
      expect(score).toBe(-1.0);
    });

    it('should return 0 for artist not found', async () => {
      jest
        .spyOn(feedbackService, 'getUserProfile')
        .mockResolvedValue(mockUserProfile);
      jest.spyOn(prismaService.artist, 'findUnique').mockResolvedValue(null);

      const score = await service.scoreArtist('user1', 'nonexistent');

      expect(score).toBe(0);
    });
  });

  describe('scoreEvent', () => {
    it('should calculate event score as average of top artists', async () => {
      const mockEvent = {
        id: 'event1',
        name: 'Techno Night',
        lineup: [
          { artist: mockArtists[0] }, // Score: 3.0
          { artist: mockArtists[2] }, // Score: 1.5
          { artist: mockArtists[1] }, // Score: -1.0
        ],
      };

      jest
        .spyOn(feedbackService, 'getUserProfile')
        .mockResolvedValue(mockUserProfile);
      jest
        .spyOn(prismaService.event, 'findUnique')
        .mockResolvedValue(mockEvent as any);

      const score = await service.scoreEvent('user1', 'event1');

      // Top 3 average: (3.0 + 1.5 + -1.0) / 3 = 1.17
      expect(score).toBeCloseTo(1.17, 1);
    });

    it('should return 0 for event with no lineup', async () => {
      const mockEvent = {
        id: 'event2',
        name: 'Empty Event',
        lineup: [],
      };

      jest
        .spyOn(feedbackService, 'getUserProfile')
        .mockResolvedValue(mockUserProfile);
      jest
        .spyOn(prismaService.event, 'findUnique')
        .mockResolvedValue(mockEvent as any);

      const score = await service.scoreEvent('user1', 'event2');

      expect(score).toBe(0);
    });
  });

  describe('recommendArtists', () => {
    it('should exclude already seen artists', async () => {
      const mockFeedback = [
        { artistId: 'artist1', action: 'LIKE' },
        { artistId: 'artist2', action: 'DISLIKE' },
      ];

      jest
        .spyOn(feedbackService, 'getUserProfile')
        .mockResolvedValue(mockUserProfile);
      jest.spyOn(feedbackService, 'getTopGenres').mockResolvedValue([
        {
          genre: { id: 'techno.peak', label: 'Peak Time Techno' },
          score: 3.0,
        },
      ]);
      jest
        .spyOn(prismaService.feedback, 'findMany')
        .mockResolvedValue(mockFeedback as any);
      jest
        .spyOn(prismaService.artist, 'findMany')
        .mockResolvedValue([mockArtists[2]] as any);

      const recommendations = await service.recommendArtists({
        userId: 'user1',
        limit: 10,
      });

      expect(recommendations).toHaveLength(1);
      expect(recommendations[0].artist.id).toBe('artist3');
    });

    it('should return popular artists for users without profile', async () => {
      jest.spyOn(feedbackService, 'getUserProfile').mockResolvedValue({
        userId: 'user2',
        scores: {},
      });
      jest
        .spyOn(prismaService.artist, 'findMany')
        .mockResolvedValue(mockArtists as any);

      const recommendations = await service.recommendArtists({
        userId: 'user2',
        limit: 3,
      });

      expect(recommendations).toHaveLength(3);
      expect(recommendations[0].reason).toBe('Popular artist');
    });
  });
});
