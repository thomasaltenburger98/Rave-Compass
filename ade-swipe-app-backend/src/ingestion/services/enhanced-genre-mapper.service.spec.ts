import { Test, TestingModule } from '@nestjs/testing';
import { EnhancedGenreMapperService } from './enhanced-genre-mapper.service';

describe('EnhancedGenreMapperService', () => {
  let service: EnhancedGenreMapperService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [EnhancedGenreMapperService],
    }).compile();

    service = module.get<EnhancedGenreMapperService>(
      EnhancedGenreMapperService,
    );
  });

  describe('mapTagsToEnhancedGenres', () => {
    it('should map liquid dnb tags correctly', () => {
      const tags = ['liquid dnb', 'melodic', 'vocals'];
      const result = service.mapTagsToEnhancedGenres(tags);

      expect(result.subgenres).toHaveLength(1);
      expect(result.subgenres[0]).toEqual({
        subgenreId: 'dnb.liquid',
        weight: 1.0,
      });

      expect(result.facets).toHaveLength(2);
      expect(result.facets[0].facetId).toBe('melodic');
      expect(result.facets[1].facetId).toBe('vocals');

      expect(result.mainGenre).toBe('dnb');
    });

    it('should map neurofunk tags correctly', () => {
      const tags = ['neurofunk', 'dark', 'minimal'];
      const result = service.mapTagsToEnhancedGenres(tags);

      expect(result.subgenres).toHaveLength(1);
      expect(result.subgenres[0]).toEqual({
        subgenreId: 'dnb.neuro',
        weight: 1.0,
      });

      expect(result.facets).toContainEqual({
        facetId: 'dark',
        weight: 1.0,
      });
      expect(result.facets).toContainEqual({
        facetId: 'minimal',
        weight: 0.5,
      });

      expect(result.mainGenre).toBe('dnb');
    });

    it('should separate melodic techno from hard techno', () => {
      const melodicTags = ['melodic techno', 'atmospheric'];
      const hardTags = ['hard techno', 'dark', 'energetic'];

      const melodicResult = service.mapTagsToEnhancedGenres(melodicTags);
      const hardResult = service.mapTagsToEnhancedGenres(hardTags);

      // Melodic should map to different subgenre than hard
      expect(melodicResult.subgenres[0].subgenreId).toBe('techno.melodic');
      expect(hardResult.subgenres[0].subgenreId).toBe('techno.hard');

      // But both should have same main genre
      expect(melodicResult.mainGenre).toBe('techno');
      expect(hardResult.mainGenre).toBe('techno');
    });

    it('should handle mixed genre tags', () => {
      const tags = ['melodic techno', 'progressive house', 'atmospheric'];
      const result = service.mapTagsToEnhancedGenres(tags);

      expect(result.subgenres).toHaveLength(2);
      expect(result.subgenres.map((s) => s.subgenreId)).toContain(
        'techno.melodic',
      );
      expect(result.subgenres.map((s) => s.subgenreId)).toContain(
        'house.progressive',
      );
    });

    it('should normalize weights correctly', () => {
      const tags = ['tech house', 'groovy', 'driving'];
      const result = service.mapTagsToEnhancedGenres(tags);

      expect(result.subgenres[0].weight).toBe(1.0);
      expect(result.facets[0].weight).toBe(1.0);
      if (result.facets[1]) {
        expect(result.facets[1].weight).toBe(0.5);
      }
    });

    it('should limit to max 3 subgenres and 3 facets', () => {
      const tags = [
        'techno',
        'melodic techno',
        'hard techno',
        'peak time techno',
        'melodic',
        'dark',
        'energetic',
        'atmospheric',
        'driving',
      ];
      const result = service.mapTagsToEnhancedGenres(tags);

      expect(result.subgenres.length).toBeLessThanOrEqual(3);
      expect(result.facets.length).toBeLessThanOrEqual(3);
    });
  });

  describe('aggregateEnhancedMappings', () => {
    it('should aggregate multiple sources correctly', () => {
      const mapping1 = {
        subgenres: [{ subgenreId: 'dnb.liquid', weight: 1.0 }],
        facets: [{ facetId: 'melodic', weight: 1.0 }],
        mainGenre: 'dnb',
      };

      const mapping2 = {
        subgenres: [{ subgenreId: 'dnb.liquid', weight: 0.5 }],
        facets: [
          { facetId: 'melodic', weight: 0.5 },
          { facetId: 'vocals', weight: 1.0 },
        ],
        mainGenre: 'dnb',
      };

      const result = service.aggregateEnhancedMappings([mapping1, mapping2]);

      expect(result.subgenres).toHaveLength(1);
      expect(result.subgenres[0].subgenreId).toBe('dnb.liquid');
      expect(result.subgenres[0].weight).toBe(1.0); // Normalized

      expect(result.facets).toHaveLength(2);
      expect(result.mainGenre).toBe('dnb');
    });
  });
});
