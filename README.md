# Rave Compass

**Rave Compass** is a mobile app for discovering artists and events at the Amsterdam Dance Event (ADE). Swipe through tracks to build a taste profile, get personalized event recommendations, and plan your festival schedule — all in one place.

---

## Main Features

### 🎵 Artist Swipe Feed
Swipe right to like or left to skip artists. Each card plays a short audio preview while showing the artist's genre and mood tags. After 60 swipes the app offers to generate your personalized event results.

### 🎯 Personalized Event Recommendations
Based on your swipe history the app ranks events by how well their lineups and genre profiles match your taste. A dedicated "Personalized" filter toggle on the Discover screen switches between curated and standard event listings.

### 🔍 Event Discovery
Browse and search the full ADE event catalogue. Filter by genre, vibe, and sort by popularity or time. Infinite scroll loads more events on demand.

### 🗺️ Interactive Map
An interactive map (iOS) shows all events as pins. Filter by the same genre/vibe criteria used on the Discover screen; your liked events are highlighted separately.

### ❤️ Favorites
Save events you are interested in and view them in one place. Clash detection warns you when two liked events overlap in time.

### 🎼 Music Profile
After swiping, your taste profile is broken down into main genres, sub-genres, and mood facets (e.g. melodic, dark, energetic). You can review and adjust this profile at any time.

### 🚀 Onboarding
A multi-step onboarding flow guides new users through festival selection and an initial taste-calibration session before they reach the main app.

### 🔔 Push Notifications & Reminders
Opt-in push notifications (via Expo Notifications + Firebase) remind you about liked events before they start.

### 👤 Guest-First Authentication
Users start as anonymous guests (UUID-based) and can optionally upgrade to a full account with email and password. JWT access tokens (24 h) + refresh tokens (10 d) are used for all API calls.

### 🎪 Multi-Festival Support
Switch between different festivals from the Profile screen. The app reloads all data for the newly selected festival automatically.

---

## Tech Stack

### Frontend — `ade-swipe-app/`
| Technology | Purpose |
|---|---|
| React Native 0.81 + Expo SDK 53 | Cross-platform mobile app (iOS primary) |
| Expo Router v5 | File-based navigation |
| NativeWind v4 (Tailwind CSS) | Utility-first styling |
| Zustand v5 | State management (filter, likes, location, player, music profile, onboarding) |
| TanStack React Query v5 | Server state, caching, and background refetching |
| Expo AV | Native audio playback for track previews |
| React Native Reanimated v4 | Swipe gesture animations |
| Lottie React Native | Animated illustrations |
| Expo Location | GPS-based distance calculations |
| Expo Notifications | Push notification handling |
| Custom Apple Maps Native Module | Native iOS map rendering via Expo Modules API |

### Backend — `ade-swipe-app-backend/`
| Technology | Purpose |
|---|---|
| NestJS v11 | REST API framework |
| Prisma ORM v6 + PostgreSQL | Database access and schema management |
| Redis (IORedis) | API response caching |
| JWT + Passport.js | Authentication (guest + email/password) |
| Zod | Request validation |
| Firebase Admin | Push notification delivery |
| Expo Server SDK | Expo push notification targeting |
| NestJS Schedule | Cron jobs (e.g. ETA updates) |

### ML Service — `ade-swipe-ml/`
| Technology | Purpose |
|---|---|
| FastAPI + Uvicorn | HTTP API for recommendation and onboarding endpoints |
| scikit-learn | K-Means clustering, MultiLabelBinarizer |
| NumPy / SciPy | Vector operations and cosine similarity |
| PostgreSQL (psycopg2) | Direct database reads |
| Redis | Session state for active onboarding sessions |
| Pydantic v2 | Request/response validation |

---

## ML Methods

### 1. Cluster-Based Artist Sampling (Onboarding)
During onboarding the ML service clusters all artists in the database into **25 genre-based clusters** using K-Means. Artists are first encoded as binary genre vectors with `MultiLabelBinarizer`, then grouped by K-Means. The sampler runs in three adaptive phases:

| Phase | Feedback count | Strategy |
|---|---|---|
| Exploration | 0 – 60 | Wide sampling across all clusters |
| Refinement | 61 – 120 | Focus on top-5 liked clusters + light exploration |
| Precision | 121 – 200 | Narrow to top-3 clusters |

This ensures broad genre coverage early on before narrowing to the user's strongest preferences.

### 2. Hybrid Artist + Genre Recommender (Feed)
The swipe feed is powered by a **hybrid collaborative-filtering + content-based** model:

- **Stage 1 – Artist overlap scoring:** Counts how many liked or disliked artists appear in an event's lineup. Disliked artists apply an asymmetric penalty (configurable factor, default 0.5) to soften harsh penalization.
- **Stage 2 – Genre similarity scoring:** Builds a weighted genre vector from the user's liked artists and computes **cosine similarity** against the event's genre vector.
- **Combined score:** `score = α × artist_score + (1 − α) × genre_score` (default α = 0.7), then mapped to [0, 1] with a **sigmoid normalization** function.
- **Cold-start fallback:** Users with fewer than 3 feedbacks receive a pure genre-similarity ranking via `GenreBasedRecommender`.

### 3. Fine-Grained Sub-Genre + Facet Scoring (NestJS Recommendation Service)
Inside the NestJS backend a second scoring layer operates at a finer granularity than top-level genres:

- **Sub-genre scores** (e.g. `dnb.liquid`, `techno.melodic`) are updated incrementally with every swipe and carry the strongest weight.
- **Facet scores** (e.g. `melodic`, `dark`, `energetic`, `vocal`) add a cross-genre mood dimension.
- **Genre bonus** gives a small additional boost (×0.2 multiplier) when the artist's main genre is also well-liked.
- **Genre protection:** Disliking a sub-genre never penalizes the parent main genre, so a user who dislikes "techno.industrial" can still be recommended "techno.melodic".

### 4. Exploration Slots
Every **7th artist** in the recommendation feed is replaced by an *exploration candidate* — an artist from the same main genre but from different sub-genres that the user has not strongly disliked (score ≥ −0.5). This prevents the feed from converging too quickly into a narrow niche.

---

## Architecture Overview

```
┌─────────────────────┐        REST / JWT        ┌──────────────────────┐
│   React Native App  │ ◄────────────────────────► │   NestJS Backend     │
│  (Expo SDK 53, iOS) │                            │  (PostgreSQL, Redis) │
└─────────────────────┘                            └──────────┬───────────┘
                                                              │ HTTP
                                                   ┌──────────▼───────────┐
                                                   │  Python ML Service   │
                                                   │  (FastAPI, sklearn)  │
                                                   └──────────────────────┘
```

---

## Repository Structure

```
.
├── ade-swipe-app/          # React Native + Expo frontend
├── ade-swipe-app-backend/  # NestJS API server
└── ade-swipe-ml/
    └── artist-similarity-matcher/
        └── mvp/
            ├── recommendation-service/   # FastAPI ML service (production)
            └── web-scraper/              # Data ingestion scripts
```

---

## Data Sources

Artist and event data is ingested from:
- **Spotify** – artist metadata and audio previews
- **Last.fm** – genre tags and artist similarity
- **MusicBrainz** – canonical artist IDs
- **Discogs** – supplementary genre data
- **Deezer** – audio previews
- **YouTube** – artist video content
