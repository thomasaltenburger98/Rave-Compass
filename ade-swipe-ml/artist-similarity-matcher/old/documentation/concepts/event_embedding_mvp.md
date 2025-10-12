# Event Embedding MVP – Phase 1

## Ziel
Musikalische Events (z.B. Festival-Stages, Club-Nights) werden durch die Aggregation der Artist-Embeddings ihres Line-ups als Vektor dargestellt. So kann man Events charakterisieren, vergleichen und für User personalisiert empfehlen.

## Grundprinzip
Jeder Event-Vektor entsteht durch das Zusammenfassen aller zugehörigen Artist-Vektoren. Die Dimensionalität bleibt identisch zu den Artist-Embeddings.

## Pipeline
1. **Artist Embeddings laden**
	- `artist_vectors.npy` und `artist_embeddings_index.json`
2. **Event-Daten laden**
	- Input: Event-Objekt mit Liste der Artists (z.B. aus JSON)
3. **Artist-Matching**
	- Für jeden Artist im Event wird der passende Vektor aus dem Index gesucht
4. **Aggregation**
	- **MVP-Strategie:** Einfacher Mittelwert (mean) aller Artist-Vektoren
	- Optional: Headliner können doppelt gewichtet werden (mean mit Gewichtung)
5. **Speichern**
	- `event_vectors.npy` und `event_embeddings_index.json`
	- Pro Event: `{event_id}_embedding.json`

## Aggregationsstrategie (MVP)
- **Mean Aggregation:**
  ```python
  event_vector = mean(artist_vectors)
  ```
- **Optional:**
  - Headliner-Gewichtung: Headliner = 2.0, Support = 1.0
  - Falls keine Gewichtung: alle Artists gleich

## Output
- Event-Vektoren: `event_vectors.npy` (N_events × D)
- Index: `event_embeddings_index.json` (Metadaten, Zuordnung Event → Artists)
- Pro Event: `{event_id}_embedding.json` (Details)

## Use Cases
- Event-Similarity: Finde ähnliche Events
- User-Event-Matching: Vergleiche User-Embedding mit Event-Embedding
- Event-Charakterisierung: Zeige den "Sound" eines Events

## Limitationen (MVP)
- Keine Diversity-Metriken
- Keine facet-spezifische Aggregation
- Keine Zeitverläufe, keine Set-Längen
- Outlier-Artists werden verwässert

## Erweiterungspotenzial
- Diversity-Metriken (Varianz, Range)
- Facet-Aggregation (z.B. Genre-Voting)
- Zeitliche Gewichtung (Set-Order)
- Popularitätsgewichtung

---
**Phase 1 MVP:**
Ein Event-Vektor ist der (gewichtete) Mittelwert aller zugehörigen Artist-Vektoren.
