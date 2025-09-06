import { Test, TestingModule } from '@nestjs/testing';
import { GenreMapperService } from './genre-mapper.service';

describe('GenreMapperService', () => {
  let service: GenreMapperService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GenreMapperService],
    }).compile();

    service = module.get<GenreMapperService>(GenreMapperService);
  });

  describe('mapTagsToGenres', () => {
    it('should map techno tags correctly', () => {
      const tags = ['techno', 'peak time techno', 'driving'];
      const result = service.mapTagsToGenres(tags);
      
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        genreId: 'techno.peak',
        weight: 1.0,
      });
    });

    it('should map house tags correctly', () => {
      const tags = ['tech house', 'house', 'groove'];
      const result = service.mapTagsToGenres(tags);
      
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        genreId: 'house.tech',
        weight: 1.0,
      });
    });

    it('should map multiple genres with correct weights', () => {
      const tags = ['melodic techno', 'progressive house', 'deep house'];
      const result = service.mapTagsToGenres(tags);
      
      expect(result).toHaveLength(3);
      expect(result[0].weight).toBe(1.0);
      expect(result[1].weight).toBe(0.5);
      expect(result[2].weight).toBe(0.25);
    });

    it('should return empty array for unknown tags', () => {
      const tags = ['rock', 'pop', 'jazz'];
      const result = service.mapTagsToGenres(tags);
      
      expect(result).toEqual([]);
    });

    it('should handle mixed known and unknown tags', () => {
      const tags = ['rock', 'techno', 'jazz', 'trance'];
      const result = service.mapTagsToGenres(tags);
      
      expect(result).toHaveLength(2);
      expect(result.map(r => r.genreId)).toContain('techno.peak');
      expect(result.map(r => r.genreId)).toContain('trance.uplifting');
    });
  });

  describe('mapMusicBrainzTags', () => {
    it('should prioritize tags with higher counts', () => {
      const tags = [
        { name: 'house', count: 50 },
        { name: 'techno', count: 100 },
        { name: 'trance', count: 25 },
      ];
      const result = service.mapMusicBrainzTags(tags);
      
      expect(result[0].genreId).toBe('techno.peak');
      expect(result[0].weight).toBe(1.0);
    });
  });

  describe('aggregateMappings', () => {
    it('should average weights from multiple sources', () => {
      const mappings1 = [
        { genreId: 'techno.peak', weight: 1.0 },
        { genreId: 'house.tech', weight: 0.5 },
      ];
      const mappings2 = [
        { genreId: 'techno.peak', weight: 0.5 },
        { genreId: 'techno.melodic', weight: 1.0 },
      ];
      
      const result = service.aggregateMappings([mappings1, mappings2]);
      
      expect(result).toHaveLength(3);
      // techno.peak should be first (average: 0.75)
      expect(result[0].genreId).toBe('techno.peak');
      expect(result[0].weight).toBe(1.0); // normalized to 1.0
    });
  });
});
