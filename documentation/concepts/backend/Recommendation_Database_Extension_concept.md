# Software Design Document – Recommendation Database Extension

## 1. Overview
Diese Erweiterung der bestehenden ADE-App-Datenbank ermöglicht die Einführung eines **Recommendation-Systems**, das Events auf Basis der User-Präferenzen vorschlägt.  
Ziel ist es, **User-Feedback granularer zu speichern** (auch für Artists), **Events direkter zu taggen** (Genres, Facets) und eine strukturierte **Empfehlungspipeline** zu schaffen, die nachvollziehbar macht, warum ein Event empfohlen wird.

---

## 2. Scope

### In-Scope
- **UserArtistFeedback**  
  - Speicherung von Likes/Dislikes für Artists inkl. Quelle und Zeitstempel

- **Event-Tagging**  
  - `EventGenre`: direkte Zuordnung von Events zu Genres  
  - `EventFacet`: direkte Zuordnung von Events zu Facetten  
  - Möglichkeit, Gewichtungen pro Tag zu speichern (z. B. Haupt- vs. Neben-Genre)

- **Recommendation-Pipeline**  
  - `Recommendation`: Zuordnung von Events zu Usern mit Score, Rank und Rationale  
  - `RecommendationEvidence`: strukturierte Gründe für eine Empfehlung (Artist, Genre, Facet mit Gewichtung/Contribution)

### Out-of-Scope
- Recommendation-Algorithmus selbst (Embedding-Berechnung, ML-Modelle)
- Echtzeit-Synchronisation mit Spotify/Apple Music APIs
- Visualisierung im Frontend (separat definiert)

---

## 3. Functional Requirements

1. **User Feedback**  
   - User kann Artist liken/disliken → Speicherung in `UserArtistFeedback`
   - Quelle (z. B. User-Aktion, Spotify-Import) wird mitgespeichert

2. **Event Tagging**  
   - Events können direkt Genres und Facets zugeordnet bekommen  
   - Optional: Gewichtung (0–1) für die Stärke der Zuordnung

3. **Recommendation-Run**  
   - Pro User werden mehrere `Recommendation`-Einträge erzeugt

4. **Recommendation Storage**  
   - Pro Empfehlung wird Score, Rank und optionale rationale Beschreibung gespeichert
   - Pro Empfehlung können mehrere `RecommendationEvidences` angelegt werden (z. B. „Artist overlap: 0.8“)

5. **Explainability**  
   - Evidences zeigen klar die Faktoren (Artist, Genre, Facet) und deren Gewichtung
   - Frontend kann diese Informationen direkt darstellen

---

## 4. Non-Functional Requirements

- **Performance**: Schreiben von Recommendation-Daten muss bulkfähig sein (CreateMany)  
- **Scalability**: Empfehlungstabellen wachsen proportional mit Useranzahl × Events (Indizes notwendig)  
- **Maintainability**: Erweiterungen leicht möglich (z. B. neue Evidence-Typen)  
- **Data Protection**: User-bezogene Daten DSGVO-konform löschbar

---

## 5. Database Design (New Models)

### UserArtistFeedback
- speichert Likes/Dislikes pro Artist/User
- erlaubt differenzierte Präferenz-Analyse

### EventGenre & EventFacet
- direkte Tags am Event
- entlastet die komplexe Ableitung über Artists

### Recommendation
- Event-Empfehlung für einen User
- enthält Score, Rank und rationale Beschreibung

### RecommendationEvidence
- strukturierte Gründe pro Recommendation
- referenziert Artist, Genre, Facet
- speichert Gewichtung und Contribution

```prisma
// Neue Models für erweiterte Empfehlungen und Event-Tagging
model EventGenre {
  eventId String
  genreId String
  weight  Float
}

model EventFacet {
  eventId String
  facetId String
  weight  Float
}

model UserArtistFeedback {
  userId    String
  artistId  String
  action    SongFeedbackAction @default(LIKE)
  source    String?
  createdAt DateTime @default(now())
}

model Recommendation {
  id        String @id @default(cuid())
  userId    String
  eventId   String
  score     Float
  rank      Int
  rationale String?
  evidence  RecommendationEvidence[]
}

model RecommendationEvidence {
  id               String @id @default(cuid())
  recommendationId String
  type             EvidenceType
  artistId         String?
  genreId          String?
  facetId          String?
  weight           Float
  contribution     Float
  note             String?
}

enum SongFeedbackAction {
  LIKE
  DISLIKE
}

enum EvidenceType {
  ARTIST
  GENRE
  FACET
  SONG
}
```

---

## 6. Important APIs 

```typescript
// Event-Genre/Facet-Management
POST /api/events/:id/update-tags   // Event-Tags automatisch aktualisieren
GET /api/events/:id/genres         // Event-Genres abrufen
GET /api/events/:id/facets         // Event-Facets abrufen
POST /api/events/:id/genres        // Event-Genres setzen
POST /api/events/:id/facets        // Event-Facets setzen

POST /api/feedback                 // Feedback einreichen
POST /api/feedback/batch           // Mehrere Feedbacks
GET /api/feedback/user/:userId     // Nutzer-Feedback-Historie
GET /api/feedback/user/:userId/stats // Nutzer-Statistiken
GET /api/feedback/user/:userId/profile // Nutzer-Genre-Profil
GET /api/feedback/user/:userId/top-genres // Top-Genres

// Neue Artist-spezifische Feedback-Endpoints
POST /api/feedback/artist          // Artist-spezifisches Feedback -> User liked/disliked Artist
POST /api/feedback/artist/batch    // Batch Artist-Feedback
GET /api/feedback/artist/:userId   // User Artist Feedback Historie
GET /api/feedback/artist/:userId/stats // User Artist Feedback Statistiken
DELETE /api/feedback/artist/:userId/:artistId // Artist-Feedback löschen

// Neue Recommendation-Persistierung
POST /api/recommend/save           // Empfehlung persistieren
GET /api/recommend/:id             // Spezifische Empfehlung
GET /api/recommend/user/:userId    // Gespeicherte Empfehlungen
GET /api/recommend/event/:eventId  // Event-Empfehlungen
GET /api/recommend/user/:userId/stats // Empfehlungs-Statistiken
DELETE /api/recommend/user/:userId/event/:eventId // Empfehlung löschen
```


## 7. Example Workflow

1. User liked/disliked Artist → `UserArtistFeedback` wird erstellt.  
2. Recommendation-Service beauftragt ML-Service für Berechnung.  
3. ML-Service berechnet Top-N Events → Backend → schreibt `Recommendation`-Einträge.  
4. Für jedes Event werden `RecommendationEvidence`-Einträge erzeugt (z. B. Artist XY, Genre „Techno“).  
5. Frontend zeigt Eventkarten mit **Highlights** der Evidences (transparente Empfehlung).  

---

## 8. Risks & Mitigations

- **Hohe Datenmenge** bei Evidences → Lösung: Indizes auf Foreign Keys (artistId, genreId, facetId).  
- **Komplexität** bei Recommendation-Runs → Lösung: klare Trennung über `RecommendationJob`.  
- **Inkonsistenzen** zwischen Artists, Genres, Events → Lösung: Foreign Keys mit `onDelete: Cascade` oder Restrict.  

---

## 9. Open Questions
- Soll Recommendation-Historie dauerhaft gespeichert werden oder regelmäßig bereinigt?  
- Wie viele Evidences pro Recommendation maximal sinnvoll (Top-3 Gründe vs. alle)?  
- Brauchen wir eine Priorisierung der Evidences im Frontend (Contribution-Sortierung)?  

---
