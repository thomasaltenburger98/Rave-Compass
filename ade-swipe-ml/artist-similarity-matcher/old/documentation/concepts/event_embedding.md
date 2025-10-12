# Event Embedding Konzept

## 🎪 Überblick

Event-Embeddings aggregieren mehrere Artist-Embeddings zu einem einzigen Event-Vektor, der die **musikalische Identität** eines Events (z.B. Festival-Stage, Club-Night, Concert) repräsentiert.

---

## 🎯 Zielsetzung

### Hauptziele:
1. **Event-Charakterisierung**: Jedes Event durch seine Line-up-Artists charakterisieren
2. **Event-Similarity**: Ähnliche Events finden (für "Du magst Event X, probier Event Y")
3. **User-Event-Matching**: User-Präferenzen mit Events matchen
4. **Diversity-Metriken**: Musikalische Vielfalt eines Events messen

### Use Cases:
- **Swipe-App**: "Welches Event passt zu meinem Musikgeschmack?"
- **Festival-Discovery**: "Finde Festivals ähnlich zu Tomorrowland"
- **Stage-Recommendations**: "Welche Stage auf dem Festival passt zu mir?"
- **Lineup-Kuratierung**: "Wie kohärent ist das Line-up?"

---

## 🏗️ Architektur

### Input-Daten

```json
{
  "event_id": "ade2024_awakenings_stage1",
  "event_name": "Awakenings - Main Stage",
  "event_type": "festival_stage",
  "date": "2024-10-20",
  "location": "Gashouder, Amsterdam",
  "artists": [
    "Adam Beyer",
    "Charlotte de Witte",
    "Amelie Lens",
    "Nina Kraviz"
  ],
  "metadata": {
    "venue_capacity": 5000,
    "duration_hours": 8,
    "peak_time": "23:00-01:00"
  }
}
```

### Output-Struktur

```
downloads/event_embeddings/
├── event_vectors.npy              # (N_events × D) numerische Vektoren
├── event_embeddings_index.json    # Index mit Metadaten
├── {event_id}_embedding.json      # Per-Event Details
└── {event_id}_analysis.json       # Erweiterte Analysen
```

---

## 🧮 Aggregations-Strategien

### 1. **Mean Aggregation** (Standard)
**Ansatz**: Durchschnitt aller Artist-Vektoren

```python
event_vector = mean(artist_vectors)
```

**Vorteile**:
- Einfach, robust
- Repräsentiert "typischen Sound" des Events
- Gleiche Dimensionalität wie Artist-Vektoren

**Nachteile**:
- Verliert Information über Vielfalt
- Outlier-Artists werden verwässert

**Anwendung**: Standard für Event-Similarity

---

### 2. **Weighted Mean** (Erweitert)
**Ansatz**: Gewichteter Durchschnitt basierend auf Artist-Prominenz

```python
event_vector = sum(weight[i] * artist_vector[i]) / sum(weights)
```

**Gewichtungs-Faktoren**:
- **Headliner-Gewichtung**: Headliner = 2.0, Support = 1.0
- **Set-Länge**: Längere Sets = höheres Gewicht
- **Peak-Time**: Sets während Peak-Time = höheres Gewicht
- **Popularity**: Spotify-Listener als Gewicht

**Beispiel**:
```python
weights = {
    "Adam Beyer": 2.0,      # Headliner
    "Charlotte de Witte": 2.0,
    "Amelie Lens": 1.5,     # Co-Headliner
    "Nina Kraviz": 1.0      # Support
}
```

**Anwendung**: Wenn Headliner-Identität wichtiger ist

---

### 3. **Statistical Aggregation** (Erweitert)
**Ansatz**: Nicht nur Mean, sondern auch Varianz & Extrema

```python
event_vector = [
    mean(artist_vectors),      # Zentrale Tendenz
    std(artist_vectors),       # Diversity
    max(artist_vectors),       # Peak-Charakteristik
    min(artist_vectors)        # Baseline
]
```

**Vorteile**:
- Erhält Diversity-Information
- Zeigt Bandbreite des Line-ups

**Nachteile**:
- 4× höhere Dimensionalität
- Komplexere Similarity-Berechnung

**Anwendung**: Für Diversity-Analysen

---

### 4. **Facet-Aware Aggregation** (Optimal)
**Ansatz**: Intelligente Aggregation pro Facette

```python
# Genre: Plurality Voting (dominantes Genre)
event_genres = mode(artist_genres) + diversity_bonus

# Mood: Weighted Mean (Mood-Mix)
event_mood = weighted_mean(artist_moods)

# Energy: Range (Min-Max Energy)
event_energy = {
    "min": min(artist_energy),
    "max": max(artist_energy),
    "mean": mean(artist_energy)
}

# Numeric Features: Mean + Std
event_tempo_mean = mean(artist_tempos)
event_tempo_std = std(artist_tempos)
```

**Vorteile**:
- Semantisch sinnvolle Aggregation
- Behält Facetten-Struktur bei
- Ermöglicht facet-specific Queries

**Anwendung**: Produktions-System

---

## 📊 Event-Vektor-Komposition

### Variante A: Direct Mean (Einfach)
```python
event_vector = [
    mean(artist_genre_scores),      # Durchschnitt Genre-Scores
    mean(artist_mood_scores),       # Durchschnitt Mood-Scores
    mean(artist_vocal_scores),      # ...
    mean(artist_context_scores),
    mean(artist_character_scores),
    mean(artist_numeric_features)
]
```
**Dimension**: Same as Artist-Vector

---

### Variante B: Mean + Diversity (Erweitert)
```python
event_vector = [
    # Zentrale Tendenz
    mean(artist_genre_scores),
    mean(artist_mood_scores),
    mean(artist_vocal_scores),
    mean(artist_context_scores),
    mean(artist_character_scores),
    mean(artist_numeric_features),
    
    # Diversity-Metriken
    std(artist_genre_scores),       # Genre-Diversity
    std(artist_mood_scores),        # Mood-Diversity
    entropy(artist_genres),         # Genre-Verteilung
    
    # Event-Metadaten (optional)
    num_artists,                    # Line-up-Größe
    duration_hours,                 # Event-Länge
    venue_capacity_log              # Venue-Größe (log-scaled)
]
```
**Dimension**: Artist-Vector × 2 + Event-Metadata

---

### Variante C: Hierarchical (Komplex)
```python
event_vector = {
    "core": mean(artist_vectors),              # Haupt-Charakteristik
    "diversity": std(artist_vectors),          # Diversity
    "headliners": mean(headliner_vectors),     # Headliner-Profil
    "support": mean(support_vectors),          # Support-Profil
    "genre_distribution": histogram(genres),   # Genre-Verteilung
    "temporal": time_series(set_order)         # Zeitlicher Verlauf
}
```
**Anwendung**: Advanced Analytics

---

## 🔄 Pipeline-Integration

### Workflow

```
1. Artist Embeddings laden
   └─> artist_vectors.npy + artist_embeddings_index.json

2. Event-Daten laden
   └─> events.json mit Line-ups

3. Artist-Matching
   └─> Jeden Event-Artist im Index finden

4. Aggregation
   └─> Wähle Strategie (mean, weighted, facet-aware)

5. Event-Vektor speichern
   └─> event_vectors.npy + event_embeddings_index.json

6. Similarity-Berechnung
   └─> Cosine-Similarity zwischen Events
```

### Dependency-Chain

```
song_embedding.py
    ↓
artist_embedding.py
    ↓
event_embedding.py  ← NEU
    ↓
event_similarity.py (analog zu get_similar_artist.py)
```

---

## 🎨 Facet-Specific Aggregation Logic

### Genre (Plurality + Diversity)
```python
# Dominante Genres identifizieren
genre_counts = Counter([artist.top_genre for artist in lineup])
dominant_genres = genre_counts.most_common(3)

# Genre-Diversity Score
genre_entropy = -sum(p * log(p) for p in genre_distribution)

# Finale Genre-Scores
event_genre_vector = {
    "mean_scores": mean(artist_genre_scores),
    "dominant": dominant_genres,
    "diversity": genre_entropy
}
```

### Mood (Weighted Mean)
```python
# Mood-Mix über alle Artists
event_mood_scores = mean(artist_mood_scores, weights=artist_prominence)

# Peak-Mood (stärkste Mood)
peak_mood = max(event_mood_scores)
```

### Energy (Range-Based)
```python
# Energy-Spektrum
energy_min = min(artist_energy)
energy_max = max(artist_energy)
energy_mean = mean(artist_energy)
energy_std = std(artist_energy)

# Energy-Progression (zeitlich)
if time_ordered:
    energy_curve = [artist.energy for artist in time_ordered_lineup]
    energy_buildup = linear_fit(energy_curve).slope
```

### Tempo (Statistical)
```python
# Tempo-Statistiken
tempo_mean = mean(artist_tempos)
tempo_std = std(artist_tempos)
tempo_range = max(artist_tempos) - min(artist_tempos)

# Tempo-Kategorisierung
if tempo_std < 10:
    tempo_consistency = "homogeneous"
elif tempo_std < 20:
    tempo_consistency = "moderate_diversity"
else:
    tempo_consistency = "high_diversity"
```

---

## 🧪 Diversity-Metriken

### 1. Genre Diversity
```python
# Shannon Entropy
H_genre = -sum(p_i * log(p_i) for each genre)

# Simpson's Diversity Index
D_genre = 1 - sum(p_i^2 for each genre)

# Effective Number of Genres
ENS_genre = exp(H_genre)
```

### 2. Feature Diversity
```python
# Intra-Cluster Distance (Durchschnitt aller Paarweisen Distanzen)
diversity = mean([
    cosine_distance(artist_i, artist_j) 
    for i, j in combinations(artists, 2)
])
```

### 3. Cohesion Score
```python
# Wie ähnlich sind sich die Artists?
cohesion = 1 - diversity

# Interpretation:
# cohesion > 0.8 → sehr homogenes Line-up
# cohesion < 0.5 → sehr diverses Line-up
```

---

## 🎯 Event-Similarity-Berechnung

### Standard-Methode
```python
# Cosine-Similarity auf Event-Mean-Vektoren
similarity = cosine(event_vector_A, event_vector_B)
```

### Erweiterte Methode (mit Diversity)
```python
# Multi-Component Similarity
sim_core = cosine(event_A.mean, event_B.mean)
sim_diversity = 1 - abs(event_A.diversity - event_B.diversity)
sim_size = 1 - abs(log(len(event_A.artists)) - log(len(event_B.artists)))

# Gewichtete Kombination
similarity = 0.7 * sim_core + 0.2 * sim_diversity + 0.1 * sim_size
```

### Facet-Specific Similarity
```python
# Separate Similarity pro Facette
sim_genre = cosine(event_A.genre_vector, event_B.genre_vector)
sim_mood = cosine(event_A.mood_vector, event_B.mood_vector)
sim_energy = cosine(event_A.energy_vector, event_B.energy_vector)

# Gewichtete Fusion
similarity = (
    0.4 * sim_genre +
    0.3 * sim_mood +
    0.2 * sim_energy +
    0.1 * sim_other
)
```

---

## 🔍 User-Event-Matching

### Ansatz 1: Direct Cosine
```python
# User-Vektor direkt mit Event-Vektor vergleichen
match_score = cosine(user_vector, event_vector)
```

### Ansatz 2: Artist-Overlap
```python
# Wie viele Artists im Line-up kennt/mag der User?
user_liked_artists = get_user_liked_artists(user_id)
event_artists = event.lineup

overlap = len(set(user_liked_artists) & set(event_artists))
overlap_ratio = overlap / len(event_artists)

# Kombiniere mit Vektor-Similarity
match_score = 0.6 * cosine_sim + 0.4 * overlap_ratio
```

### Ansatz 3: Headliner-Weighted
```python
# Headliner wichtiger für Matching
headliner_match = cosine(user_vector, mean(headliner_vectors))
support_match = cosine(user_vector, mean(support_vectors))

match_score = 0.7 * headliner_match + 0.3 * support_match
```

---

## 📈 Event-Ranking für User

### Multi-Criteria Ranking
```python
def rank_events_for_user(user_id, events):
    scores = []
    for event in events:
        # 1. Musikalische Ähnlichkeit
        music_match = cosine(user_vector, event_vector)
        
        # 2. Artist-Overlap
        overlap = compute_artist_overlap(user_id, event)
        
        # 3. Diversity-Präferenz
        user_diversity_pref = get_user_diversity_preference(user_id)
        diversity_match = 1 - abs(user_diversity_pref - event.diversity)
        
        # 4. Event-Metadaten
        venue_match = match_venue_preference(user_id, event.venue)
        time_match = match_time_preference(user_id, event.date)
        
        # Gewichtete Gesamtscore
        total_score = (
            0.40 * music_match +
            0.25 * overlap +
            0.15 * diversity_match +
            0.10 * venue_match +
            0.10 * time_match
        )
        
        scores.append((event, total_score))
    
    # Sortieren
    return sorted(scores, key=lambda x: x[1], reverse=True)
```

---

## 🛠️ Implementierungs-Prioritäten

### Phase 1: MVP (Minimum Viable Product)
- ✅ Mean Aggregation
- ✅ Simple Cosine Similarity
- ✅ Basic Event-User Matching

### Phase 2: Enhanced
- ✅ Weighted Mean (Headliner-Gewichtung)
- ✅ Diversity-Metriken
- ✅ Facet-Aware Aggregation

### Phase 3: Advanced
- ✅ Statistical Aggregation (Mean + Std)
- ✅ Temporal Features (Energy-Progression)
- ✅ Multi-Criteria Ranking

### Phase 4: Production
- ✅ Real-time Event-Updates
- ✅ Incremental Embedding-Updates
- ✅ A/B-Testing verschiedener Strategien

---

## 📦 Output-Formate

### event_embeddings_index.json
```json
{
  "num_events": 150,
  "vector_dim": 128,
  "aggregation_method": "weighted_mean",
  "facet_vocabs": { ... },
  "events": [
    {
      "event_id": "ade2024_awakenings_stage1",
      "event_name": "Awakenings - Main Stage",
      "num_artists": 12,
      "dominant_genres": ["techno", "hard techno"],
      "diversity_score": 0.34,
      "cohesion_score": 0.82
    }
  ]
}
```

### {event_id}_embedding.json
```json
{
  "event_id": "ade2024_awakenings_stage1",
  "event_name": "Awakenings - Main Stage",
  "artists": ["Adam Beyer", "Charlotte de Witte", ...],
  "aggregated_features": {
    "mean_tempo": 134.2,
    "std_tempo": 4.8,
    "mean_energy": -14.2,
    "std_energy": 2.1
  },
  "aggregated_labels": {
    "genre": [
      ["techno", 0.89],
      ["hard techno", 0.67],
      ["melodic techno", 0.45]
    ],
    "mood": [
      ["energetic", 0.92],
      ["dark", 0.78],
      ["driving", 0.85]
    ]
  },
  "diversity_metrics": {
    "genre_entropy": 1.24,
    "feature_variance": 0.34,
    "cohesion_score": 0.82
  },
  "metadata": {
    "date": "2024-10-20",
    "venue_capacity": 5000,
    "duration_hours": 8
  }
}
```

---

## 🔄 Update-Strategien

### Statische Events
```python
# Einmalige Berechnung nach Line-up-Announcement
event_vector = compute_event_embedding(lineup)
```

### Dynamische Events
```python
# Inkrementelle Updates bei Line-up-Changes
def update_event_embedding(event_id, new_artist):
    old_vector = load_event_vector(event_id)
    old_count = get_artist_count(event_id)
    new_artist_vector = load_artist_vector(new_artist)
    
    # Incremental Mean
    new_vector = (old_vector * old_count + new_artist_vector) / (old_count + 1)
    save_event_vector(event_id, new_vector)
```

---

## 🎪 Spezial-Cases

### Multi-Stage Events (z.B. Festivals)
```python
# Option A: Ein Vektor pro Stage
awakenings_mainstage = compute_event_embedding(mainstage_lineup)
awakenings_secondstage = compute_event_embedding(secondstage_lineup)

# Option B: Hierarchisches Embedding
tomorrowland = {
    "festival_mean": mean(all_stages),
    "stages": {
        "mainstage": stage1_vector,
        "freedom_stage": stage2_vector,
        ...
    }
}
```

### Club-Nights mit wechselnden Line-ups
```python
# Template-Event-Vektor basierend auf historischen Line-ups
berghain_template = mean([
    event_2023_01, event_2023_02, ..., event_2024_10
])
```

---

## 🧪 Evaluation-Metriken

### Qualität der Embeddings
1. **Intra-Event Cohesion**: Sind ähnliche Events nah beieinander?
2. **Inter-Event Separation**: Sind verschiedene Event-Typen weit voneinander?
3. **User-Match Accuracy**: Wie gut matchen empfohlene Events mit User-Feedback?

### A/B-Testing
- Teste verschiedene Aggregations-Strategien
- Messe User-Engagement (Click-Through-Rate, Event-Buchungen)
- Vergleiche gegen Baseline (Random, Popularity)

---

## 🚀 Nächste Schritte

1. **Implementierung**: event_embedding.py basierend auf diesem Konzept
2. **Event-Daten**: events.json mit realen ADE-Line-ups erstellen
3. **Testing**: Mit bekannten Events testen (z.B. Awakenings, DGTL)
4. **Integration**: In Swipe-App integrieren
5. **Monitoring**: User-Feedback sammeln und iterieren

---

## 📚 Literatur & Referenzen

- Content-Based Filtering for Music Recommendation Systems
- Multi-Faceted Embeddings for Semantic Search
- Diversity in Recommendation Systems
- Event2Vec: Learning Representations of Events

---

**Erstellt**: 2025-10-10  
**Version**: 1.0  
**Status**: Konzept-Phase
