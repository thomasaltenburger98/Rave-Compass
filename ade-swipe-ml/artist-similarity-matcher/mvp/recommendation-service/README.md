# Recommendation Service MVP

Hybrid Artist-Genre matching recommendation engine for Rave Compass.

## 🆕 NEW: Artist Sampling System

**Hybrid Clustering-Based Sampling for User Onboarding**

The recommendation service now includes a sophisticated artist sampling system for onboarding:
- ✅ **3-Phase Adaptive Sampling** (Exploration → Refinement → Precision)
- ✅ **K-Means Clustering** on 1,719 artists with 315 genres
- ✅ **100% Cluster Coverage** in exploration phase
- ✅ **90+ Genres Discovered** per user after 200 feedbacks

**📚 Documentation:**
- **Quick Start:** See `QUICKSTART.md`
- **Full API Docs:** See `ARTIST_SAMPLER_README.md`
- **Implementation Details:** See `IMPLEMENTATION_SUMMARY.md`

**🚀 Try It:**
```bash
# Run test suite
python3 test_artist_sampler.py

# Interactive demo
python3 demo_interactive.py
```

---

## Architecture

- **Recommendation Algorithm**: Hybrid Artist-Genre Matching (Approach 2 from ML_CONCEPT.md)
- **Sampling Algorithm**: Hybrid Clustering-Based Sampling (Approach 3 from ARTIST_SAMPLING_STRATEGY.md)
- **Framework**: FastAPI
- **Database**: PostgreSQL (via main backend)
- **Data Sources**:
  - User feedback: PostgreSQL `UserArtistFeedback` table
  - Artist genres: `artists_genres.json`
  - Event lineups: `event_artists.json` + PostgreSQL `Lineup` table

## Setup

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Configure Environment

Copy `.env.example` to `.env` and update:

```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL`: PostgreSQL connection string from main backend
- `ARTIST_GENRES_PATH`: Path to `artists_genres.json`
- `EVENT_ARTISTS_PATH`: Path to `event_artists.json`

### 3. Run Service

#### Development (local)

```bash
uvicorn main:app --reload --port 8000
```

#### Production (Docker)

```bash
docker-compose up -d
```

Service runs on http://localhost:8001

## API Endpoints

### POST /api/v1/recommend

Generate personalized event recommendations.

**Request:**
```json
{
  "user_id": "clx123abc",
  "top_k": 20,
  "festival_id": "ade2025",
  "min_score": 0.0,
  "exclude_event_ids": []
}
```

**Response:**
```json
[
  {
    "event_id": "2707354",
    "score": 0.87,
    "artist_score": 0.4,
    "genre_score": 0.85,
    "matched_artists": ["artist_123", "artist_456"],
    "matched_artists_count": 2,
    "top_genres": ["dub techno", "minimal techno"],
    "explanation": "2 artists you like + 85% genre match (dub techno, minimal techno)"
  }
]
```

### GET /api/v1/health

Health check endpoint.

### GET /api/v1/stats

Service statistics (user count, event count, etc.).

## Configuration

### Recommendation Parameters

- `ALPHA` (default: 0.7): Weight for artist matching vs genre matching
  - Higher = prioritize direct artist matches
  - Lower = prioritize genre similarity
- `DISLIKE_PENALTY` (default: -0.5): Score penalty for events with disliked artists
- `MIN_FEEDBACKS_FOR_RECOMMENDATIONS` (default: 3): Minimum user feedbacks required

## Algorithm Details

### Hybrid Scoring Formula

```
final_score = α × artist_score + (1-α) × genre_score

where:
- artist_score = liked_artists_in_lineup / lineup_size (or penalty if disliked)
- genre_score = cosine_similarity(user_genre_profile, event_genre_profile)
- α = 0.7 (configurable)
```

### Cold Start Handling

Users with < 3 feedbacks receive empty recommendations (can be extended to return popular events).

## Performance

- **Latency**: ~20-50ms per request (1000 events)
- **Memory**: ~10MB for data structures
- **Scalability**: Single instance handles 100+ concurrent users

## Next Steps (Post-MVP)

1. Redis caching for user/event profiles
2. TF-IDF genre weighting
3. Collaborative filtering
4. Embedding-based recommendations (Month 2-3)
