# 📖 Artist Similarity Matcher - Dokumentation

Vollständige Dokumentation für das Music Event Recommendation System mit Multi-Facetten Embeddings.

## 📚 Dokumentations-Index

### 🚀 Getting Started
- **[Haupt-README](../README.md)** - Projekt-Übersicht und Installation
- **[Event Quick Start](./EVENT_QUICKSTART.md)** - Schnelleinstieg für Event-Embeddings

### 🏗️ Architektur & Konzepte
- **[System-Architektur](./ARCHITECTURE.md)** - Vollständige Pipeline-Visualisierung mit Mermaid-Diagrammen
- **[Event Embedding Konzept](./concepts/event_embedding.md)** - Detailliertes Design-Dokument für Event-Embeddings

### 📋 API & Verwendung
- **[Song Embedding API](./api/song_embedding.md)** _(coming soon)_
- **[Artist Embedding API](./api/artist_embedding.md)** _(coming soon)_
- **[Event Embedding API](./api/event_embedding.md)** _(coming soon)_

### 🧪 Evaluation & Testing
- **[Evaluation-Metriken](./evaluation/metrics.md)** _(coming soon)_
- **[A/B Testing Guide](./evaluation/ab_testing.md)** _(coming soon)_

---

## 🎯 System-Übersicht

### Was macht das System?

Das System erstellt **semantische Embeddings** für Songs, Artists und Events:

1. **Song Embeddings** 🎵
   - Audio-Analyse (CLAP + Librosa)
   - Multi-Facetten-Labels (Genre, Mood, Vocal, Context, Character)
   - 85-dimensionale Vektoren

2. **Artist Embeddings** 👨‍🎤
   - Aggregation aller Songs eines Artists
   - Durchschnitt über alle Facetten
   - Ermöglicht Artist-Similarity

3. **Event Embeddings** 🎪
   - Aggregation aller Artists eines Events
   - Verschiedene Strategien (Mean, Weighted, Statistical)
   - Diversity-Metriken (Cohesion, Entropy)

4. **User Embeddings** 👤
   - Inkrementelles Profil basierend auf Likes
   - User-Artist und User-Event Matching

---

## 📊 Pipeline-Übersicht

```
YouTube → Song Embedding → Artist Embedding → Event Embedding
                    ↓              ↓                ↓
              Song Analysis  → Artist Similarity  → Event Similarity
                    ↓              ↓                ↓
              User Embedding → User-Artist Match → User-Event Match
```

**Detaillierte Visualisierung**: [ARCHITECTURE.md](./ARCHITECTURE.md)

---

## 🚀 Quick Start

### 1. Songs analysieren
```bash
python3 song_embedding.py
```
**Output**: `downloads/song_embeddings/`

### 2. Artists aggregieren
```bash
python3 artist_embedding.py
```
**Output**: `downloads/artist_embeddings/`

### 3. Events erstellen
```bash
# events.json vorbereiten
python3 event_embedding.py
```
**Output**: `downloads/event_embeddings/`

### 4. Similarity berechnen
```bash
# Artist Similarity
python3 get_similar_artist.py "Vini Vici" --top 5

# Event Similarity
python3 get_similar_event.py "ade2024_awakenings" --top 5
```

**Vollständige Anleitung**: [EVENT_QUICKSTART.md](./EVENT_QUICKSTART.md)

---

## 📁 Projektstruktur

```
artist-similarity-matcher/
├── song_embedding.py          # Song-Analyse & Embedding
├── artist_embedding.py        # Artist-Aggregation
├── event_embedding.py         # Event-Aggregation (NEU)
├── get_similar_artist.py      # Artist-Similarity-Suche
├── get_similar_event.py       # Event-Similarity-Suche (NEU)
├── user_embedding.py          # User-Profil-Management
├── main.py                    # Pipeline-Orchestrator
│
├── downloads/                 # Daten & Embeddings
│   ├── *_analysis.json       # Song-Analysen
│   ├── song_embeddings/      # Song-Vektoren
│   ├── artist_embeddings/    # Artist-Vektoren
│   ├── event_embeddings/     # Event-Vektoren (NEU)
│   ├── user_embeddings/      # User-Profile
│   └── events.json           # Event-Daten (Input)
│
└── documentation/            # Diese Dokumentation
    ├── README.md            # Dieser Index
    ├── ARCHITECTURE.md      # System-Architektur
    ├── EVENT_QUICKSTART.md  # Event-Tutorial
    └── concepts/
        └── event_embedding.md  # Event-Design-Doc
```

---

## 🧠 Kernkonzepte

### Multi-Facetten-Ansatz

Statt nur Genre oder nur Audio-Features → **5 semantische Facetten**:

| Facette | Beschreibung | Beispiele | Gewicht |
|---------|-------------|-----------|---------|
| **Genre** | Musikstil | techno, house, trance | 35% |
| **Mood** | Stimmung | energetic, dark, uplifting | 25% |
| **Character** | Sound-Eigenschaften | strong bass, punchy kick | 15% |
| **Numeric** | Audio-Features | tempo, energy, brightness | 15% |
| **Vocal** | Gesang | male/female vocals, instrumental | 5% |
| **Context** | Verwendung | club music, festival music | 5% |

### Aggregations-Strategien

**Mean** (Standard):
```python
event_vector = mean(artist_vectors)
```

**Weighted** (Headliner-Fokus):
```python
event_vector = weighted_mean(artist_vectors, headliner_weight=2.0)
```

**Statistical** (mit Diversity):
```python
event_vector = [mean, std, max, min]  # 4× Dimension
```

### Diversity-Metriken

**Cohesion Score**:
```python
cohesion = 1 - mean(pairwise_distances)
```
- `> 0.8`: Sehr homogenes Line-up
- `< 0.5`: Sehr diverses Line-up

**Genre Entropy**:
```python
H = -sum(p_i * log(p_i))  # Shannon Entropy
```

---

## 🎯 Use Cases

### 1. Artist-Discovery
```bash
python3 get_similar_artist.py "Amelie Lens" --top 10
```
**Use Case**: "Wenn du Amelie Lens magst, probier diese Artists"

### 2. Event-Discovery
```bash
python3 get_similar_event.py "awakenings_2024" --top 10
```
**Use Case**: "Events ähnlich zu Awakenings"

### 3. User-Event-Matching
```python
# In Swipe-App
user_vector = load_user_vector(user_id)
event_vectors = load_event_vectors()
matches = cosine_similarity(user_vector, event_vectors)
```
**Use Case**: "Welches ADE-Event passt zu mir?"

### 4. Line-up-Kuratierung
```python
event_data = load_event("my_event")
cohesion = event_data["diversity_metrics"]["cohesion_score"]

if cohesion < 0.6:
    print("Line-up ist zu divers - mehr thematische Kohärenz!")
```
**Use Case**: Event-Manager optimieren Line-ups

---

## 🔧 Konfiguration

### Facet-Gewichte anpassen

In `get_similar_artist.py`:
```python
GROUP_WEIGHTS = {
    "genre": 0.35,      # Genre-Wichtigkeit
    "mood": 0.25,       # Mood-Wichtigkeit
    "character": 0.15,
    "numeric": 0.15,
    "vocal": 0.05,
    "context": 0.05,
}
```

### Aggregations-Methode wählen

In `event_embedding.py`:
```python
aggregation_method = "mean"  # Options: 'mean', 'weighted', 'statistical'
```

### Confidence-Schwellwerte

In `song_embedding.py`:
```python
FACET_Z_THRESHOLDS = {
    'genre': 0.4,   # Niedrig = mehr Labels
    'mood':  0.4,   # Hoch = nur sichere Labels
    'vocal': 0.4,
    'context': 0.4,
    'character': 0.4,
}
```

---

## 📈 Performance-Tipps

### Batch-Processing
```bash
# Mehrere Songs parallel verarbeiten
python3 song_embedding.py --batch-size 10
```

### Caching
```python
# Embeddings cachen
import joblib
cache = joblib.Memory("./cache", verbose=0)

@cache.cache
def compute_similarity(artist_id):
    # ... expensive computation
```

### Vector-DB Integration
```python
# Für Production: Pinecone, Weaviate, etc.
import pinecone

pinecone.init(api_key="...")
index = pinecone.Index("events")
index.upsert(vectors=event_vectors, ids=event_ids)
```

---

## 🧪 Testing & Evaluation

### Unit Tests
```bash
pytest tests/test_event_embedding.py
```

### Similarity Tests
```python
# Erwartung: Techno-Events sind ähnlich
sim = cosine(awakenings, drumcode)
assert sim > 0.7
```

### User Feedback Loop
```python
# A/B Testing
group_a = recommend_with_method_a(user)
group_b = recommend_with_method_b(user)

# Messe Click-Through-Rate
ctr_a = measure_ctr(group_a)
ctr_b = measure_ctr(group_b)
```

---

## 🐛 Troubleshooting

### "Artist not found"
**Problem**: Event-Artist nicht in Artist-Embeddings
```
[INFO] Event 'My Event': 2 artists not found: Unknown Artist
```

**Lösung**:
1. Prüfe Schreibweise in `events.json`
2. Artist-Songs hinzufügen und `artist_embedding.py` erneut laufen lassen

### "Dimension mismatch"
**Problem**: Vektoren haben unterschiedliche Dimensionen
```
[WARN] Vector dimensions differ: {85, 340}
```

**Lösung**: Verwende konsistent eine Aggregations-Methode

### "No events.json found"
**Problem**: Event-Daten fehlen

**Lösung**: Script erstellt automatisch Beispiel-Datei
```bash
python3 event_embedding.py
# Bearbeite: downloads/events.json
```

---

## 🚀 Roadmap

### Phase 1: MVP ✅
- ✅ Song, Artist, Event Embeddings
- ✅ Basic Similarity Search
- ✅ Documentation

### Phase 2: Enhancement 🚧
- ⏳ Real-time Event Updates
- ⏳ Web API (FastAPI)
- ⏳ Vector DB Integration

### Phase 3: Production 📋
- 📋 Scalable Pipeline (Airflow)
- 📋 Monitoring & Analytics
- 📋 A/B Testing Framework

### Phase 4: Advanced 💡
- 💡 Multi-modal Embeddings (Image + Audio)
- 💡 Temporal Features (Set-Order-Awareness)
- 💡 Collaborative Filtering Integration

---

## 📚 Weitere Ressourcen

### Interne Docs
- [System-Architektur](./ARCHITECTURE.md)
- [Event Embedding Konzept](./concepts/event_embedding.md)
- [Event Quick Start](./EVENT_QUICKSTART.md)

### Code-Referenzen
- [song_embedding.py](../song_embedding.py)
- [artist_embedding.py](../artist_embedding.py)
- [event_embedding.py](../event_embedding.py)
- [get_similar_event.py](../get_similar_event.py)

### Externe Links
- [CLAP Model (LAION)](https://github.com/LAION-AI/CLAP)
- [Librosa Audio Analysis](https://librosa.org/)
- [Cosine Similarity](https://en.wikipedia.org/wiki/Cosine_similarity)

---

## 🤝 Contributing

### Neue Features hinzufügen

1. Konzept erstellen in `documentation/concepts/`
2. Implementierung in entsprechendem Modul
3. Tests schreiben
4. Dokumentation aktualisieren

### Dokumentation verbessern

Beiträge willkommen! Besonders:
- API-Dokumentation
- Mehr Beispiele
- Tutorials
- Übersetzungen

---

## 📝 Changelog

### Version 1.0.0 (2025-10-10)
- ✅ Event Embedding System
- ✅ Event Similarity Search
- ✅ Vollständige Dokumentation
- ✅ Architecture Diagrams

### Version 0.5.0
- ✅ Song, Artist, User Embeddings
- ✅ Artist Similarity (Robust Method)

---

**Zuletzt aktualisiert**: 2025-10-10  
**Maintained by**: Rave Compass Team
