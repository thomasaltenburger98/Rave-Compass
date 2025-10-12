# Event Embedding - Quick Start Guide

## 📋 Überblick

Event-Embeddings aggregieren mehrere Artist-Embeddings zu einem einzigen Vektor, der ein musikalisches Event (Festival, Club-Night, Concert) repräsentiert.

## 🚀 Setup

### Voraussetzungen
1. **Artist-Embeddings müssen bereits erstellt sein:**
   ```bash
   python song_embedding.py
   python artist_embedding.py
   ```

2. **Event-Input-Datei erstellen:**
   Erstelle `downloads/events_input.json`:
   ```json
   {
     "events": [
       {
         "event_id": "ade2024_awakenings",
         "event_name": "Awakenings ADE 2024",
         "artists": ["Nina Kraviz", "Adam Beyer", "Amelie Lens"],
         "headliners": ["Nina Kraviz", "Adam Beyer"],
         "metadata": {
           "date": "2024-10-15",
           "venue": "Gashouder",
           "city": "Amsterdam"
         }
       }
     ]
   }
   ```

## 📊 Usage

### 1. Event-Embeddings erstellen
```bash
python event_embedding.py
```

**Output:**
- `downloads/event_embeddings/event_vectors.npy` - Numerische Vektoren
- `downloads/event_embeddings/event_embeddings_index.json` - Index
- `downloads/event_embeddings/<event_id>_embedding.json` - Details pro Event

### 2. Ähnliche Events finden
```bash
# Liste verfügbare Events
python get_similar_events.py

# Finde ähnliche Events
python get_similar_events.py "Awakenings ADE 2024" --top 5
```

### 3. Programmatische Nutzung
```python
import numpy as np
import json

# Event-Embeddings laden
event_vectors = np.load("downloads/event_embeddings/event_vectors.npy")
with open("downloads/event_embeddings/event_embeddings_index.json") as f:
    index = json.load(f)

# Event-Details abrufen
event_id = "ade2024_awakenings"
with open(f"downloads/event_embeddings/{event_id}_embedding.json") as f:
    details = json.load(f)

print(f"Event: {details['event_name']}")
print(f"Artists: {details['matched_artists']}")
```

## 🎯 Use Cases

### 1. Event-zu-Event Empfehlungen
```python
from get_similar_events import get_similar_events

similar = get_similar_events("Awakenings ADE 2024", top_k=5)
for event_id, event_name, score in similar:
    print(f"{event_name}: {score:.3f}")
```

### 2. User-zu-Event Matching
```python
import numpy as np

# User-Embedding laden
user_vec = np.load("downloads/user_embeddings/user_123.npy")

# Event-Embeddings laden
event_vectors = np.load("downloads/event_embeddings/event_vectors.npy")

# Cosine Similarity berechnen
def cosine_similarity(a, b):
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))

# Beste Events für User finden
scores = [cosine_similarity(user_vec, event_vec) for event_vec in event_vectors]
best_event_idx = np.argmax(scores)
print(f"Best match score: {scores[best_event_idx]:.3f}")
```

### 3. Event-Charakterisierung
```python
# Lade Event-Details
with open("downloads/event_embeddings/ade2024_awakenings_embedding.json") as f:
    event = json.load(f)

print(f"Event: {event['event_name']}")
print(f"Line-up: {', '.join(event['matched_artists'])}")
print(f"Match Rate: {event['num_matched']}/{event['num_artists']}")
```

## ⚙️ Konfiguration

### Headliner-Gewichtung
Im MVP werden Headliner doppelt gewichtet (2.0 vs 1.0):
```python
# In event_embedding.py
use_headliner_weighting=True  # Standard
```

Um gleiche Gewichtung zu nutzen:
```python
use_headliner_weighting=False
```

### Event-Input Format
**Minimale Angabe:**
```json
{
  "event_id": "my_event",
  "event_name": "My Event",
  "artists": ["Artist 1", "Artist 2"]
}
```

**Vollständige Angabe:**
```json
{
  "event_id": "my_event",
  "event_name": "My Event",
  "artists": ["Artist 1", "Artist 2", "Artist 3"],
  "headliners": ["Artist 1"],
  "metadata": {
    "date": "2024-10-15",
    "venue": "Club XYZ",
    "city": "Amsterdam",
    "genre": "Techno",
    "capacity": 2000
  }
}
```

## 🔧 Troubleshooting

### Problem: "Artist 'XYZ' not found in embeddings"
**Lösung:** Der Artist wurde nicht in `artist_embedding.py` verarbeitet.
1. Füge Songs des Artists zu `song_embedding.py` hinzu
2. Führe die Pipeline erneut aus:
   ```bash
   python song_embedding.py
   python artist_embedding.py
   python event_embedding.py
   ```

### Problem: "No events to process"
**Lösung:** Erstelle `downloads/events_input.json` mit deinen Events.
- Beim ersten Aufruf von `event_embedding.py` wird automatisch eine Beispieldatei erstellt
- Bearbeite diese Datei mit deinen tatsächlichen Events

### Problem: Event-Similarity gibt unerwartete Ergebnisse
**Mögliche Ursachen:**
1. **Zu wenig Overlap im Line-up**: Events mit komplett unterschiedlichen Artists haben niedrige Similarity
2. **Fehlende Artists**: Wenn viele Artists nicht gematched werden können, ist der Event-Vektor nicht repräsentativ
3. **Headliner-Dominanz**: Bei aktivierter Headliner-Gewichtung dominieren diese das Event-Profil

**Lösungen:**
- Deaktiviere Headliner-Gewichtung für ausgewogenere Ergebnisse
- Stelle sicher, dass alle wichtigen Artists in den Embeddings vorhanden sind
- Prüfe die `num_matched`/`num_artists` Ratio in den Event-Details

## 📈 Nächste Schritte

### Phase 2 Erweiterungen (geplant):
- **Diversity-Metriken**: Varianz und Range innerhalb des Line-ups
- **Facet-Aware Aggregation**: Genre-Voting, Mood-Mix, Energy-Range
- **Zeitliche Gewichtung**: Set-Order, Peak-Time-Slots
- **Popularity-Gewichtung**: Spotify-Listener als Gewichtungsfaktor
- **Multi-Stage Events**: Separate Embeddings pro Stage

### Integration in Swipe-App:
1. **Pre-compute**: Alle Event-Embeddings vor App-Start berechnen
2. **Real-time Matching**: User-Embedding mit Event-Embeddings vergleichen
3. **Personalisierte Rankings**: Events nach User-Similarity sortieren
4. **Swipe-Feedback**: User-Swipes nutzen, um User-Embedding zu aktualisieren

## 📚 Dokumentation

- **Konzept**: `documentation/concepts/event_embedding_mvp.md`
- **Pipeline**: `documentation/pipeline.md`
- **API**: Siehe Code-Kommentare in `event_embedding.py`

## 🤝 Support

Bei Fragen oder Problemen:
1. Prüfe die Logs während der Embedding-Generierung
2. Validiere das Format von `events_input.json`
3. Stelle sicher, dass alle Dependencies installiert sind
