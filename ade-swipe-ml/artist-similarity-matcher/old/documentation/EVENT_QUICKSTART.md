# Event Embedding - Quick Start Guide

## 🚀 Schnellstart

### 1. Prerequisites
Stelle sicher, dass Artist-Embeddings bereits erstellt sind:
```bash
python3 artist_embedding.py
```

### 2. Event-Daten vorbereiten

Erstelle `downloads/events.json` mit deinen Event-Daten:

```json
{
  "events": [
    {
      "event_id": "ade2024_awakenings_mainstage",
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
      "weights": {
        "Adam Beyer": 2.0,
        "Charlotte de Witte": 2.0,
        "Amelie Lens": 1.5,
        "Nina Kraviz": 1.0
      },
      "metadata": {
        "venue_capacity": 5000,
        "duration_hours": 8,
        "peak_time": "23:00-01:00"
      }
    }
  ]
}
```

### 3. Event-Embeddings erstellen

```bash
python3 event_embedding.py
```

**Output:**
- `downloads/event_embeddings/event_vectors.npy` - Numerische Vektoren
- `downloads/event_embeddings/event_embeddings_index.json` - Index mit Metadaten
- `downloads/event_embeddings/{event_id}_embedding.json` - Per-Event Details

### 4. Ähnliche Events finden

```bash
# Liste aller Events anzeigen
python3 get_similar_event.py

# Ähnliche Events finden
python3 get_similar_event.py "ade2024_awakenings_mainstage" --top 5
```

## 📊 Output-Beispiel

```
Query event: Awakenings - Main Stage
Event ID: ade2024_awakenings_mainstage
Lineup: Adam Beyer, Charlotte de Witte, Amelie Lens, Nina Kraviz
Cohesion: 0.823

Similar events:
 1. Drumcode Showcase                        | cosine=+0.8912
    ID: ade2024_drumcode_showcase
    Lineup: Adam Beyer, Bart Skils, Sam Paganini...
    Cohesion: 0.854

 2. DGTL Festival - Techno Stage             | cosine=+0.7634
    ID: ade2024_dgtl_techno
    Lineup: Charlotte de Witte, Amelie Lens, ANNA...
    Cohesion: 0.789
```

## 🎯 Use Cases

### 1. Event-Discovery für Users
```python
from event_embedding import compute_event_embedding
from get_similar_event import get_similar_events

# User sucht ähnliche Events zu einem Event, das er mag
similar = get_similar_events("ade2024_awakenings_mainstage", top_k=10)
```

### 2. Line-up-Kohärenz analysieren
```python
# Prüfe, wie gut die Artists zusammenpassen
event_data = load_event("my_event")
diversity = event_data["diversity_metrics"]

if diversity["cohesion_score"] > 0.8:
    print("Sehr kohärentes Line-up!")
elif diversity["cohesion_score"] < 0.5:
    print("Sehr diverses Line-up!")
```

### 3. User-Event-Matching
```python
from user_embedding import load_user_vector
from event_embedding import load_event_vectors
import numpy as np

# Lade User- und Event-Vektoren
user_vec = load_user_vector(user_id)
event_vecs, event_ids = load_event_vectors()

# Berechne Similarity
similarities = cosine_similarity(user_vec, event_vecs)

# Ranke Events
ranked = sorted(zip(event_ids, similarities), 
                key=lambda x: x[1], reverse=True)
```

## ⚙️ Konfiguration

### Aggregations-Methode ändern

In `event_embedding.py`, Zeile ~150:
```python
# Options: 'mean', 'weighted', 'statistical'
aggregation_method = "mean"
```

**Mean**: Einfacher Durchschnitt aller Artists
```python
event_vector = mean(artist_vectors)
```

**Weighted**: Gewichteter Durchschnitt (Headliner > Support)
```python
event_vector = weighted_mean(artist_vectors, weights)
# Requires 'weights' in events.json
```

**Statistical**: Mean + Std + Max + Min
```python
event_vector = [mean, std, max, min]  # 4x Dimension
```

## 🔧 Troubleshooting

### Problem: "Artist not found"
```
[INFO] Event 'My Event': 2 artists not found: Unknown Artist 1, Unknown Artist 2
```

**Lösung**: 
1. Prüfe Artist-Namen in `events.json` (exakte Schreibweise!)
2. Liste verfügbare Artists:
```bash
python3 -c "import json; print(json.load(open('downloads/artist_embeddings/artist_embeddings_index.json'))['artists'])"
```

### Problem: "No events.json found"
```
[INFO] No events.json found at downloads/events.json
```

**Lösung**: 
Das Script erstellt automatisch eine Beispiel-Datei. Bearbeite `downloads/events.json` mit deinen Event-Daten.

### Problem: "Vectors dimension mismatch"
```
[WARN] Vector dimensions differ: {128, 256}. Padding to max dimension.
```

**Lösung**: 
Tritt auf, wenn `statistical` Aggregation mit `mean` gemischt wird. Verwende konsistent eine Methode.

## 📈 Erweiterungen

### Custom Event-Data Source
Ersetze die JSON-Datei durch eine API oder Datenbank:

```python
# In event_embedding.py
def load_events_from_api():
    response = requests.get("https://api.example.com/events")
    return response.json()["events"]

# Ersetze:
events_json = _safe_load_json(events_data_path)
# Mit:
events = load_events_from_api()
```

### Real-time Updates
Für dynamische Line-ups:

```python
def update_event_embedding(event_id, new_artist):
    """Add artist to existing event embedding incrementally."""
    old_vector = load_event_vector(event_id)
    old_count = get_artist_count(event_id)
    new_vector = load_artist_vector(new_artist)
    
    updated = (old_vector * old_count + new_vector) / (old_count + 1)
    save_event_vector(event_id, updated)
```

### Multi-Stage Events
Für Festivals mit mehreren Stages:

```json
{
  "event_id": "tomorrowland2024",
  "event_name": "Tomorrowland 2024",
  "stages": [
    {
      "stage_id": "mainstage",
      "artists": ["Artist 1", "Artist 2"]
    },
    {
      "stage_id": "freedom_stage",
      "artists": ["Artist 3", "Artist 4"]
    }
  ]
}
```

## 📚 Weitere Ressourcen

- [Event Embedding Konzept](./documentation/concepts/event_embedding.md) - Vollständige Dokumentation
- [Artist Embedding](./artist_embedding.py) - Basis für Event-Embeddings
- [Get Similar Artist](./get_similar_artist.py) - Ähnliche Logik für Artists

## 🎉 Fertig!

Du kannst jetzt:
- ✅ Events durch ihre Line-ups charakterisieren
- ✅ Ähnliche Events finden
- ✅ User mit passenden Events matchen
- ✅ Line-up-Kohärenz analysieren
