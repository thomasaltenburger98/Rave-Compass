# Enhanced Fine-Grained Recommendation System

## Overview

The enhanced system prevents entire genres from being penalized by working with **SubGenres** and **Facets** instead of broad categories. This ensures that disliking Sub Focus (DnB Neuro) doesn't negatively impact Liquid DnB artists like Netsky.

## Key Features

### 🎯 **Fine-Grained Classification**
- **SubGenres**: Specific styles within main genres (e.g., `dnb.liquid`, `dnb.neuro`)
- **Facets**: Cross-genre characteristics (e.g., `melodic`, `dark`, `vocals`)
- **Genre Protection**: Main genres can't go negative if any subgenre is positive

### 🔒 **Genre Guard Protection**
Prevents entire genres from being penalized when user likes some subgenres:
```typescript
// If user likes Netsky (dnb.liquid) but dislikes Sub Focus (dnb.neuro)
// The main "dnb" genre score cannot go below 0
```

## Data Structure

### Enhanced Taxonomy
```
Main Genres:
├── dnb (Drum & Bass)
│   ├── dnb.liquid (Liquid DnB)
│   ├── dnb.neuro (Neurofunk) 
│   ├── dnb.jumpup (Jump Up)
│   └── dnb.dancefloor (Dancefloor DnB)
├── techno
│   ├── techno.peak (Peak Time)
│   ├── techno.melodic (Melodic)
│   ├── techno.hypnotic (Hypnotic)
│   └── techno.hard (Hard Techno)
└── ...

Facets (cross-genre):
├── melodic
├── dark
├── energetic
├── vocals / no-vocals
├── anthemic
├── minimal
├── groovy
└── atmospheric
```

### Artist Tagging Example
```javascript
// Sub Focus
{
  name: "Sub Focus",
  genreId: "dnb",
  subgenres: [
    { subgenreId: "dnb.neuro", weight: 1.0 },
    { subgenreId: "dnb.dancefloor", weight: 0.5 }
  ],
  facets: [
    { facetId: "dark", weight: 1.0 },
    { facetId: "energetic", weight: 0.5 },
    { facetId: "no-vocals", weight: 0.25 }
  ]
}

// Netsky
{
  name: "Netsky",
  genreId: "dnb",
  subgenres: [
    { subgenreId: "dnb.liquid", weight: 1.0 }
  ],
  facets: [
    { facetId: "melodic", weight: 1.0 },
    { facetId: "vocals", weight: 0.5 },
    { facetId: "anthemic", weight: 0.25 }
  ]
}
```

## Feedback Scoring Rules

### User Profile Structure
```javascript
{
  genreScores: {      // Weak impact, protected by guard
    "dnb": 0.2,
    "techno": 1.5
  },
  subgenreScores: {   // STRONG impact
    "dnb.liquid": 2.0,
    "dnb.neuro": -1.5,
    "techno.melodic": 1.8
  },
  facetScores: {      // STRONG impact
    "melodic": 2.3,
    "dark": -1.2,
    "vocals": 0.8
  }
}
```

### Scoring Algorithm

#### LIKE Artist:
- **SubGenres**: `+1.0`, `+0.5`, `+0.25` (by weight)
- **Facets**: `+1.0`, `+0.5`, `+0.25` (by weight)  
- **Main Genre**: `+0.3` (small boost)

#### DISLIKE Artist:
- **SubGenres**: `-1.0`, `-0.5`, `-0.25` (by weight)
- **Facets**: `-1.0`, `-0.5`, `-0.25` (by weight)
- **Main Genre**: `-0.1` (minimal penalty, protected by guard)

#### Genre Guard Protection:
```typescript
// If any subgenre in a main genre has positive score
// Then main genre score cannot go below 0

if (hasPositiveSubgenre('dnb') && genreScores['dnb'] < 0) {
  genreScores['dnb'] = 0; // Protected!
}
```

## Recommendation Algorithm

### Artist Scoring
```typescript
function calculateArtistScore(artist, userProfile) {
  let score = 0;
  
  // SubGenre impact (STRONG)
  for (subgenre of artist.subgenres) {
    score += subgenre.weight * userProfile.subgenreScores[subgenre.id];
  }
  
  // Facet impact (STRONG)  
  for (facet of artist.facets) {
    score += facet.weight * userProfile.facetScores[facet.id];
  }
  
  // Genre bonus (WEAK)
  score += userProfile.genreScores[artist.genreId] * 0.2;
  
  return score;
}
```

### Exploration Slots
Every 7th recommendation is an "exploration" from the same main genre but different subgenres:
```typescript
// If user dislikes neuro but likes liquid
// Exploration might suggest: jump-up or dancefloor DnB
```

## API Endpoints

### Enhanced Feedback
```bash
# Same as before, but now updates fine-grained profile
POST /api/feedback
{
  "userId": "user123",
  "artistId": "subfocus1",
  "action": "DISLIKE"
}

# New: Artist-specific feedback with source tracking
POST /api/feedback/artist
{
  "userId": "user123",
  "artistId": "subfocus1",
  "action": "DISLIKE",
  "source": "swipe"
}
```

### Enhanced Profile Access
```bash
# Get detailed profile
GET /api/feedback/user/user123/profile
# Returns: { genreScores, subgenreScores, facetScores }

# Get top subgenres
GET /api/feedback/user/user123/top-subgenres?limit=5

# Get top facets  
GET /api/feedback/user/user123/top-facets?limit=5
```

### Enhanced Recommendations
```bash
# Get artist recommendations (now with fine-grained reasoning)
GET /api/recommend/artists?userId=user123&limit=10
# Response includes detailed reasons:
# "Matches your taste: Liquid Drum & Bass + Melodic style"

# New: Persistent recommendation storage
GET /api/recommend/user/user123
# Get saved recommendations for user

POST /api/recommend/save
{
  "userId": "user123",
  "eventId": "event456",
  "score": 0.85,
  "evidence": [...]
}
```

### Enhanced Ingestion
```bash
# Enrich artists with SubGenres + Facets
POST /api/ingestion/artist/artist123/enrich-enhanced

# Batch enrich all artists
POST /api/ingestion/artists/enrich-enhanced

# Test DnB classification
GET /api/ingestion/test/dnb
```

## Testing the System

### Critical Test Case: DnB Fine-Grained Recommendations

```javascript
// 1. User likes Netsky (liquid) and LTJ Bukem (liquid)
// 2. User dislikes Sub Focus (neuro) and Noisia (neuro)
// 3. System should:
//    - Recommend other liquid artists highly
//    - Rank neuro artists low
//    - Keep main "dnb" genre protected (>= 0)
//    - Show detailed reasons mentioning specific subgenres
```

### Run Tests
```bash
# Unit tests for genre mapping
npm test enhanced-genre-mapper.service.spec

# Unit tests for feedback scoring + genre guard
npm test enhanced-feedback.service.spec  

# Integration test for full DnB flow
npm test enhanced-recommendation-flow.e2e-spec
```

## Migration from Old System

### Database Migration
```bash
# Schema updates: removed Song models, added new recommendation models
# Old ArtistGenre table is replaced by ArtistSubgenre + ArtistFacet
# Old UserGenreProfile.scores becomes three separate JSON fields
# New: EventGenre, EventFacet, UserArtistFeedback, Recommendation models

npx prisma migrate dev --name update-schema-new-models
```

### Backward Compatibility
- Old recommendation endpoints still work
- Enhanced endpoints provide more detailed results
- Gradual migration possible via dual endpoints

## Configuration

### Whitelist Control
All SubGenres and Facets are controlled via whitelists in:
- `EnhancedGenreMapperService` (mapping rules)
- `EnhancedGptService` (GPT schema validation)
- Seed scripts (taxonomy creation)

### External API Integration
- **MusicBrainz**: Maps tags to SubGenres + Facets
- **Last.fm**: Uses artist tags + similar artists
- **GPT Fallback**: Strict schema validation, only allowed IDs
- **Aggregation**: Combines multiple sources, averages weights

## Performance Considerations

- **Caching**: (optional) Redis cache for artist profiles
- **Batch Updates**: Profile updates every 5 feedbacks
- **Rate Limiting**: External API calls throttled
- **Indexing**: Database indexes on subgenreId, facetId

## Production Deployment

1. **Run Migration**: `npx prisma migrate deploy`
2. **Seed Taxonomy**: `npx prisma db seed`
3. **Enrich Artists**: `POST /api/ingestion/artists/enrich-enhanced`
4. **Monitor**: Check `/api/ingestion/stats/enhanced` for coverage
5. **Test**: Use `/api/ingestion/test/dnb` to verify DnB classification

## Limitations

- **Fixed Taxonomy**: SubGenres/Facets are controlled, not dynamic
- **Weight Limits**: Max 3 SubGenres, 3 Facets per artist
- **Language**: English-only tags currently supported
- **Complexity**: More complex than simple genre system

## Success Metrics

✅ **No Genre Punishment**: Liking liquid DnB doesn't penalize all DnB  
✅ **Fine-Grained Control**: Neuro vs Liquid treated separately  
✅ **Protection Rules**: Genre guard prevents over-penalization  
✅ **Detailed Reasons**: Users understand why artists are recommended  
✅ **Exploration**: System suggests alternatives within same genre  

## Example Flow

```bash
# 1. User dislikes Sub Focus
curl -X POST /api/feedback -d '{"userId":"user1","artistId":"subfocus","action":"DISLIKE"}'

# 2. User likes Netsky  
curl -X POST /api/feedback -d '{"userId":"user1","artistId":"netsky","action":"LIKE"}'

# 3. Check profile - dnb.neuro negative, dnb.liquid positive, main dnb protected
curl /api/feedback/user/user1/profile

# 4. Get recommendations - liquid artists ranked high, neuro artists low
curl '/api/recommend/artists?userId=user1&limit=10'

# 5. Verify reason mentions specific subgenres
# Response: "Matches your taste: Liquid Drum & Bass + Melodic style"
```

This enhanced system ensures **precise, fair recommendations** that respect user preferences at the subgenre level while protecting broader musical categories from unfair penalization.

## System Updates (September 2024)

### Removed Models
- **Song & SongArtist**: No longer used, removed from schema

### New Models Added
- **EventGenre & EventFacet**: Store pre-computed genre/facet weights for events based on lineup analysis
- **UserArtistFeedback**: Extended artist feedback with source tracking and more granular control
- **Recommendation & RecommendationEvidence**: Persistent storage of recommendations with detailed reasoning

### Enhanced Features
- **Event Tagging**: Events now have direct genre/facet associations with weights
- **Recommendation Persistence**: Save and retrieve recommendation history with evidence
- **Source Tracking**: Track where user feedback originated (swipe, manual, etc.)
- **Evidence-Based Explanations**: Detailed breakdown of why specific recommendations were made

### Database Changes
- Migration: `20250914111651_update_schema_new_models`
- New seed data includes EventGenre/EventFacet relationships and sample UserArtistFeedback
- Updated cleanup order to respect foreign key constraints
