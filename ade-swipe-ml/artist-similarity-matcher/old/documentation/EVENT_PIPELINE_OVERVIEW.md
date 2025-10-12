# Event Embedding - Pipeline Übersicht

## 📊 Gesamtarchitektur

```
┌─────────────────────────────────────────────────────────────────┐
│                    Rave Compass                        │
│                   Music Recommendation System                    │
└─────────────────────────────────────────────────────────────────┘
                               │
                               │
        ┌──────────────────────┴──────────────────────┐
        │                                              │
        ▼                                              ▼
┌───────────────┐                              ┌──────────────┐
│ Song Embeddi  │                              │ User Profile │
│ ng (CLAP)     │                              │              │
└───────┬───────┘                              └──────┬───────┘
        │                                             │
        │ Aggregation                                 │
        ▼                                             │
┌───────────────┐                                     │
│ Artist        │                                     │
│ Embeddings    │                                     │
└───────┬───────┘                                     │
        │                                             │
        │ Aggregation                                 │
        ▼                                             │
┌───────────────┐                                     │
│ Event         │                                     │
│ Embeddings    │◄────────────────────────────────────┤
└───────┬───────┘         Cosine Similarity          │
        │                                             │
        └─────────────────────────────────────────────┘
                         │
                         ▼
                 ┌───────────────┐
                 │ Recommendati  │
                 │ ons           │
                 └───────────────┘
```

## 🔄 Event Embedding Pipeline (MVP)

```
Step 1: Load Artist Embeddings
┌──────────────────────────────────────────────────────┐
│  downloads/artist_embeddings/                        │
│  ├── artist_vectors.npy          (N × 61)           │
│  └── artist_embeddings_index.json                   │
└──────────────────────────────────────────────────────┘
                    │
                    │ Load
                    ▼
Step 2: Load Event Data
┌──────────────────────────────────────────────────────┐
│  downloads/events_input.json                         │
│  {                                                   │
│    "events": [                                       │
│      {                                               │
│        "event_id": "...",                           │
│        "artists": ["Artist 1", "Artist 2", ...],    │
│        "headliners": ["Artist 1"]                   │
│      }                                               │
│    ]                                                 │
│  }                                                   │
└──────────────────────────────────────────────────────┘
                    │
                    │ Parse
                    ▼
Step 3: Artist Matching
┌──────────────────────────────────────────────────────┐
│  For each artist in event:                           │
│    1. Normalize name                                 │
│    2. Find in artist_embeddings                      │
│    3. Extract vector                                 │
│    4. Apply weight (headliner: 2.0, other: 1.0)    │
└──────────────────────────────────────────────────────┘
                    │
                    │ Collect vectors
                    ▼
Step 4: Aggregation
┌──────────────────────────────────────────────────────┐
│                                                      │
│  event_vector = Σ(weight_i × artist_vector_i)      │
│                 ───────────────────────────────      │
│                        Σ(weight_i)                   │
│                                                      │
│  Weighted Mean (MVP Strategy)                        │
└──────────────────────────────────────────────────────┘
                    │
                    │ Result: 1 × 61 vector
                    ▼
Step 5: Save Output
┌──────────────────────────────────────────────────────┐
│  downloads/event_embeddings/                         │
│  ├── event_vectors.npy           (M × 61)          │
│  ├── event_embeddings_index.json                    │
│  ├── {event_id}_embedding.json                      │
│  └── ...                                             │
└──────────────────────────────────────────────────────┘
```

## 🎯 Use Cases

### 1. Event-to-Event Similarity

```
┌──────────────┐
│ Event Query  │
│ "Awakenings" │
└──────┬───────┘
       │
       │ Load vector
       ▼
┌──────────────────────────────┐
│ Event Vector (1 × 61)        │
└──────┬───────────────────────┘
       │
       │ Cosine Similarity
       ▼
┌──────────────────────────────┐
│ All Event Vectors (M × 61)   │
└──────┬───────────────────────┘
       │
       │ Sort by similarity
       ▼
┌──────────────────────────────┐
│ Top-K Similar Events         │
│ 1. Event A (score: 0.95)     │
│ 2. Event B (score: 0.89)     │
│ 3. Event C (score: 0.82)     │
└──────────────────────────────┘
```

### 2. User-to-Event Matching

```
┌──────────────┐        ┌──────────────┐
│ User Vector  │        │ Event Vectors│
│ (1 × 61)     │        │ (M × 61)     │
└──────┬───────┘        └──────┬───────┘
       │                       │
       │    Cosine Similarity  │
       └───────────┬───────────┘
                   ▼
          ┌─────────────────┐
          │ Similarity Score│
          │ per Event       │
          └────────┬────────┘
                   │
                   │ Rank
                   ▼
          ┌─────────────────┐
          │ Personalized    │
          │ Event Rankings  │
          └─────────────────┘
```

### 3. Event Characterization

```
┌──────────────────────────────┐
│ Event Embedding JSON         │
├──────────────────────────────┤
│ - Event Name                 │
│ - Line-up Artists            │
│ - Matched Artists (3/3) ✓    │
│ - Missing Artists            │
│ - Headliners                 │
│ - Metadata (venue, date...)  │
└──────────────────────────────┘
         │
         │ Analysis
         ▼
┌──────────────────────────────┐
│ Event Profile                │
├──────────────────────────────┤
│ Genre Mix:                   │
│   - Psytrance (60%)          │
│   - Progressive (30%)        │
│   - Trance (10%)             │
│                              │
│ Energy: High (8.5/10)        │
│ Tempo: 135-145 BPM           │
│ Vibe: Energetic, Hypnotic    │
└──────────────────────────────┘
```

## 📂 Datei-Struktur

```
artist-similarity-matcher/
│
├── event_embedding.py                    # Main implementation
├── get_similar_events.py                 # Similarity finder
├── main.py                               # Pipeline orchestrator
│
├── downloads/
│   ├── events_input.json                 # INPUT: Event definitions
│   │
│   ├── artist_embeddings/
│   │   ├── artist_vectors.npy            # Artist embeddings (input)
│   │   └── artist_embeddings_index.json
│   │
│   └── event_embeddings/
│       ├── event_vectors.npy             # OUTPUT: Event embeddings
│       ├── event_embeddings_index.json   # OUTPUT: Index
│       └── {event_id}_embedding.json     # OUTPUT: Per-event details
│
└── documentation/
    ├── concepts/
    │   └── event_embedding_mvp.md        # MVP concept
    └── event_embedding_quickstart.md     # Quick start guide
```

## 🔢 Dimensionen

```
Song Embedding:
├─ Audio Features:     26 dims
├─ Analysis Features:   3 dims
└─ Label Scores:       32 dims (genre + mood + vocal + context + character)
   Total:              61 dims

Artist Embedding:
├─ Mean of Label Scores: 32 dims
└─ Mean of Features:     29 dims
   Total:                61 dims

Event Embedding:
├─ Weighted Mean of Artist Embeddings
   Total:                61 dims  ✓ Same dimensionality!

User Embedding:
├─ Mean of Liked Songs
   Total:                61 dims  ✓ Same dimensionality!
```

## 🎪 Beispiel-Flow

```
1. User öffnet App
   │
   ├─ User hat Profil? ─── Nein ──► Onboarding: Wähle Artists/Songs
   │                                             │
   └─ Ja                                         │
      │                                          │
      ├─────────────────────────────────────────┘
      │
2. Lade User-Embedding (1 × 61)
   │
3. Lade alle Event-Embeddings (M × 61)
   │
4. Berechne Similarity Scores
   │
   ├─ Score für Event 1: 0.87
   ├─ Score für Event 2: 0.92  ◄── Best Match!
   ├─ Score für Event 3: 0.73
   └─ ...
   │
5. Sortiere Events nach Score
   │
6. Zeige Top-N Events als Swipe-Cards
   │
   ├─ Swipe Right (Like) ──► Update User-Embedding
   │                          │
   └─ Swipe Left (Pass) ──────┤
                              │
7. Re-rank remaining Events ──┘
   │
8. Continue Swiping...
```

## 📊 Metriken & KPIs

```
Event Embedding Quality:
├─ Match Rate:     matched_artists / total_artists
├─ Coverage:       events_with_embeddings / total_events
└─ Completeness:   avg(match_rate) across all events

Recommendation Quality:
├─ Precision@K:    relevant_in_top_k / k
├─ Swipe Rate:     swipes / impressions
└─ Like Rate:      likes / swipes

System Performance:
├─ Embedding Time: < 1s per event
├─ Query Time:     < 100ms per user
└─ Memory:         ~500KB for 100 events
```

## 🚀 Deployment

```
Pre-Processing (Offline):
┌──────────────────────────────┐
│ 1. Collect Songs from Spotify│
│ 2. Generate Song Embeddings  │
│ 3. Aggregate Artist Embed.   │
│ 4. Define Events (JSON)      │
│ 5. Generate Event Embed.     │
└──────────────────────────────┘
         │
         │ Deploy to App
         ▼
Runtime (Online):
┌──────────────────────────────┐
│ 1. Load Event Embeddings     │
│ 2. Load/Create User Embed.   │
│ 3. Compute Similarities      │
│ 4. Rank & Display Events     │
│ 5. Update User on Feedback   │
└──────────────────────────────┘
```

---

**Status**: ✅ MVP Vollständig Implementiert und Getestet
**Version**: 1.0.0 (MVP)
**Datum**: Oktober 2025
