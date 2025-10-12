# ML Concept: Event Recommendation Service MVP
## Rave Compass - Recommendation Engine

---

## ✅ FINAL DECISION

**Selected Approach:** **Hybrid Artist-Genre Matching (Approach 2)**

**Rationale:**
- Perfect synergy with Hybrid Clustering-Based Sampling strategy (see ARTIST_SAMPLING_STRATEGY.md)
- Leverages both direct artist feedback AND genre profiles from onboarding
- No training required - works immediately with scraped data
- Explainable recommendations for users
- Clear upgrade path to embeddings (Approach 3) once sufficient data collected (Month 2-3)

**Expected Performance:**
- User volume: 50-100 feedbacks per user × 20-30 users = 1,000-3,000 initial interactions
- Genre coverage: 90-120 genres per user (from clustering sampling)
- Recommendation quality: Precision@10: 0.20-0.30, NDCG@10: 0.45-0.65

**Decision Date:** 2025-10-12

---

## 1. PROBLEM ANALYSIS

### 1.1 Problem Formulation

This is a **hybrid recommendation problem** that combines:
- **Content-based filtering**: Using artist-genre associations to match user preferences
- **Event recommendation**: Ranking events based on lineup-user compatibility
- **Cold-start handling**: Dealing with new users with minimal feedback

**Mathematical Formulation:**
```
Given:
- U = set of users
- E = set of events
- A = set of artists
- G = set of genres
- F_u = {(a_i, s_i)} where s_i ∈ {+1, -1} is user u's feedback on artist a_i

Goal: For user u, compute score(u, e) for each event e ∈ E
Output: Ranked list of events E_ranked = [e_1, e_2, ..., e_n] where score(u, e_i) ≥ score(u, e_i+1)
```

### 1.2 Key Challenges

**Cold Start Problem:**
- New users: Limited/no artist feedback initially
- New events: No historical interaction data
- New artists: May not have genre mappings

**Data Sparsity:**
- Users typically interact with small subset of artists (~10-100 out of thousands)
- Genre distributions are highly skewed (techno/house dominate electronic festivals)
- Multi-genre artists create ambiguity

**Computational Constraints (MVP):**
- Real-time recommendation generation (<500ms response time)
- Limited computational resources
- No GPU requirements for inference

**Business Constraints:**
- Must work from day 1 with minimal data
- Explainable recommendations (why this event?)
- Scalable to 1000+ events, 5000+ artists, 10K+ users

### 1.3 Success Metrics

**Offline Metrics:**
- **Precision@K**: Of top K recommendations, how many does user like?
- **Recall@K**: Of all events user would like, how many are in top K?
- **NDCG@K**: Normalized Discounted Cumulative Gain (accounts for ranking quality)
- **Coverage**: % of events that get recommended to at least one user

**Online Metrics (A/B Testing):**
- **Click-Through Rate (CTR)**: % of recommended events clicked
- **Conversion Rate**: % of recommendations leading to ticket purchase/RSVP
- **User Engagement**: Time spent browsing recommendations
- **User Retention**: Do users return after viewing recommendations?

**Business Metrics:**
- **Festival Discovery**: Average number of new events discovered per user
- **Diversity**: Variety of genres/venues in recommendations
- **Serendipity**: Unexpected but relevant recommendations

---

## 2. ALGORITHM OPTIONS

### APPROACH 1: Weighted Genre Matching (Content-Based)

#### Core Mechanism

Build a genre preference profile for each user based on their liked/disliked artists, then match events by lineup genre overlap.

**Mathematical Formulation:**

```python
# Step 1: Build user genre profile
for each user u:
    genre_scores[u] = {}
    for each feedback (artist_i, score_i) in F_u:
        for each genre g in artist_i.genres:
            weight = 1.0 / len(artist_i.genres)  # Normalize for multi-genre artists
            genre_scores[u][g] += score_i * weight

    # Normalize by total feedback count
    genre_scores[u] = {g: score / |F_u| for g, score in genre_scores[u].items()}

# Step 2: Score events
for each event e:
    event_genre_distribution = {}
    for each artist a in e.lineup:
        for each genre g in a.genres:
            weight = 1.0 / len(a.genres)
            event_genre_distribution[g] += weight

    # Normalize by lineup size
    event_genre_distribution = {g: count / |e.lineup| for g, count in ...}

    # Compute cosine similarity
    score(u, e) = cosine_similarity(genre_scores[u], event_genre_distribution[e])
```

**Pseudocode:**
```python
def recommend_events_weighted_genre(user_id, top_k=20):
    # Load data
    user_feedbacks = get_user_artist_feedbacks(user_id)
    events = load_events_with_lineups()
    artist_genres = load_artists_genres()

    # Build user profile
    user_genre_vector = defaultdict(float)
    for artist_id, action in user_feedbacks:
        score = 1.0 if action == "LIKE" else -0.5  # Asymmetric weighting
        genres = artist_genres[artist_id]
        weight = 1.0 / len(genres)
        for genre in genres:
            user_genre_vector[genre] += score * weight

    # Score events
    event_scores = []
    for event in events:
        event_genre_vector = defaultdict(float)
        for artist_id in event.lineup:
            genres = artist_genres[artist_id]
            weight = 1.0 / len(genres)
            for genre in genres:
                event_genre_vector[genre] += weight

        # Normalize event vector
        total = sum(event_genre_vector.values())
        event_genre_vector = {g: v/total for g, v in event_genre_vector.items()}

        # Compute similarity
        score = cosine_similarity(user_genre_vector, event_genre_vector)
        event_scores.append((event.id, score))

    # Rank and return top K
    return sorted(event_scores, key=lambda x: x[1], reverse=True)[:top_k]
```

#### Advantages (Vorteile)

1. **Simple Implementation**: ~100 lines of Python, no ML training required
2. **Fast Inference**: O(E × L × G) where E=events, L=avg lineup size, G=avg genres per artist (~10ms for 1000 events)
3. **Explainable**: "We recommend this event because you like techno and 60% of the lineup is techno"
4. **No Cold Start for Events**: Works immediately for new events with lineup data
5. **Robust**: Works with minimal user feedback (5-10 likes sufficient)
6. **No Training Data**: Doesn't require historical click/conversion data
7. **Transparent Genre Weights**: Can visualize user's genre preferences

#### Disadvantages (Nachteile)

1. **Genre Granularity Issues**: "techno" is too broad (melodic techno ≠ hard techno)
2. **No Artist-Level Similarity**: Doesn't capture that user likes specific artists
3. **Ignores Artist Popularity**: Treats headliners and unknown artists equally
4. **Cold Start for Users**: Requires 5-10 feedbacks minimum
5. **No Learning**: Doesn't improve over time from user behavior
6. **Overlooks Subgenre Nuances**: Loses information from fine-grained genre tags
7. **Binary Genre Treatment**: Doesn't capture genre intensity/dominance

#### Computational Complexity

- **Preprocessing**: O(A × G_avg) to parse artist genres - ~1s for 5000 artists
- **User Profile Build**: O(F_u × G_avg) per user - ~1ms for 50 feedbacks
- **Event Scoring**: O(E × L × G_avg) - ~10-50ms for 1000 events
- **Total Latency**: <100ms end-to-end
- **Memory**: ~10MB for all data structures in-memory

#### Implementation Approach

```python
# File: recommendation_service/genre_matcher.py
import json
import numpy as np
from typing import Dict, List, Tuple
from collections import defaultdict

class GenreBasedRecommender:
    def __init__(self, artists_genres_path, event_artists_path):
        self.artist_genres = self._load_artist_genres(artists_genres_path)
        self.events = self._load_events(event_artists_path)

    def get_recommendations(self, user_feedbacks: List[Tuple[str, str]],
                          top_k: int = 20) -> List[Dict]:
        user_profile = self._build_user_profile(user_feedbacks)
        scores = []

        for event_id, event_data in self.events.items():
            event_profile = self._build_event_profile(event_data['artists'])
            score = self._cosine_similarity(user_profile, event_profile)
            scores.append({
                'event_id': event_id,
                'score': score,
                'title': event_data['event_title'],
                'matched_genres': self._explain_match(user_profile, event_profile)
            })

        return sorted(scores, key=lambda x: x['score'], reverse=True)[:top_k]
```

---

### APPROACH 2: Direct Artist Matching with Genre Fallback (Hybrid) ⭐ **MVP CHOICE**

#### Core Mechanism

Prioritize exact artist matches (user likes artist X, event has artist X), then use genre-based similarity for remaining events. This is a two-stage hybrid approach.

**Mathematical Formulation:**

```
# Stage 1: Direct artist overlap
artist_overlap_score(u, e) = |F_u^+ ∩ A_e| / |A_e|
where F_u^+ = artists user u liked, A_e = artists in event e

# Stage 2: Genre similarity (for events with no direct matches)
genre_similarity_score(u, e) = cosine_similarity(G_u, G_e)

# Combined score
score(u, e) = α × artist_overlap_score(u, e) + (1-α) × genre_similarity_score(u, e)
where α = 0.7 (configurable weight favoring direct matches)

# Boost headliners
if artist_i is headliner:
    artist_overlap_score *= 1.5
```

**Pseudocode:**

```python
def recommend_events_hybrid(user_id, top_k=20, alpha=0.7):
    user_feedbacks = get_user_feedbacks(user_id)
    liked_artists = {aid for aid, action in user_feedbacks if action == "LIKE"}
    disliked_artists = {aid for aid, action in user_feedbacks if action == "DISLIKE"}

    user_genre_profile = build_genre_profile(user_feedbacks)
    events = load_events()

    event_scores = []
    for event in events:
        # Stage 1: Artist overlap
        lineup_set = set(event.artist_ids)
        liked_overlap = len(liked_artists & lineup_set)
        disliked_overlap = len(disliked_artists & lineup_set)

        # Penalize events with disliked artists heavily
        if disliked_overlap > 0:
            artist_score = -0.5
        elif liked_overlap > 0:
            artist_score = liked_overlap / len(lineup_set)  # Normalized by lineup size
        else:
            artist_score = 0

        # Stage 2: Genre similarity
        event_genre_profile = build_event_genre_profile(event)
        genre_score = cosine_similarity(user_genre_profile, event_genre_profile)

        # Combined score
        final_score = alpha * artist_score + (1 - alpha) * genre_score

        event_scores.append({
            'event_id': event.id,
            'score': final_score,
            'artist_matches': liked_overlap,
            'genre_score': genre_score
        })

    return sorted(event_scores, key=lambda x: x['score'], reverse=True)[:top_k]
```

#### Advantages (Vorteile)

1. **Strong Personalization**: Direct artist matches create highly relevant recommendations
2. **Explainable**: "3 artists you like are performing" + genre breakdown
3. **Handles Sparse Feedback**: Genre fallback works when no artist matches
4. **Headliner Awareness**: Can boost events with popular artists
5. **Dislike Filtering**: Can penalize/exclude events with disliked artists
6. **Fast**: O(E × L) artist matching + O(E × G) genre matching ~20-30ms
7. **No Training Required**: Rule-based approach

#### Disadvantages (Nachteile)

1. **Hyperparameter Tuning**: α (artist vs genre weight) needs manual tuning
2. **Artist Bias**: Users who like many artists get saturated recommendations
3. **Limited Discovery**: Tends to recommend events with known artists
4. **Cold Start for Users**: Needs at least 10-15 feedbacks for quality recommendations
5. **Lineup Size Bias**: Large festivals with 50+ artists score higher
6. **No Collaborative Signal**: Ignores "users like you also liked..."
7. **Static Weights**: Doesn't adapt to user behavior over time

#### Computational Complexity

- **Artist Matching**: O(E × L) with set operations - ~5ms for 1000 events
- **Genre Scoring**: O(E × G_avg) - ~10ms
- **Total Latency**: <50ms end-to-end
- **Memory**: ~5MB for lookup structures

#### Implementation Approach

```python
# File: recommendation_service/hybrid_matcher.py
class HybridArtistGenreRecommender:
    def __init__(self, alpha=0.7, dislike_penalty=-0.5):
        self.alpha = alpha
        self.dislike_penalty = dislike_penalty
        self.genre_recommender = GenreBasedRecommender(...)

    def recommend(self, user_feedbacks, top_k=20):
        liked_artists = {aid for aid, act in user_feedbacks if act == 'LIKE'}
        disliked_artists = {aid for aid, act in user_feedbacks if act == 'DISLIKE'}

        scores = []
        for event in self.events:
            lineup_set = set(event['artist_ids'])

            # Artist overlap scoring
            liked_count = len(liked_artists & lineup_set)
            disliked_count = len(disliked_artists & lineup_set)

            if disliked_count > 0:
                artist_score = self.dislike_penalty
            else:
                artist_score = liked_count / max(len(lineup_set), 1)

            # Genre scoring
            genre_score = self._compute_genre_similarity(user_feedbacks, event)

            # Combine
            final_score = self.alpha * artist_score + (1 - self.alpha) * genre_score

            scores.append({
                'event_id': event['id'],
                'score': final_score,
                'explanation': self._generate_explanation(
                    liked_count, disliked_count, genre_score
                )
            })

        return sorted(scores, key=lambda x: x['score'], reverse=True)[:top_k]
```

---

### APPROACH 3: User-Artist Embedding with Event Aggregation (Deep Learning Lite)

#### Core Mechanism

Represent users and artists as dense embedding vectors (learned from feedback data), then represent events as the weighted average of their lineup's artist embeddings. Recommendation score is cosine similarity between user and event embeddings.

**Mathematical Formulation:**

```
# Learn embeddings
Minimize: L = Σ (y_ui - <u_emb, a_emb>)²
where y_ui = +1 if user u liked artist a, -1 if disliked

# Constraints
||u_emb||² = 1  (L2 normalized)
||a_emb||² = 1

# Event representation
e_emb = Σ (w_i × a_i_emb) / Σ w_i
where w_i = 1.0 for all artists (or use headliner weights)

# Recommendation score
score(u, e) = <u_emb, e_emb> = u_emb · e_emb
```

**Pseudocode:**

```python
def train_embeddings(user_feedbacks_all, embedding_dim=64, epochs=50):
    """Train user and artist embeddings using matrix factorization"""
    # Build interaction matrix
    user_ids = list(set([u for u, a, s in user_feedbacks_all]))
    artist_ids = list(set([a for u, a, s in user_feedbacks_all]))

    # Initialize embeddings
    user_embeddings = np.random.randn(len(user_ids), embedding_dim) * 0.01
    artist_embeddings = np.random.randn(len(artist_ids), embedding_dim) * 0.01

    # Gradient descent
    for epoch in range(epochs):
        for user_id, artist_id, score in user_feedbacks_all:
            u_idx = user_id_to_idx[user_id]
            a_idx = artist_id_to_idx[artist_id]

            # Predict
            pred = np.dot(user_embeddings[u_idx], artist_embeddings[a_idx])
            error = score - pred

            # Update
            lr = 0.01
            user_embeddings[u_idx] += lr * error * artist_embeddings[a_idx]
            artist_embeddings[a_idx] += lr * error * user_embeddings[u_idx]

            # L2 normalize
            user_embeddings[u_idx] /= np.linalg.norm(user_embeddings[u_idx])
            artist_embeddings[a_idx] /= np.linalg.norm(artist_embeddings[a_idx])

    return user_embeddings, artist_embeddings

def recommend_with_embeddings(user_id, user_embeddings, artist_embeddings,
                              events, top_k=20):
    u_emb = user_embeddings[user_id]

    event_scores = []
    for event in events:
        # Aggregate artist embeddings
        event_emb = np.mean([artist_embeddings[aid] for aid in event.lineup], axis=0)
        event_emb /= np.linalg.norm(event_emb)

        # Cosine similarity
        score = np.dot(u_emb, event_emb)
        event_scores.append((event.id, score))

    return sorted(event_scores, key=lambda x: x[1], reverse=True)[:top_k]
```

#### Advantages (Vorteile)

1. **Captures Latent Patterns**: Learns implicit artist similarities beyond genres
2. **Dense Representation**: Can represent user preferences compactly (64-128 dimensions)
3. **Handles Sparse Feedback**: Works with 5-10 feedbacks per user after training
4. **Scalable Inference**: Fast dot product operations (~5ms for 1000 events)
5. **Personalized**: Each user has unique embedding vector
6. **Artist Similarity**: Can compute "similar artists" as byproduct
7. **Continuous Learning**: Can update embeddings as new feedback arrives

#### Disadvantages (Nachteile)

1. **Requires Training Data**: Needs 1000+ user-artist feedback pairs across multiple users
2. **Cold Start for New Users**: Cannot generate embeddings for users with 0 feedback
3. **Cold Start for New Artists**: New artists have no embeddings
4. **Training Time**: 5-10 minutes to train on 10K interactions (CPU)
5. **Overfitting Risk**: With sparse data, may overfit to noise
6. **Not Explainable**: Hard to explain why an event was recommended
7. **Hyperparameters**: Embedding dimension, learning rate, epochs need tuning
8. **MVP Complexity**: Requires ML pipeline (training, model versioning, retraining)

#### Computational Complexity

- **Training**: O(I × D × E) where I=interactions, D=embedding_dim, E=epochs - ~2-5 minutes for 10K interactions
- **Inference**: O(E × L × D) for event embedding + O(E × D) for scoring - ~10ms
- **Memory**: ~5MB for 5000 artists × 64 dimensions
- **Retraining**: Daily/weekly batch job

#### Implementation Approach

```python
# File: recommendation_service/embedding_recommender.py
import numpy as np
from sklearn.decomposition import NMF
import pickle

class EmbeddingRecommender:
    def __init__(self, embedding_dim=64):
        self.embedding_dim = embedding_dim
        self.user_embeddings = None
        self.artist_embeddings = None
        self.user_id_map = {}
        self.artist_id_map = {}

    def train(self, all_feedbacks):
        """Train using Non-negative Matrix Factorization (faster than SGD)"""
        # Build sparse interaction matrix
        from scipy.sparse import csr_matrix

        users = sorted(set(u for u, a, s in all_feedbacks))
        artists = sorted(set(a for u, a, s in all_feedbacks))

        self.user_id_map = {u: i for i, u in enumerate(users)}
        self.artist_id_map = {a: i for i, a in enumerate(artists)}

        # Create matrix
        rows, cols, data = [], [], []
        for user_id, artist_id, score in all_feedbacks:
            rows.append(self.user_id_map[user_id])
            cols.append(self.artist_id_map[artist_id])
            data.append(max(score, 0))  # NMF requires non-negative

        matrix = csr_matrix((data, (rows, cols)),
                           shape=(len(users), len(artists)))

        # Factorize
        model = NMF(n_components=self.embedding_dim, init='random',
                   random_state=42, max_iter=200)
        self.user_embeddings = model.fit_transform(matrix)
        self.artist_embeddings = model.components_.T

        # L2 normalize
        self.user_embeddings /= np.linalg.norm(self.user_embeddings, axis=1, keepdims=True)
        self.artist_embeddings /= np.linalg.norm(self.artist_embeddings, axis=1, keepdims=True)

    def recommend(self, user_id, events, top_k=20):
        if user_id not in self.user_id_map:
            # Cold start fallback
            return self._cold_start_recommend(events, top_k)

        u_idx = self.user_id_map[user_id]
        u_emb = self.user_embeddings[u_idx]

        scores = []
        for event in events:
            event_emb = self._get_event_embedding(event['artist_ids'])
            score = np.dot(u_emb, event_emb)
            scores.append({'event_id': event['id'], 'score': float(score)})

        return sorted(scores, key=lambda x: x['score'], reverse=True)[:top_k]

    def save_model(self, path):
        with open(path, 'wb') as f:
            pickle.dump({
                'user_embeddings': self.user_embeddings,
                'artist_embeddings': self.artist_embeddings,
                'user_id_map': self.user_id_map,
                'artist_id_map': self.artist_id_map
            }, f)
```

---

### APPROACH 4: Graph-Based Propagation (Advanced)

#### Core Mechanism

Build a tripartite graph (Users ↔ Artists ↔ Events) with weighted edges. Use graph propagation algorithms (PageRank, random walk) to flow preference signals from users through artists to events.

**Mathematical Formulation:**

```
# Graph structure
G = (V, E) where V = U ∪ A ∪ E
Edges:
- (u, a) with weight w_ua = +1 if LIKE, -0.5 if DISLIKE
- (a, e) with weight w_ae = 1 if artist a performs at event e

# Random walk scoring
score(u, e) = Σ P(u → a → e)
where P(u → a → e) = P(u → a) × P(a → e)

P(u → a) = w_ua / Σ_a' w_ua'  (normalized outgoing edge weights)
P(a → e) = w_ae / Σ_e' w_ae'

# Iterative propagation (PageRank style)
Initialize: s_e = 0 for all events
For t = 1 to T:
    s_e^(t) = Σ_a Σ_u (s_u × w_ua × w_ae)
```

**Pseudocode:**

```python
def recommend_graph_propagation(user_id, events, num_iterations=3):
    """Graph-based propagation scoring"""
    # Build user-artist edges
    feedbacks = get_user_feedbacks(user_id)
    user_artist_weights = {artist_id: (1.0 if action == 'LIKE' else -0.5)
                          for artist_id, action in feedbacks}

    # Normalize user-artist weights
    total_weight = sum(abs(w) for w in user_artist_weights.values())
    user_artist_weights = {aid: w/total_weight for aid, w in user_artist_weights.items()}

    # Build artist-event edges
    artist_events = defaultdict(list)
    for event in events:
        for artist_id in event.lineup:
            artist_events[artist_id].append(event.id)

    # Propagate scores
    event_scores = defaultdict(float)
    for artist_id, ua_weight in user_artist_weights.items():
        if artist_id in artist_events:
            num_events = len(artist_events[artist_id])
            ae_weight = 1.0 / num_events  # Normalized by artist's event count

            for event_id in artist_events[artist_id]:
                event_scores[event_id] += ua_weight * ae_weight

    # Add genre-based propagation (second-order)
    genre_scores = build_genre_profile(feedbacks)
    for event in events:
        event_genres = get_event_genres(event)
        genre_contribution = sum(genre_scores.get(g, 0) for g in event_genres)
        event_scores[event.id] += 0.3 * genre_contribution  # Dampening factor

    return sorted(event_scores.items(), key=lambda x: x[1], reverse=True)[:20]
```

#### Advantages (Vorteile)

1. **Multi-Hop Relationships**: Captures indirect connections (user → artist A → genre G → artist B → event)
2. **Propagates Signals**: Spreads user preferences through graph structure
3. **Handles Sparsity**: Can recommend based on weak signals
4. **Flexible Weighting**: Can incorporate edge weights (headliner importance, recency)
5. **Collaborative Potential**: Can extend to user-user similarity edges
6. **Explainable Paths**: Can trace recommendation path through graph
7. **Cold Start Mitigation**: Genre edges provide fallback paths

#### Disadvantages (Nachteile)

1. **Complex Implementation**: Requires graph library (NetworkX, igraph)
2. **Hyperparameter Tuning**: Dampening factors, iteration count, edge weights
3. **Computational Cost**: O(V + E) × iterations - ~50-100ms for 1000 events
4. **Memory Overhead**: Graph structure requires ~20-50MB
5. **Not Intuitive**: Harder to tune compared to simple weighted approaches
6. **Overkill for MVP**: Too sophisticated for initial launch
7. **Debugging Difficulty**: Hard to debug why specific recommendations appear

#### Computational Complexity

- **Graph Construction**: O(U + A + E + F) where F=feedback count - ~10ms
- **Propagation**: O((A × L) × T) where T=iterations - ~30-50ms per user
- **Memory**: ~20MB for graph structure
- **Total Latency**: ~100-150ms

#### Implementation Approach

```python
# File: recommendation_service/graph_recommender.py
import networkx as nx

class GraphBasedRecommender:
    def __init__(self, events, artist_genres):
        self.events = events
        self.artist_genres = artist_genres
        self.graph = self._build_base_graph()

    def _build_base_graph(self):
        """Build artist-event-genre graph"""
        G = nx.Graph()

        # Add artist-event edges
        for event in self.events:
            G.add_node(f"event_{event['id']}", type='event')
            for artist in event['lineup']:
                G.add_node(f"artist_{artist}", type='artist')
                G.add_edge(f"artist_{artist}", f"event_{event['id']}", weight=1.0)

        # Add artist-genre edges
        for artist, genres in self.artist_genres.items():
            for genre in genres:
                G.add_node(f"genre_{genre}", type='genre')
                G.add_edge(f"artist_{artist}", f"genre_{genre}",
                          weight=1.0/len(genres))

        return G

    def recommend(self, user_feedbacks, top_k=20, alpha=0.85):
        """Use personalized PageRank"""
        # Create personalization vector (user preferences)
        personalization = {}
        for node in self.graph.nodes():
            personalization[node] = 0.0

        # Set user preference nodes
        for artist_id, action in user_feedbacks:
            node = f"artist_{artist_id}"
            if node in self.graph:
                personalization[node] = 1.0 if action == 'LIKE' else 0.1

        # Normalize
        total = sum(personalization.values())
        if total > 0:
            personalization = {k: v/total for k, v in personalization.items()}
        else:
            return []  # No valid feedback

        # Run PageRank
        scores = nx.pagerank(self.graph, alpha=alpha,
                            personalization=personalization)

        # Extract event scores
        event_scores = [(node.replace('event_', ''), score)
                       for node, score in scores.items()
                       if node.startswith('event_')]

        return sorted(event_scores, key=lambda x: x[1], reverse=True)[:top_k]
```

---

## 3. DATA PIPELINE ARCHITECTURE

### 3.1 Data Processing Flow

```
┌─────────────────────────────────────────────────────────────┐
│                     DATA SOURCES                             │
├──────────────────┬──────────────────┬───────────────────────┤
│ artists_genres   │ event_artists    │ User Feedback (DB)    │
│ .json            │ .json            │ UserArtistFeedback    │
└────────┬─────────┴────────┬─────────┴───────────┬───────────┘
         │                  │                     │
         v                  v                     v
┌────────────────────────────────────────────────────────────┐
│              PREPROCESSING LAYER                           │
│  - Normalize artist names (case, special chars)            │
│  - Map artist IDs to names (DB ↔ JSON alignment)           │
│  - Filter out events with no lineup data                   │
│  - Handle multi-genre artists (weighted distribution)      │
└────────┬───────────────────────────────────────────────────┘
         │
         v
┌────────────────────────────────────────────────────────────┐
│              FEATURE ENGINEERING                           │
│  - User genre profile vectors                              │
│  - Event genre profile vectors                             │
│  - Artist-event lookup structures                          │
│  - Genre co-occurrence matrices (optional)                 │
└────────┬───────────────────────────────────────────────────┘
         │
         v
┌────────────────────────────────────────────────────────────┐
│              CACHING LAYER (Redis)                         │
│  - Preprocessed event-genre vectors (1000 events ~ 500KB)  │
│  - Artist-genre mappings (5000 artists ~ 2MB)              │
│  - User profile vectors (10K users × 64 dim ~ 5MB)         │
│  - TTL: 24 hours (refresh daily)                           │
└────────┬───────────────────────────────────────────────────┘
         │
         v
┌────────────────────────────────────────────────────────────┐
│              RECOMMENDATION ENGINE API                     │
│  POST /api/recommend                                       │
│  Input: { user_id, top_k, filters }                        │
│  Output: [{ event_id, score, explanation }]                │
└────────────────────────────────────────────────────────────┘
```

### 3.2 Data Integration Options

#### Option A: PostgreSQL Direct Access (Recommended for MVP)

**Advantages:**
- Single source of truth
- Always up-to-date data
- No sync issues
- Transactional consistency

**Disadvantages:**
- Adds latency (~10-20ms per query)
- Database load (mitigated by connection pooling)
- Requires database credentials in ML service

**Implementation:**
```python
# recommendation_service/data_loader.py
import psycopg2
from psycopg2.extras import RealDictCursor

class DatabaseDataLoader:
    def __init__(self, db_url):
        self.conn = psycopg2.connect(db_url)

    def get_user_feedbacks(self, user_id):
        with self.conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("""
                SELECT artistId as artist_id, action
                FROM "UserArtistFeedback"
                WHERE userId = %s
            """, (user_id,))
            return cur.fetchall()

    def get_events_with_lineups(self, festival_id=None):
        with self.conn.cursor(cursor_factory=RealDictCursor) as cur:
            query = """
                SELECT
                    e.id, e.name, e.startAt, e.venue,
                    array_agg(l.artistId) as artist_ids
                FROM "Event" e
                LEFT JOIN "Lineup" l ON e.id = l.eventId
                WHERE e.startAt > NOW()
                GROUP BY e.id
            """
            if festival_id:
                query += " HAVING e.festivalId = %s"
                cur.execute(query, (festival_id,))
            else:
                cur.execute(query)
            return cur.fetchall()
```

#### Option B: Hybrid (DB + JSON Cache)

**Advantages:**
- Fast reads (JSON files pre-loaded)
- Reduced database queries
- Good for development/testing

**Disadvantages:**
- Data can become stale
- Requires sync mechanism
- More complex deployment

**Implementation:**
```python
class HybridDataLoader:
    def __init__(self, db_url, json_cache_dir):
        self.db = DatabaseDataLoader(db_url)
        self.artist_genres = self._load_json(f"{json_cache_dir}/artists_genres.json")
        self.event_artists = self._load_json(f"{json_cache_dir}/event_artists.json")
        self.cache_updated = datetime.now()

    def get_artist_genres(self, artist_id):
        # Fast lookup from JSON cache
        return self.artist_genres.get(artist_id, [])

    def get_user_feedbacks(self, user_id):
        # Always fetch from DB (real-time data)
        return self.db.get_user_feedbacks(user_id)
```

### 3.3 Feature Engineering Recommendations

**1. Genre Normalization:**
```python
# Standardize genre names
GENRE_ALIASES = {
    'drum and bass': 'dnb',
    'drum & bass': 'dnb',
    'd&b': 'dnb',
    'melodic house & techno': ['melodic house', 'melodic techno'],
}

def normalize_genre(genre):
    genre = genre.lower().strip()
    return GENRE_ALIASES.get(genre, genre)
```

**2. Multi-Genre Weighting:**
```python
# For artists with multiple genres, use weighted distribution
def compute_genre_weights(genres):
    n = len(genres)
    if n == 1:
        return {genres[0]: 1.0}
    elif n == 2:
        return {genres[0]: 0.6, genres[1]: 0.4}
    else:
        # Primary: 50%, rest: 50% distributed
        weights = {genres[0]: 0.5}
        for i, g in enumerate(genres[1:]):
            weights[g] = 0.5 / (n - 1)
        return weights
```

**3. TF-IDF for Genre Importance:**
```python
# Rare genres should have higher weight
from sklearn.feature_extraction.text import TfidfVectorizer

def compute_genre_tfidf(all_events):
    """Compute TF-IDF weights for genres across all events"""
    genre_docs = [' '.join(get_event_genres(e)) for e in all_events]
    vectorizer = TfidfVectorizer()
    tfidf_matrix = vectorizer.fit_transform(genre_docs)
    return vectorizer, tfidf_matrix
```

### 3.4 Caching Strategy

**Redis Caching Layers:**

```python
# recommendation_service/cache.py
import redis
import json
import hashlib

class RecommendationCache:
    def __init__(self, redis_url):
        self.redis = redis.from_url(redis_url)

    def get_user_profile(self, user_id):
        """Cache user genre profile vectors"""
        key = f"user_profile:{user_id}"
        cached = self.redis.get(key)
        if cached:
            return json.loads(cached)
        return None

    def set_user_profile(self, user_id, profile, ttl=3600):
        """Cache for 1 hour (profile changes when user gives feedback)"""
        key = f"user_profile:{user_id}"
        self.redis.setex(key, ttl, json.dumps(profile))

    def get_event_profile(self, event_id):
        """Cache event genre vectors (static, refresh daily)"""
        key = f"event_profile:{event_id}"
        cached = self.redis.get(key)
        if cached:
            return json.loads(cached)
        return None

    def set_event_profile(self, event_id, profile, ttl=86400):
        """Cache for 24 hours"""
        key = f"event_profile:{event_id}"
        self.redis.setex(key, ttl, json.dumps(profile))

    def get_recommendations(self, user_id, filters_hash):
        """Cache final recommendations"""
        key = f"recs:{user_id}:{filters_hash}"
        cached = self.redis.get(key)
        if cached:
            return json.loads(cached)
        return None

    def set_recommendations(self, user_id, filters_hash, recs, ttl=1800):
        """Cache for 30 minutes"""
        key = f"recs:{user_id}:{filters_hash}"
        self.redis.setex(key, ttl, json.dumps(recs))
```

---

## 4. MVP RECOMMENDATION

### 4.1 Recommended Algorithm: Hybrid Artist-Genre Matching (Approach 2)

**Rationale for MVP:**

1. **Implementation Speed**: Can be built in 1-2 days
2. **No Training Required**: Works immediately with scraped data
3. **Explainable**: Users understand why events were recommended
4. **Good Performance**: 80% accuracy achievable with simple approach
5. **Scalable Enough**: Handles 1000 events, 10K users on single server
6. **Iteratable**: Easy to tune weights and add features

**MVP Feature Set:**

- Direct artist matching (α = 0.7)
- Genre-based similarity fallback
- Dislike filtering (exclude events with disliked artists)
- Top-K ranking (K=20)
- Explanation strings ("3 artists you like + 70% techno match")

**Post-MVP Enhancements (Priority Order):**

1. **Week 2-3**: Add TF-IDF weighting for rare genres (improves diversity)
2. **Week 4**: Implement Redis caching (improves latency from 50ms → 10ms)
3. **Month 2**: Add collaborative filtering component (users like you also liked...)
4. **Month 3**: Train embedding model (Approach 3) and A/B test vs baseline
5. **Month 4**: Implement graph propagation (Approach 4) for advanced personalization

### 4.2 Evolution Path

```
MVP (Week 1):
├── Hybrid Artist-Genre Matcher
├── PostgreSQL direct access
└── Basic API endpoint

v1.1 (Week 2-3):
├── Add TF-IDF genre weighting
├── Implement Redis caching
└── Add explanation strings

v1.2 (Month 2):
├── Train user-artist embeddings
├── A/B test: Hybrid vs Embeddings
└── Add "Similar Events" feature

v2.0 (Month 3):
├── Production embedding model
├── Daily retraining pipeline
├── Collaborative filtering signals
└── Graph-based fallback for cold start

v2.1 (Month 4):
├── Multi-objective optimization (relevance + diversity + serendipity)
├── Contextual bandits (learn from clicks)
└── Real-time personalization
```

---

## 5. API SERVICE DESIGN

### 5.1 Endpoint Structure

```python
# main.py (FastAPI)
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import uvicorn

app = FastAPI(title="ADE Event Recommendation API")

class RecommendRequest(BaseModel):
    user_id: str
    top_k: int = 20
    festival_id: Optional[str] = None
    min_score: float = 0.0
    exclude_event_ids: List[str] = []

class RecommendResponse(BaseModel):
    event_id: str
    score: float
    matched_artists: List[str]
    top_genres: List[str]
    explanation: str

@app.post("/api/v1/recommend", response_model=List[RecommendResponse])
async def recommend_events(request: RecommendRequest):
    """
    Get personalized event recommendations for a user.

    - **user_id**: User ID from database
    - **top_k**: Number of recommendations to return (default 20)
    - **festival_id**: Optional filter for specific festival
    - **min_score**: Minimum recommendation score threshold
    - **exclude_event_ids**: Events to exclude (e.g., already RSVPed)
    """
    try:
        # Load user feedbacks
        feedbacks = data_loader.get_user_feedbacks(request.user_id)

        if len(feedbacks) < 3:
            # Cold start: return popular events with diverse genres
            return await cold_start_recommendations(request)

        # Load events
        events = data_loader.get_events_with_lineups(request.festival_id)

        # Filter excluded events
        events = [e for e in events if e['id'] not in request.exclude_event_ids]

        # Generate recommendations
        recommender = HybridArtistGenreRecommender()
        recommendations = recommender.recommend(
            user_feedbacks=feedbacks,
            events=events,
            top_k=request.top_k
        )

        # Filter by min score
        recommendations = [r for r in recommendations if r['score'] >= request.min_score]

        # Format response
        return [
            RecommendResponse(
                event_id=rec['event_id'],
                score=rec['score'],
                matched_artists=rec.get('matched_artists', []),
                top_genres=rec.get('top_genres', []),
                explanation=rec['explanation']
            )
            for rec in recommendations
        ]

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/v1/health")
async def health_check():
    return {"status": "healthy", "version": "1.0.0"}

@app.get("/api/v1/stats")
async def get_stats():
    """Get recommendation engine statistics"""
    return {
        "total_users": data_loader.count_users(),
        "total_events": data_loader.count_events(),
        "total_artists": data_loader.count_artists(),
        "avg_feedbacks_per_user": data_loader.avg_feedbacks()
    }

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

### 5.2 Input/Output Format

**Request Example:**
```json
POST /api/v1/recommend
{
  "user_id": "clx123abc",
  "top_k": 20,
  "festival_id": "ade2025",
  "min_score": 0.3,
  "exclude_event_ids": ["evt_001", "evt_002"]
}
```

**Response Example:**
```json
[
  {
    "event_id": "2707354",
    "score": 0.87,
    "matched_artists": ["Vril", "Wata Igarashi"],
    "top_genres": ["dub techno", "minimal techno", "idm"],
    "explanation": "2 artists you like + 85% genre match (dub techno, minimal techno)"
  },
  {
    "event_id": "2669726",
    "score": 0.72,
    "matched_artists": [],
    "top_genres": ["techno", "melodic techno"],
    "explanation": "Strong genre match: 90% techno"
  }
]
```

### 5.3 Performance Considerations

**Optimization Techniques:**

1. **Connection Pooling** (PostgreSQL):
```python
from psycopg2 import pool
db_pool = pool.SimpleConnectionPool(5, 20, dsn=DATABASE_URL)
```

2. **Async I/O** (FastAPI):
```python
@app.post("/api/v1/recommend")
async def recommend_events(request: RecommendRequest):
    # Use async database drivers (asyncpg)
    async with db_pool.acquire() as conn:
        feedbacks = await conn.fetch(...)
```

3. **Batch Processing** (Multiple Users):
```python
@app.post("/api/v1/recommend/batch")
async def recommend_batch(user_ids: List[str]):
    # Process multiple users in parallel
    tasks = [recommend_single_user(uid) for uid in user_ids]
    return await asyncio.gather(*tasks)
```

4. **Response Streaming** (Large Results):
```python
from fastapi.responses import StreamingResponse

@app.post("/api/v1/recommend/stream")
async def recommend_stream(request: RecommendRequest):
    async def generate():
        for rec in compute_recommendations_generator(request):
            yield json.dumps(rec) + "\n"

    return StreamingResponse(generate(), media_type="application/x-ndjson")
```

### 5.4 Technology Stack

**Recommended Stack for MVP:**

```yaml
Language: Python 3.10+
Framework: FastAPI 0.104+
Database Client: psycopg2 (PostgreSQL)
Cache: Redis (redis-py)
Numerical: NumPy, SciPy
HTTP Client: httpx (for API calls to backend)
Deployment: Docker + Gunicorn/Uvicorn
Monitoring: Prometheus + Grafana (optional)

Dependencies (requirements.txt):
fastapi==0.104.1
uvicorn[standard]==0.24.0
pydantic==2.5.0
psycopg2-binary==2.9.9
redis==5.0.1
numpy==1.26.2
scipy==1.11.4
httpx==0.25.2
python-dotenv==1.0.0
```

**Dockerfile:**
```dockerfile
FROM python:3.10-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "4"]
```

**Docker Compose Integration:**
```yaml
# ade-swipe-app-backend/docker-compose.yml (add to existing file)
services:
  recommendation-service:
    build: ../ade-swipe-ml/recommendation-service
    ports:
      - "8001:8000"
    environment:
      - DATABASE_URL=${DATABASE_URL}
      - REDIS_URL=redis://redis:6379
    depends_on:
      - postgres
      - redis
    networks:
      - ade-network
```

---

## 6. EVALUATION STRATEGY

### 6.1 Offline Evaluation (Pre-Launch)

**Metrics:**

1. **Precision@K** (K=5, 10, 20):
```python
def precision_at_k(recommended_events, user_liked_events, k):
    """
    Of top K recommendations, how many did user like?
    """
    top_k_recs = recommended_events[:k]
    relevant_recs = set(top_k_recs) & set(user_liked_events)
    return len(relevant_recs) / k
```

2. **Recall@K**:
```python
def recall_at_k(recommended_events, user_liked_events, k):
    """
    Of all events user liked, how many are in top K?
    """
    top_k_recs = recommended_events[:k]
    relevant_recs = set(top_k_recs) & set(user_liked_events)
    return len(relevant_recs) / len(user_liked_events)
```

3. **NDCG@K** (Normalized Discounted Cumulative Gain):
```python
def ndcg_at_k(recommended_events, relevance_scores, k):
    """
    Measures ranking quality with position-based discounting.
    """
    def dcg(scores):
        return sum(score / np.log2(i + 2) for i, score in enumerate(scores))

    predicted_scores = [relevance_scores.get(e, 0) for e in recommended_events[:k]]
    ideal_scores = sorted(relevance_scores.values(), reverse=True)[:k]

    dcg_pred = dcg(predicted_scores)
    dcg_ideal = dcg(ideal_scores)

    return dcg_pred / dcg_ideal if dcg_ideal > 0 else 0
```

4. **Coverage**:
```python
def catalog_coverage(all_recommendations, all_events):
    """
    % of events that got recommended to at least one user
    """
    recommended_events = set()
    for user_recs in all_recommendations:
        recommended_events.update(user_recs)
    return len(recommended_events) / len(all_events)
```

**Evaluation Protocol:**

```python
# evaluation/offline_eval.py
def evaluate_recommender(recommender, test_data):
    """
    Test data format: List[(user_id, held_out_events)]
    Held out events: Events user attended/liked (ground truth)
    """
    precisions = []
    recalls = []
    ndcgs = []

    for user_id, ground_truth_events in test_data:
        # Get recommendations
        recommendations = recommender.recommend(user_id, top_k=20)
        rec_event_ids = [r['event_id'] for r in recommendations]

        # Compute metrics
        precisions.append(precision_at_k(rec_event_ids, ground_truth_events, k=10))
        recalls.append(recall_at_k(rec_event_ids, ground_truth_events, k=10))
        ndcgs.append(ndcg_at_k(rec_event_ids, ground_truth_events, k=10))

    return {
        'precision@10': np.mean(precisions),
        'recall@10': np.mean(recalls),
        'ndcg@10': np.mean(ndcgs),
        'coverage': catalog_coverage(...)
    }

# Expected MVP Performance:
# Precision@10: 0.15-0.25 (15-25% of top 10 are relevant)
# Recall@10: 0.30-0.50 (capture 30-50% of relevant events in top 10)
# NDCG@10: 0.40-0.60
# Coverage: >70% (most events get recommended to someone)
```

### 6.2 Online Evaluation (Post-Launch A/B Testing)

**A/B Test Setup:**

```python
# a_b_testing/experiment.py
class ABTestExperiment:
    def __init__(self):
        self.variant_assignment = {}  # user_id -> variant

    def assign_variant(self, user_id):
        """Consistent hash-based assignment"""
        if user_id not in self.variant_assignment:
            hash_val = int(hashlib.md5(user_id.encode()).hexdigest(), 16)
            self.variant_assignment[user_id] = 'A' if hash_val % 2 == 0 else 'B'
        return self.variant_assignment[user_id]

    def get_recommendations(self, user_id, variant):
        if variant == 'A':
            # Control: Hybrid Artist-Genre Matcher
            return hybrid_recommender.recommend(user_id)
        else:
            # Treatment: Embedding-Based Recommender
            return embedding_recommender.recommend(user_id)

    def log_interaction(self, user_id, event_id, action, variant):
        """Log clicks, RSVPs, ticket purchases"""
        db.insert({
            'user_id': user_id,
            'event_id': event_id,
            'action': action,  # 'view', 'click', 'rsvp', 'purchase'
            'variant': variant,
            'timestamp': datetime.now()
        })
```

**Metrics to Track:**

1. **Click-Through Rate (CTR)**:
```python
CTR = clicks_on_recommendations / recommendations_shown
```

2. **Conversion Rate**:
```python
Conversion = (RSVPs + Purchases) / recommendations_shown
```

3. **Session Engagement**:
```python
Engagement = avg_time_spent_on_recommended_events / session_duration
```

4. **Diversity**:
```python
Diversity = unique_genres_in_top_10 / total_genres
```

**Statistical Significance:**

```python
from scipy.stats import ttest_ind

def compute_significance(variant_a_metrics, variant_b_metrics):
    """
    Test if difference between A and B is statistically significant
    """
    t_stat, p_value = ttest_ind(variant_a_metrics, variant_b_metrics)

    if p_value < 0.05:
        improvement = (np.mean(variant_b_metrics) - np.mean(variant_a_metrics)) / np.mean(variant_a_metrics)
        return f"Significant improvement: {improvement:.2%} (p={p_value:.4f})"
    else:
        return f"No significant difference (p={p_value:.4f})"
```

**Minimum Detectable Effect:**
- Need ~1000 users per variant to detect 10% CTR improvement
- Run for 2-4 weeks for statistical power

### 6.3 Continuous Monitoring

**Dashboard Metrics (Prometheus + Grafana):**

```python
from prometheus_client import Counter, Histogram, Gauge

# Define metrics
recommendation_requests = Counter('recommendation_requests_total', 'Total recommendation requests')
recommendation_latency = Histogram('recommendation_latency_seconds', 'Recommendation latency')
recommendation_score_distribution = Histogram('recommendation_scores', 'Distribution of recommendation scores')
cold_start_rate = Gauge('cold_start_rate', 'Percentage of users with <5 feedbacks')

@app.post("/api/v1/recommend")
async def recommend_events(request: RecommendRequest):
    recommendation_requests.inc()

    with recommendation_latency.time():
        recommendations = compute_recommendations(request)

    for rec in recommendations:
        recommendation_score_distribution.observe(rec['score'])

    return recommendations
```

**Alerts:**

1. **Latency Alert**: If p99 latency > 500ms for 5 minutes
2. **Error Rate Alert**: If error rate > 5% for 1 minute
3. **Coverage Alert**: If coverage drops below 50%
4. **Cold Start Alert**: If >40% of requests are cold start

---

## 7. IMPLEMENTATION ROADMAP

### Week 1: MVP Core Implementation

**Day 1-2: Data Pipeline**
- [ ] Implement `DatabaseDataLoader` for PostgreSQL access
- [ ] Parse `artists_genres.json` and `event_artists.json`
- [ ] Create artist name normalization logic
- [ ] Build lookup structures (artist_id → genres, event_id → artists)

**Day 3-4: Recommendation Algorithm**
- [ ] Implement `HybridArtistGenreRecommender` class
- [ ] Build user genre profile generation
- [ ] Build event genre profile generation
- [ ] Implement cosine similarity scoring
- [ ] Add explanation string generation

**Day 5: API Service**
- [ ] Create FastAPI application structure
- [ ] Implement `/api/v1/recommend` endpoint
- [ ] Add request validation (Pydantic models)
- [ ] Implement error handling and logging
- [ ] Add `/health` and `/stats` endpoints

**Day 6-7: Testing & Deployment**
- [ ] Write unit tests for recommender logic
- [ ] Create Dockerfile and docker-compose integration
- [ ] Test with sample user data
- [ ] Deploy to staging environment
- [ ] Load testing (1000 concurrent requests)

### Week 2-3: Enhancements

- [ ] Implement Redis caching layer
- [ ] Add TF-IDF genre weighting
- [ ] Improve explanation strings (UI-friendly)
- [ ] Add diversity post-processing (avoid same-genre clusters)
- [ ] Implement cold-start fallback (popular events)

### Month 2: Advanced Features

- [ ] Train user-artist embedding model
- [ ] Implement offline evaluation framework
- [ ] Set up A/B testing infrastructure
- [ ] Add collaborative filtering signals
- [ ] Implement recommendation logging for analysis

---

## 8. SUMMARY & DECISION MATRIX

| **Algorithm**              | **MVP Suitability** | **Implementation Time** | **Explainability** | **Accuracy** | **Scalability** |
|----------------------------|---------------------|-------------------------|--------------------|--------------|-----------------|
| **Weighted Genre Matching** | ★★★☆☆               | 1-2 days                | ★★★★★              | ★★★☆☆        | ★★★★★           |
| **Hybrid Artist-Genre**     | ★★★★★               | 2-3 days                | ★★★★★              | ★★★★☆        | ★★★★★           |
| **User-Artist Embeddings**  | ★★☆☆☆               | 5-7 days                | ★★☆☆☆              | ★★★★★        | ★★★★☆           |
| **Graph Propagation**       | ★☆☆☆☆               | 7-10 days               | ★★★☆☆              | ★★★★☆        | ★★★☆☆           |

**Final MVP Recommendation:**
**Hybrid Artist-Genre Matching (Approach 2)** with evolution path to embeddings (Approach 3) in Month 2.

---

## 9. KEY IMPLEMENTATION FILES

Here are the essential files for MVP implementation:

```
/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-ml/
├── recommendation-service/
│   ├── main.py                          # FastAPI application
│   ├── recommenders/
│   │   ├── __init__.py
│   │   ├── base.py                      # Abstract base recommender
│   │   ├── hybrid_artist_genre.py       # Main MVP algorithm
│   │   ├── genre_matcher.py             # Fallback for cold start
│   │   └── embedding_recommender.py     # Future: Month 2
│   ├── data/
│   │   ├── __init__.py
│   │   ├── database_loader.py           # PostgreSQL data access
│   │   ├── cache.py                     # Redis caching
│   │   └── preprocessing.py             # Feature engineering
│   ├── evaluation/
│   │   ├── __init__.py
│   │   ├── offline_eval.py              # Precision/Recall/NDCG
│   │   └── ab_testing.py                # Online A/B test framework
│   ├── utils/
│   │   ├── __init__.py
│   │   ├── similarity.py                # Cosine similarity, etc.
│   │   └── explanation.py               # Generate explanation strings
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── .env.example
│   └── README.md
```

**Relevant Existing Files:**
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-ml/artist-similarity-matcher/mvp/web-scraper/artists_genres.json` (Data source)
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-ml/artist-similarity-matcher/mvp/web-scraper/event_artists.json` (Data source)
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app-backend/prisma/schema.prisma` (Database schema)

---

## 10. REQUIREMENTS CLARIFICATION & DECISIONS

### 10.1 Architecture Decisions

**1. Service Architecture**
- **Decision:** Separate Python microservice
- **Rationale:**
  - Decouples ML logic from NestJS backend
  - Allows independent scaling and deployment
  - Python ecosystem better suited for ML/data processing
  - Can be upgraded to embeddings/ML models without affecting backend

**2. Expected User Feedback Volume**
- **Initial Phase:** 20-30 users
- **Feedbacks per User:** 100-200 artist ratings during onboarding
- **Total Initial Volume:** 1,000-3,000 interactions
- **Implication:** Start with Hybrid Artist-Genre Matching (Approach 2), prepare for embeddings training at ~5,000+ interactions (Month 2-3)

**3. Evaluation Data**
- **Decision:** Start fresh (no existing feedback data)
- **Approach:**
  - Collect feedback during MVP rollout
  - Implement logging infrastructure from Day 1 for future offline evaluation
  - Plan A/B testing framework for Month 2

**4. Development Priority**
- **Decision:** Combination of speed-to-market AND long-term accuracy
- **Strategy:**
  - MVP (Week 1-2): Hybrid Artist-Genre Matching - no training required, works immediately
  - Data Collection (Week 1+): Log all recommendations and interactions for future training
  - Embeddings Preparation (Week 3-4): Build training pipeline infrastructure
  - Embeddings Training (Month 2-3): Train and A/B test when sufficient data collected

### 10.2 Implementation Roadmap

**Phase 1: MVP Launch (Week 1-2)**
- ✅ Hybrid Artist-Genre Matcher implementation
- ✅ FastAPI microservice with Docker
- ✅ PostgreSQL direct access
- ✅ Basic Redis caching
- ✅ Recommendation logging for future training

**Phase 2: Optimization (Week 3-4)**
- Data validation between JSON files and database
- Enhanced caching strategy
- API authentication mechanism
- Monitoring and alerting setup

**Phase 3: ML Enhancement (Month 2-3)**
- Train embedding model when data threshold reached
- A/B test Hybrid vs Embeddings
- Offline evaluation framework
- Performance tuning

### 10.3 Next Steps

1. **Implement Hybrid Recommender** - Core algorithm implementation
2. **Setup FastAPI Microservice** - API endpoints, validation, error handling
3. **Database Integration** - PostgreSQL connection, data loaders
4. **Docker Deployment** - Containerization, docker-compose integration
5. **Logging Infrastructure** - Track recommendations for future ML training

---

This concept document provides a complete technical foundation for building your event recommendation system. The hybrid approach balances simplicity, explainability, and effectiveness for an MVP while providing a clear evolution path to more sophisticated methods.
