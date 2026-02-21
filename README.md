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

The ML pipeline is split into two distinct problems: (1) **which artists to show during onboarding** and (2) **which events to recommend afterwards**. Each is solved with a different algorithm, both living in the Python ML service (`ade-swipe-ml/`).

---

### 1. Cluster-Based Artist Sampling (Onboarding)

> **Goal:** Show a new user ~100 artists that cover as many different genres as possible, so the taste profile built from their likes/dislikes is representative and not dominated by a handful of genres.

#### Why not just pick artists randomly?

With ~966 artists spanning 238 genres, random sampling is heavily biased toward popular genres like techno and house. A user who only rates techno artists ends up with a shallow profile. The clustering approach solves this by ensuring **all genre clusters get covered before doubling-down on favourites**.

#### How it works — step by step

**Step 1 – Offline clustering (runs once at startup)**

Each artist is represented as a binary genre vector using `MultiLabelBinarizer`. For example, an artist tagged `["techno", "melodic techno"]` becomes a vector with `1`s in those two columns and `0`s everywhere else. K-Means then groups the 966 artists into **25 clusters** based on genre similarity. (K-Means requires the number of clusters to be fixed in advance; 25 was chosen through empirical testing as a value that creates meaningfully distinct genre groups without splitting related styles too finely.)

```
Artist genres (raw)           → Binary vector (238 dimensions)  →  Cluster ID
["techno", "melodic techno"]  →  [0, 0, 1, 0, ..., 1, ...]    →  Cluster 7
["house", "deep house"]       →  [0, 1, 0, 0, ..., 0, 1, ...]  →  Cluster 3
```

This reduces the problem from 238 genres to just 25 clusters, making decisions much simpler.

**Step 2 – 3-phase adaptive sampling (runs per user)**

The sampler tracks how many likes and dislikes each cluster has received and adjusts which cluster to draw from next.

| Phase | Feedback count | Cluster selection strategy | Goal |
|---|---|---|---|
| **Exploration** | 0 – 60 | Always pick the *least-presented* cluster | Cover all 25 clusters at least once |
| **Refinement** | 61 – 120 | 70 % from top-5 liked clusters, 30 % random | Start focusing while staying open |
| **Precision** | 121 – 200 | Weighted random from top-3 liked clusters | Deep-dive into confirmed preferences |

Within the chosen cluster, one unseen artist is picked at random.

**Expected outcome after ~200 feedbacks:**
- 90–120 unique genres covered (≈ 40–50 % of all 238 genres)
- All 25 clusters visited
- User like rate typically 50–70 %

#### Why not use Thompson Sampling (Approach 2)?

Thompson Sampling (a multi-armed bandit that draws from a Beta distribution per genre) achieves higher personalization but covers far fewer genres (~60 out of 238, compared to 90–120 with clustering). The clustering approach was chosen because genre *coverage* matters more for recommendation quality at the start. See `ARTIST_SAMPLING_STRATEGY.md` for the full comparison.

---

### 2. Hybrid Artist + Genre Recommender (Swipe Feed → Event Recommendations)

> **Goal:** After the user has swiped on enough artists, rank all ADE events by how likely the user is to enjoy them.

This is a **rule-based hybrid model** — no neural network training required. It deliberately avoids deep learning for the MVP because there is not enough interaction data yet, and explainability matters (users can see *why* an event was recommended).

#### Mathematical formulation

```
score(user, event) = α × artist_score + (1 − α) × genre_score

where:
  α = 0.7  (artist signal is trusted more than genre signal)
  artist_score  = |liked_artists ∩ event_lineup| / |event_lineup|
  genre_score   = cosine_similarity(user_genre_vector, event_genre_vector)
```

#### Step-by-step scoring

**Stage 1 — Artist overlap (direct signal)**

Compare the set of artists the user liked/disliked against the event's lineup:

```python
liked_artists    = {"Amelie Lens", "Charlotte de Witte", ...}
event_lineup     = {"Amelie Lens", "SPFDJ", "Reinier Zonneveld"}

liked_count      = 1   # Amelie Lens is in the lineup
artist_score     = 1 / 3 = 0.33  # normalised by lineup size
```

If there are disliked artists in the lineup, a **soft penalty** is applied instead (`dislike_penalty × 0.5`). The penalty is intentionally weaker than a full negative score so that one bad artist doesn't completely bury a great event.

**Stage 2 — Genre similarity (indirect signal)**

Both the user's feedback history and the event's lineup are converted into genre frequency vectors. For example:

```
User genre vector:  {"techno": 0.6, "melodic techno": 0.3, "trance": 0.1}
Event genre vector: {"techno": 0.7, "hard techno": 0.3}

genre_score = cosine_similarity(user_vector, event_vector)
            = (0.6×0.7) / (|user_vector| × |event_vector|)  ≈ 0.62
```

Cosine similarity measures the *angle* between two vectors — a score of 1.0 means perfectly aligned taste, 0.0 means no overlap. It normalizes by vector magnitude, making scores comparable regardless of lineup size (a large festival with 30 artists in the same genre scores the same as a small club night with 5 artists in that genre).

**Combining the scores**

```
# artist_score ranges from -0.25 (disliked artists) to +1.0 (full lineup liked)
# genre_score ranges from 0 to 1 (cosine similarity)
raw_score    = 0.7 × 0.33  +  0.3 × 0.62  =  0.23 + 0.19  =  0.42
final_score  = sigmoid(raw_score)           ≈  0.60

# Example with disliked artists (raw_score goes negative):
raw_score    = 0.7 × (-0.25) + 0.3 × 0.62 = -0.175 + 0.186 = 0.011
final_score  = sigmoid(0.011)               ≈  0.50
```

The sigmoid function `1 / (1 + e^(-steepness × raw_score))` (steepness = 2.0) is used because `raw_score` can be negative when disliked artists are present. The sigmoid maps any real number to (0, 1) with a smooth S-curve — scores near 0 map to ~0.5, strongly positive scores approach 1, and strongly negative scores approach 0.

**Cold-start fallback**

Users with fewer than 3 feedbacks have no reliable artist signal. They fall back to `GenreBasedRecommender`, which uses only Stage 2 (genre cosine similarity) and returns a ranked list purely based on genre overlap.

---

### 3. Fine-Grained Sub-Genre + Facet Scoring (NestJS Backend)

> **Goal:** Build a richer taste profile than raw genre labels allow, by scoring artists at the level of *sub-genres* and *mood facets*.

This layer runs inside the NestJS API (not the Python service) and updates with every single swipe.

#### The taxonomy

```
Genre (coarse)
└── Sub-genre (fine)         e.g. techno → techno.melodic, techno.industrial, techno.hard
    └── Facet (mood/texture) e.g. melodic, dark, energetic, vocal, hypnotic
```

#### Scoring formula per artist

```
total_score = Σ (subgenre_weight × user_subgenre_score)
            + Σ (facet_weight    × user_facet_score)
            + genre_score × 0.2   ← weak genre bonus
```

Each `weight` is stored on the artist record in the database and reflects how strongly that artist represents that sub-genre or facet (e.g. an artist might have `weight=0.9` for `techno.melodic` and `weight=0.3` for `melodic`).

#### Genre protection rule

Disliking an artist with sub-genre `techno.industrial` *only* reduces the score for `techno.industrial`. The parent genre `techno` and sibling sub-genre `techno.melodic` are never penalized. This prevents the recommendation engine from over-generalizing a single dislike into "the user hates all techno".

---

### 4. Exploration Slots

> **Goal:** Prevent the recommendation feed from converging too quickly into a single niche.

Every **7th position** in the artist feed is replaced by an *exploration candidate*. The candidate is selected as follows:

1. Find all artists from the **same main genre** as the artist that would normally occupy slot 7.
2. Filter to only artists whose sub-genre scores are not strongly negative (score ≥ −0.5).
3. Pick the highest-scoring one among those.

This guarantees that even after hundreds of swipes, the user still occasionally sees artists slightly outside their comfort zone — which is important for discovering new sub-genres they might enjoy.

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
