# System-Architektur Übersicht

## 🏗️ Gesamtsystem Pipeline

```mermaid
flowchart TD
    A[YouTube Videos] --> B[song_embedding.py]
    B --> C[Song Analysis JSON]
    C --> D[artist_embedding.py]
    D --> E[Artist Vectors]
    
    E --> F[get_similar_artist.py]
    F --> G[Artist Recommendations]
    
    E --> H[event_embedding.py]
    I[Event Line-ups JSON] --> H
    H --> J[Event Vectors]
    
    J --> K[get_similar_event.py]
    K --> L[Event Recommendations]
    
    C --> M[user_embedding.py]
    N[User Likes] --> M
    M --> O[User Profile Vectors]
    
    O --> P[User-Artist Matching]
    E --> P
    
    O --> Q[User-Event Matching]
    J --> Q
    
    style B fill:#4CAF50
    style D fill:#2196F3
    style H fill:#FF9800
    style M fill:#9C27B0
    style F fill:#00BCD4
    style K fill:#FFC107
    style P fill:#E91E63
    style Q fill:#F44336
```

## 📊 Daten-Flow Detailliert

### 1️⃣ Song Embedding Flow

```mermaid
flowchart LR
    A[YouTube URL] --> B[Download Audio]
    B --> C[Audio File]
    C --> D[CLAP Model]
    C --> E[Librosa Features]
    
    D --> F[Genre Labels]
    D --> G[Mood Labels]
    D --> H[Vocal Labels]
    D --> I[Context Labels]
    D --> J[Character Labels]
    
    E --> K[Tempo/BPM]
    E --> L[Energy/Loudness]
    E --> M[Spectral Features]
    E --> N[Bass/Brightness]
    
    F --> O[Song Vector]
    G --> O
    H --> O
    I --> O
    J --> O
    K --> O
    L --> O
    M --> O
    N --> O
    
    O --> P[song_vectors.npy]
    O --> Q[*_analysis.json]
```

### 2️⃣ Artist Embedding Flow

```mermaid
flowchart LR
    A[Song Analyses] --> B[Group by Artist]
    B --> C[Artist: Songs List]
    
    C --> D[Mean Genre Scores]
    C --> E[Mean Mood Scores]
    C --> F[Mean Vocal Scores]
    C --> G[Mean Context Scores]
    C --> H[Mean Character Scores]
    C --> I[Mean Audio Features]
    
    D --> J[Artist Vector]
    E --> J
    F --> J
    G --> J
    H --> J
    I --> J
    
    J --> K[artist_vectors.npy]
    J --> L[*_embedding.json]
```

### 3️⃣ Event Embedding Flow

```mermaid
flowchart LR
    A[Event JSON] --> B[Line-up Artists]
    B --> C[Find Artist Vectors]
    
    C --> D{Aggregation Method}
    
    D -->|mean| E[Simple Average]
    D -->|weighted| F[Weighted Average]
    D -->|statistical| G[Mean+Std+Max+Min]
    
    E --> H[Event Vector]
    F --> H
    G --> H
    
    H --> I[Diversity Metrics]
    I --> J[Cohesion Score]
    I --> K[Genre Entropy]
    
    H --> L[event_vectors.npy]
    J --> M[*_embedding.json]
    K --> M
```

### 4️⃣ User Embedding Flow

```mermaid
flowchart LR
    A[User Likes Song] --> B[Find Song Vector]
    B --> C[Load User Vector]
    C --> D{User Exists?}
    
    D -->|Yes| E[Incremental Mean Update]
    D -->|No| F[Create New Vector]
    
    E --> G[Updated User Vector]
    F --> G
    
    G --> H[user_vector.npy]
    G --> I[user_meta.json]
    
    I --> J[Like Count]
    I --> K[Profile Stats]
```

## 🔍 Similarity Berechnung

### Artist Similarity (Robust Method)

```mermaid
flowchart TD
    A[Artist Vectors] --> B[Split by Facets]
    
    B --> C[Genre Vectors]
    B --> D[Mood Vectors]
    B --> E[Vocal Vectors]
    B --> F[Context Vectors]
    B --> G[Character Vectors]
    B --> H[Numeric Features]
    
    C --> I[Drop Zero-Var]
    D --> J[Drop Zero-Var]
    E --> K[Drop Zero-Var]
    F --> L[Drop Zero-Var]
    G --> M[Drop Zero-Var]
    H --> N[Drop Zero-Var]
    
    I --> O[L2 Normalize]
    J --> P[L2 Normalize]
    K --> Q[L2 Normalize]
    L --> R[L2 Normalize]
    M --> S[L2 Normalize]
    N --> T[L2 Normalize]
    
    O --> U[Weight × 0.35]
    P --> V[Weight × 0.25]
    Q --> W[Weight × 0.05]
    R --> X[Weight × 0.05]
    S --> Y[Weight × 0.15]
    T --> Z[Weight × 0.15]
    
    U --> AA[Concatenate]
    V --> AA
    W --> AA
    X --> AA
    Y --> AA
    Z --> AA
    
    AA --> AB[Final L2 Normalize]
    AB --> AC[Cosine Similarity]
    
    AC --> AD[Top-K Similar Artists]
```

### Event Similarity

```mermaid
flowchart TD
    A[Query Event] --> B[Event Vector]
    C[All Event Vectors] --> D[Normalize]
    B --> D
    
    D --> E[Cosine Similarity]
    E --> F[Sort by Similarity]
    F --> G[Exclude Self]
    G --> H[Top-K Similar Events]
    
    H --> I[Add Metadata]
    I --> J[Lineup Info]
    I --> K[Cohesion Score]
    I --> L[Diversity Metrics]
```

## 🎯 Matching Strategien

### User-Artist Matching

```mermaid
flowchart TD
    A[User Vector] --> B[Normalize]
    C[Artist Vectors] --> D[Normalize]
    
    B --> E[Cosine Similarity]
    D --> E
    
    E --> F[Sort Artists]
    F --> G[Filter by Threshold]
    G --> H[Personalized Recommendations]
```

### User-Event Matching

```mermaid
flowchart TD
    A[User Vector] --> B[Music Match]
    C[Event Vector] --> B
    
    D[User Liked Artists] --> E[Artist Overlap]
    F[Event Line-up] --> E
    
    G[User Diversity Pref] --> H[Diversity Match]
    I[Event Diversity] --> H
    
    B --> J[Weighted Score]
    E --> J
    H --> J
    
    J --> K[Final Match Score]
    K --> L[Rank Events]
```

## 📦 Datenbank-Schema (Konzept)

```mermaid
erDiagram
    SONG {
        string song_id PK
        string song_name
        string artist
        json audio_features
        json labels
        blob vector
    }
    
    ARTIST {
        string artist_id PK
        string artist_name
        int num_songs
        json aggregated_features
        json aggregated_labels
        blob vector
    }
    
    EVENT {
        string event_id PK
        string event_name
        string event_type
        date date
        string location
        json lineup
        json diversity_metrics
        blob vector
    }
    
    USER {
        string user_id PK
        string username
        int num_likes
        json preferences
        blob vector
    }
    
    USER_LIKE {
        string user_id FK
        string song_id FK
        timestamp liked_at
        float rating
    }
    
    EVENT_LINEUP {
        string event_id FK
        string artist_id FK
        float weight
        int set_order
        string set_time
    }
    
    SONG ||--o{ USER_LIKE : "is_liked_by"
    USER ||--o{ USER_LIKE : "likes"
    ARTIST ||--o{ SONG : "performs"
    ARTIST ||--o{ EVENT_LINEUP : "performs_at"
    EVENT ||--o{ EVENT_LINEUP : "features"
```

## 🚀 Deployment Architektur (Future)

```mermaid
flowchart TD
    A[Mobile App] --> B[API Gateway]
    B --> C[User Service]
    B --> D[Event Service]
    B --> E[Recommendation Service]
    
    C --> F[(User DB)]
    D --> G[(Event DB)]
    E --> H[(Vector DB)]
    
    E --> I[Similarity Compute]
    H --> I
    
    I --> J[Artist Similarity]
    I --> K[Event Similarity]
    I --> L[User Matching]
    
    J --> M[Redis Cache]
    K --> M
    L --> M
    
    N[Batch Pipeline] --> O[Song Embedding]
    O --> P[Artist Embedding]
    P --> Q[Event Embedding]
    
    Q --> H
    
    R[Admin Dashboard] --> S[Event Manager]
    S --> D
    
    T[Analytics] --> U[User Behavior]
    U --> V[A/B Testing]
    V --> E
```

## 🔐 Vector Storage Options

```mermaid
flowchart LR
    A[Vector Storage] --> B[NumPy Files]
    A --> C[Vector DBs]
    A --> D[Traditional DB]
    
    B --> E[Simple]
    B --> F[Fast Load]
    B --> G[No Scaling]
    
    C --> H[Pinecone]
    C --> I[Weaviate]
    C --> J[Milvus]
    
    H --> K[Managed]
    I --> K
    J --> K
    
    K --> L[Fast Similarity Search]
    K --> M[Scalable]
    K --> N[Expensive]
    
    D --> O[PostgreSQL + pgvector]
    D --> P[MongoDB + Vector Search]
    
    O --> Q[Existing Infra]
    P --> Q
    Q --> R[Good Performance]
    Q --> S[Cost Effective]
```

## 📊 Vektor-Dimensionen Übersicht

```
Song Vector:
├─ Audio Features (26)
│  ├─ Tempo, Energy, Spectral, etc.
│  └─ Bass, Brightness, Complexity
├─ Analysis Features (3)
│  ├─ four_on_floor
│  ├─ quarter_note_periodicity
│  └─ brightness_normalized
└─ Label Scores (variable)
   ├─ Genre Scores (~26)
   ├─ Mood Scores (~14)
   ├─ Vocal Scores (~4)
   ├─ Context Scores (~5)
   └─ Character Scores (~7)
   
Total: ~85 dimensions

Artist Vector:
├─ Mean Label Scores (same as Song)
└─ Mean Audio Features (26)

Total: ~85 dimensions

Event Vector:
├─ Aggregated Artist Vectors
│  ├─ Mean (85 dims)
│  ├─ Weighted (85 dims)
│  └─ Statistical (85×4=340 dims)
└─ Optional: Event Metadata

User Vector:
└─ Incremental Mean of Liked Songs (85 dims)
```

## 🎨 Facet Weights Visualisierung

```mermaid
pie title Facet Importance (Robust Method)
    "Genre" : 35
    "Mood" : 25
    "Character" : 15
    "Numeric Features" : 15
    "Vocal" : 5
    "Context" : 5
```

## 🔄 Pipeline Execution Order

```mermaid
sequenceDiagram
    participant U as User
    participant S as song_embedding.py
    participant A as artist_embedding.py
    participant E as event_embedding.py
    participant G as get_similar_artist.py
    participant V as get_similar_event.py
    participant X as user_embedding.py
    
    U->>S: Run once (or periodic)
    S->>S: Download & analyze songs
    S-->>A: Outputs song_vectors.npy
    
    U->>A: Run after song embedding
    A->>A: Aggregate by artist
    A-->>G: Outputs artist_vectors.npy
    A-->>E: Outputs artist_vectors.npy
    
    U->>E: Run after artist embedding
    E->>E: Aggregate by event
    E-->>V: Outputs event_vectors.npy
    
    U->>G: Query similar artists
    G-->>U: Returns recommendations
    
    U->>V: Query similar events
    V-->>U: Returns recommendations
    
    U->>X: User likes a song
    X->>X: Update user vector
    X-->>U: Returns updated profile
```

---

**Hinweis**: Alle Mermaid-Diagramme können in GitHub, VS Code (mit Mermaid-Extension) oder online auf [mermaid.live](https://mermaid.live) visualisiert werden.
