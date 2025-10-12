# 🔗 Wie die Embeddings untereinander wirken

## 🎯 Überblick: Das Embedding-Ökosystem

Alle Embeddings haben **die gleiche Dimensionalität (61 Dimensionen)**, was direkte Vergleiche ermöglicht!

```
┌─────────────────────────────────────────────────────────────────┐
│                    ALLE 61 DIMENSIONEN                           │
│  [Genre Scores | Mood Scores | Vocal | Context | Character |   │
│   Audio Features (Tempo, Energy, Bass, etc.)]                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔄 1. Song → Artist → Event (Aggregations-Kette)

### Von unten nach oben:

```
🎵 SONG LEVEL (Basis)
├── Track 1: "Sahara" - Astrix          [61-dim Vektor]
├── Track 2: "Coolio Remix" - Astrix    [61-dim Vektor]
└── Track 3: "..." - Astrix             [61-dim Vektor]
    │
    │ AGGREGATION (Mean)
    ▼
👨‍🎤 ARTIST LEVEL
└── Astrix Artist-Embedding             [61-dim Vektor]
    = mean([Track 1, Track 2, Track 3])
    
    │
    │ AGGREGATION (Weighted Mean)
    ▼
🎪 EVENT LEVEL
└── "Psytrance Night"                   [61-dim Vektor]
    = weighted_mean([Astrix, Vini Vici, Ace Ventura])
    mit Headliner-Gewichtung: Vini Vici × 2.0
```

### Was wird vererbt?

**Song → Artist:**
```python
# Jeder Artist bekommt den Durchschnitt seiner Songs
artist_vector[genre_dim] = mean(song_vectors[:, genre_dim])
artist_vector[tempo_dim] = mean(song_vectors[:, tempo_dim])
# ... für alle 61 Dimensionen

# Beispiel:
# Song 1: Psytrance=0.9, Tempo=145
# Song 2: Psytrance=0.8, Tempo=140
# Song 3: Psytrance=0.85, Tempo=142
# ➜ Artist: Psytrance=0.85, Tempo=142.3
```

**Artist → Event:**
```python
# Event bekommt gewichteten Durchschnitt der Line-up Artists
if headliner:
    weight = 2.0
else:
    weight = 1.0
    
event_vector = sum(weight * artist_vector) / sum(weights)

# Beispiel:
# Vini Vici (Headliner):   Psytrance=0.9, Energy=8.5  (weight=2.0)
# Astrix:                   Psytrance=0.85, Energy=8.2 (weight=1.0)
# Ace Ventura:              Psytrance=0.8, Energy=8.0  (weight=1.0)
# ➜ Event:                  Psytrance=0.86, Energy=8.3
```

---

## 👤 2. User-Embedding: Parallele Aggregation

User-Embeddings entstehen **direkt aus Songs** (nicht über Artists!):

```
🎵 Song 1 (liked)  ──┐
🎵 Song 2 (liked)  ──┤
🎵 Song 3 (liked)  ──┼──► MEAN ──► 👤 User-Embedding [61-dim]
🎵 Song 4 (liked)  ──┤
🎵 Song 5 (liked)  ──┘
```

**Inkrementelles Update:**
```python
# User liked einen neuen Song
new_mean = (old_count × old_mean + new_song_vector) / (old_count + 1)

# User hat 10 Songs geliked, liked jetzt Song 11
user_vec = (10 × user_vec + song_11) / 11
```

---

## 🔀 3. Vergleiche zwischen den Ebenen

### A) Artist-zu-Artist Similarity

```python
similarity(Astrix, Vini Vici) = cosine(artist_vec_1, artist_vec_2)

# Beide haben hohe Werte in:
# - Genre: Psytrance (0.9, 0.85)
# - Mood: Energetic (0.8, 0.85)
# - Tempo: ~140 BPM
# ➜ High Similarity (0.87)
```

**Interpretation:**
- Hohe Similarity → Ähnlicher Sound, ähnliches Genre
- Niedrige Similarity → Verschiedene Stile

### B) User-zu-Artist Matching

```python
similarity(User, Astrix) = cosine(user_vec, astrix_vec)

# User hat viele Psytrance-Tracks geliked
# User-Vektor: Psytrance=0.88, Energy=8.3
# Astrix-Vektor: Psytrance=0.85, Energy=8.2
# ➜ High Similarity (0.91) → Gute Empfehlung!
```

**Use Case: Artist-Empfehlungen**
```python
# Finde beste Artists für User
scores = [cosine(user_vec, artist_vec) for artist_vec in all_artists]
best_artists = top_k(scores, k=10)
```

### C) User-zu-Event Matching

```python
similarity(User, Event) = cosine(user_vec, event_vec)

# User mag Psytrance (0.88)
# Event "Psytrance Night": Psytrance=0.86
# ➜ High Similarity (0.89) → Event passt perfekt!

# User mag House (0.3)
# Event "Techno Rave": Techno=0.9
# ➜ Low Similarity (0.42) → Event passt nicht
```

**Use Case: Event-Empfehlungen**
```python
# Finde beste Events für User
scores = [cosine(user_vec, event_vec) for event_vec in all_events]
recommended_events = top_k(scores, k=5)
```

### D) Event-zu-Event Similarity

```python
similarity(Event_A, Event_B) = cosine(event_vec_A, event_vec_B)

# Event A: "Psytrance Night" (Astrix, Vini Vici)
# Event B: "Progressive Night" (Neelix, Liquid Soul)
# Beide haben Psytrance-Artists
# ➜ Medium-High Similarity (0.72)

# Event C: "House Night" (Dixon, Âme)
# ➜ Low Similarity (0.35)
```

**Use Case: "Du magst X, probier Y"**
```python
# User geht zu Event X
# Finde ähnliche Events
similar_events = get_similar_events(event_X, top_k=5)
```

---

## 🎨 4. Facetten-Interaktion

Jede Dimension wirkt unterschiedlich stark:

### Genre-Dimensionen (stärkstes Signal)
```
Dimension 0-21: Genre Scores
- Psytrance, Techno, House, Trance, etc.
- Gewicht: 35% (in robust-Methode)

Wenn zwei Vektoren hier übereinstimmen:
➜ HOHE Similarity (gleicher Musik-Stil)
```

### Mood-Dimensionen
```
Dimension 22-35: Mood Scores
- Energetic, Dark, Uplifting, Hypnotic, etc.
- Gewicht: 25%

Ähnliche Moods:
➜ Ähnliches "Feeling" der Musik
```

### Audio-Features
```
Dimension 36-61: Numerische Features
- Tempo, Energy, Bass, Brightness, etc.
- Gewicht: 15%

Ähnliche Features:
➜ Ähnlicher technischer Sound
```

### Beispiel: Warum sind Astrix und Vini Vici ähnlich?

```python
Astrix:
  Genre: {Psytrance: 0.85, Progressive: 0.3}
  Mood: {Energetic: 0.8, Hypnotic: 0.7}
  Tempo: 142 BPM
  Energy: 8.2/10

Vini Vici:
  Genre: {Psytrance: 0.9, Progressive: 0.35}
  Mood: {Energetic: 0.85, Uplifting: 0.7}
  Tempo: 140 BPM
  Energy: 8.5/10

Cosine Similarity: 0.87
➜ Sehr ähnlich!
```

**Warum?**
1. Gleiche Genre-Hauptkategorie (Psytrance)
2. Ähnlicher Mood (Energetic)
3. Ähnlicher Tempo (140-145 BPM)
4. Ähnliche Energy-Levels

---

## 🔍 5. Praktische Interaktionen

### Scenario 1: Neuer User kommt in die App

```
1. User wählt 3-5 Artists die er mag
   ├─ Astrix
   ├─ Vini Vici
   └─ Ace Ventura

2. System lädt Artist-Embeddings
   artist_vecs = [astrix_vec, vini_vec, ace_vec]

3. Initialer User-Vektor = Mean der gewählten Artists
   user_vec = mean(artist_vecs)
   ➜ User-Profil: Psytrance-Fan, High Energy

4. Finde passende Events
   for event in all_events:
       score = cosine(user_vec, event.vector)
   
   ➜ Top Match: "Transmission Prague" (Psytrance-Festival)
   ➜ Score: 0.91
```

### Scenario 2: User swiped mehrere Events

```
1. User liked: "Psytrance Night" (Astrix, Vini Vici)
   ├─ Event-Vektor hat: Psytrance=0.86, Energy=8.3
   └─ Update User-Vektor mit diesem Event-Vektor

2. User disliked: "Techno Rave" (Adam Beyer, Amelie Lens)
   └─ (optional) Reduziere Techno-Anteil im User-Profil

3. Neuberechnung:
   user_vec = incremental_mean([liked_events])
   
4. Re-rank verbleibende Events
   ➜ Mehr Psytrance-Events weiter oben
   ➜ Techno-Events weiter unten
```

### Scenario 3: Event-Discovery

```
User fragt: "Welche Events sind ähnlich zu Awakenings?"

1. Lade Awakenings Event-Vektor
   awakenings_vec = load_event("awakenings")
   ➜ Techno=0.9, Hard Techno=0.7, Energy=9.0

2. Berechne Similarity zu allen anderen Events
   scores = [cosine(awakenings_vec, e) for e in all_events]

3. Sortiere nach Similarity
   similar_events = top_k(scores, k=5)
   
   ➜ #1 "Time Warp" (Techno, Energy=8.8) - Score: 0.94
   ➜ #2 "Verknipt" (Hard Techno) - Score: 0.89
   ➜ #3 "Awakenings Easter" - Score: 0.87
```

---

## 📊 6. Mathematische Interaktion

### Cosine Similarity (Herzstück)

```python
def cosine_similarity(vec_A, vec_B):
    """
    Misst den Winkel zwischen zwei Vektoren.
    
    Wert: -1 bis +1
    +1 = Identisch (0° Winkel)
     0 = Orthogonal (90° Winkel, keine Ähnlichkeit)
    -1 = Gegenteil (180° Winkel)
    """
    dot_product = sum(vec_A[i] * vec_B[i] for i in range(61))
    norm_A = sqrt(sum(vec_A[i]**2 for i in range(61)))
    norm_B = sqrt(sum(vec_B[i]**2 for i in range(61)))
    return dot_product / (norm_A * norm_B)
```

### Was bedeutet das konkret?

**Hohe Similarity (0.8 - 1.0):**
- Vektoren zeigen in fast die gleiche Richtung
- Ähnliche Werte in den meisten Dimensionen
- Interpretation: **Sehr ähnlicher Musik-Stil**

**Mittlere Similarity (0.4 - 0.7):**
- Vektoren haben einige Überschneidungen
- Manche Dimensionen ähnlich, andere nicht
- Interpretation: **Teilweise verwandter Sound**

**Niedrige Similarity (0.0 - 0.3):**
- Vektoren zeigen in verschiedene Richtungen
- Kaum gemeinsame Eigenschaften
- Interpretation: **Komplett verschiedene Stile**

### Beispiel-Berechnung:

```python
# Vereinfacht auf 3 Dimensionen zur Illustration
Astrix:    [0.9  (Psytrance), 0.8 (Energetic), 142 (Tempo)]
Vini Vici: [0.85 (Psytrance), 0.85 (Energetic), 140 (Tempo)]

# Normalisiert (L2-Norm = 1)
Astrix_norm:    [0.56, 0.50, 0.66]
Vini Vici_norm: [0.55, 0.55, 0.64]

# Dot Product
similarity = 0.56×0.55 + 0.50×0.55 + 0.66×0.64
          = 0.308 + 0.275 + 0.422
          = 1.005
          ≈ 1.0 (nach Normalisierung)
          
➜ Sehr hohe Similarity!
```

---

## 🎯 7. Dimensionen-Einfluss auf Similarity

### Welche Dimensionen dominieren?

```python
# Bei Robust-Methode (get_similar_artist.py):
GROUP_WEIGHTS = {
    "genre":     0.35,  # Stärkster Einfluss!
    "mood":      0.25,
    "character": 0.15,
    "numeric":   0.15,
    "vocal":     0.05,
    "context":   0.05,
}
```

**Interpretation:**
1. **Genre** ist am wichtigsten (35%)
   - Psytrance vs Techno → großer Unterschied
   
2. **Mood** zweitwichtigst (25%)
   - Energetic vs Melancholic → mittlerer Unterschied
   
3. **Audio-Features** (15%)
   - Tempo, Bass, Energy → kleinerer Einfluss
   
4. **Vocal/Context** (je 5%)
   - Kleinster Einfluss

### Beispiel: Was macht 2 Artists ähnlich?

```
Szenario 1: Gleicher Genre, verschiedener Mood
- Artist A: Techno=0.9, Energetic=0.8
- Artist B: Techno=0.9, Dark=0.8
➜ Similarity: ~0.75 (hoch, aber nicht maximal)

Szenario 2: Verschiedener Genre, gleicher Mood
- Artist A: Psytrance=0.9, Energetic=0.8
- Artist B: Hard Techno=0.9, Energetic=0.8
➜ Similarity: ~0.55 (mittel)

Szenario 3: Gleicher Genre & Mood
- Artist A: Psytrance=0.9, Energetic=0.8
- Artist B: Psytrance=0.85, Energetic=0.85
➜ Similarity: ~0.92 (sehr hoch!)
```

---

## 🔄 8. Feedback-Loop (Dynamische Interaktion)

### Wie User-Verhalten das System beeinflusst:

```
┌──────────────────────────────────────────────────────┐
│  USER INTERAGIERT MIT SYSTEM                         │
└──────────────────────────────────────────────────────┘
                    │
                    ▼
┌──────────────────────────────────────────────────────┐
│  Swipe Right (Like) auf Event X                      │
│  ├─ Event X hat: Psytrance=0.9, Energy=8.5          │
│  └─ Event X beinhaltet: Astrix, Vini Vici           │
└──────────────────────────────────────────────────────┘
                    │
                    ▼
┌──────────────────────────────────────────────────────┐
│  UPDATE USER-EMBEDDING (Incremental Mean)            │
│  user_vec_new = (10×user_vec_old + event_X_vec) / 11│
│                                                      │
│  Effekt: User-Vektor verschiebt sich zu:            │
│  ├─ Mehr Psytrance                                  │
│  ├─ Höhere Energy-Präferenz                         │
│  └─ Ähnlicher zu Astrix/Vini Vici                   │
└──────────────────────────────────────────────────────┘
                    │
                    ▼
┌──────────────────────────────────────────────────────┐
│  RE-RANK REMAINING EVENTS                            │
│  for event in remaining_events:                      │
│      new_score = cosine(user_vec_new, event.vec)    │
│                                                      │
│  Resultat:                                           │
│  ├─ Mehr Psytrance-Events steigen im Ranking        │
│  ├─ High-Energy Events bevorzugt                    │
│  └─ House/Ambient Events sinken im Ranking          │
└──────────────────────────────────────────────────────┘
                    │
                    ▼
┌──────────────────────────────────────────────────────┐
│  SHOW PERSONALIZED EVENT RECOMMENDATIONS             │
│  ➜ User bekommt bessere Matches!                    │
└──────────────────────────────────────────────────────┘
```

---

## 🧩 9. Zusammenfassung: Die Interaktions-Matrix

```
           │ Song  │ Artist │ Event │ User
───────────┼───────┼────────┼───────┼──────
Song       │   -   │  Mean  │   -   │ Mean
Artist     │   -   │   -    │W.Mean │  -
Event      │   -   │   -    │   -   │  -
User       │  Add  │   -    │  Add  │  -

Legende:
- Mean:   Durchschnitt (Song → Artist)
- W.Mean: Gewichteter Durchschnitt (Artist → Event)
- Add:    Inkrementelles Hinzufügen (Song/Event → User)
- -:      Keine direkte Interaktion
```

### Vergleiche (Cosine Similarity):

```
           │ Song  │ Artist │ Event │ User
───────────┼───────┼────────┼───────┼──────
Song       │  ✓    │   ✓    │   ✓   │  ✓
Artist     │  ✓    │   ✓    │   ✓   │  ✓
Event      │  ✓    │   ✓    │   ✓   │  ✓
User       │  ✓    │   ✓    │   ✓   │  ✓

✓ = Alle können miteinander verglichen werden!
    (weil alle 61 Dimensionen haben)
```

---

## 💡 10. Praktische Insights

### Was funktioniert gut:

✅ **Artist-zu-Artist**: Sehr präzise
   - Gleicher Genre → hohe Similarity
   - System erkennt Sub-Genres (Psytrance vs Progressive Psytrance)

✅ **User-zu-Event**: Kern der App
   - Präzise Empfehlungen möglich
   - Wird mit jedem Swipe besser

✅ **Event-zu-Event**: Event-Discovery
   - "Ähnliche Events" funktioniert gut
   - Gut für Marketing ("Wenn du X magst...")

### Was ist komplex:

⚠️ **Headliner-Dominanz**
   - Bei Headliner-Gewichtung (2.0×) dominiert der Headliner
   - Event mit Vini Vici (Headliner) + 5 House-Artists
   - → Event-Vektor wird stark Psytrance-lastig

⚠️ **Cold-Start für neue User**
   - Neue User ohne History → generischer Vektor
   - Lösung: Onboarding mit Artist-Auswahl

⚠️ **Genre-Grenzen verschwimmen**
   - "Melodic Techno" ist zwischen Techno und Progressive House
   - System erkennt dies (mittlere Similarity zu beiden)

---

## 🚀 11. Optimierungspotenzial

### Für noch bessere Interaktionen:

1. **Facet-Aware Matching**
   ```python
   # Statt einem Score, mehrere:
   scores = {
       "genre": 0.9,
       "mood": 0.7,
       "energy": 0.85
   }
   # Nutzer kann Präferenz setzen: "Genre ist mir wichtiger"
   ```

2. **Temporal Decay**
   ```python
   # Ältere Likes zählen weniger
   weight = exp(-age_in_days / 30)
   ```

3. **Explicit Feedback**
   ```python
   # User sagt: "Zu viel Techno!"
   user_vec[techno_dim] *= 0.5
   ```

4. **Diversity Bonus**
   ```python
   # Belohne Events mit vielfältigem Line-up
   diversity_score = std(artist_vectors)
   final_score = similarity + 0.1 * diversity_score
   ```

---

**TL;DR**: Alle Embeddings haben 61 Dimensionen und können direkt miteinander verglichen werden (Cosine Similarity). Genre-Dimensionen sind am wichtigsten, gefolgt von Mood. Das System lernt durch User-Swipes und wird kontinuierlich besser!
