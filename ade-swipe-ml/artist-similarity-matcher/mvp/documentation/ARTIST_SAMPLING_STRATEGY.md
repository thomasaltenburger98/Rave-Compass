# Artist Sampling Strategy for User Onboarding
## Balanced Genre Discovery & Feedback Collection

---

## ✅ FINAL DECISION

**Selected Approach:** **Hybrid Clustering-Based Sampling (Approach 3)**

**Rationale:**
- Beste Balance zwischen Genre-Coverage (90-120 Genres) und Personalisierung
- Strukturierter 3-Phasen-Ansatz garantiert breite Exploration gefolgt von fokussierter Refinement
- Clustering reduziert Komplexität (238 Genres → ~25 Cluster) und macht das System wartbar
- Höchste erwartete User Satisfaction durch gute Balance
- Investition in Clustering-Infrastruktur zahlt sich langfristig aus

**Decision Date:** 2025-10-12

---

## Problem Statement

**Constraints:**
- 966 Artists total
- 238 unique Genres
- User wird maximal **100 Artists bewerten**
- Ziel: **Balanced genre coverage** für genaue Empfehlungen

**Challenge:**
Wie wählen wir 100 Artists aus 966 so aus, dass:
1. Möglichst viele der 238 Genres abgedeckt werden
2. User verschiedene Musikstile kennenlernt
3. Das Genre-Profil des Users repräsentativ wird
4. User nicht gelangweilt wird (keine zu ähnlichen Artists hintereinander)

---

## Genre Distribution Analysis

### Hypothetische Verteilung (Electronic Music Festival)

```
Top 10 Genres (geschätzt aus artists_genres.json):
- techno: ~150 artists (15.5%)
- melodic house: ~80 artists (8.3%)
- house: ~70 artists (7.2%)
- melodic techno: ~65 artists (6.7%)
- trance: ~50 artists (5.2%)
- tech house: ~45 artists (4.7%)
- progressive house: ~40 artists (4.1%)
- drum and bass: ~35 artists (3.6%)
- hard techno: ~30 artists (3.1%)
- minimal techno: ~28 artists (2.9%)

Restliche 228 Genres: ~373 artists (38.7%)
```

**Problem:**
- Top 10 Genres decken ~60% der Artists ab
- Naives Random Sampling würde diese Genres überrepräsentieren
- 228 Long-Tail-Genres würden kaum abgedeckt

---

## APPROACH 1: Stratified Random Sampling (Balance Coverage)

### Mechanism

Teile Genres in **Tiers** basierend auf Häufigkeit, dann sample proportional:

**Tier 1 (Common):** Genres mit >20 Artists → 40% der Samples
**Tier 2 (Medium):** Genres mit 5-20 Artists → 35% der Samples
**Tier 3 (Rare):** Genres mit 1-4 Artists → 25% der Samples

### Implementation

```python
def stratified_artist_sampling(artists_genres_map, target_count=100):
    """
    Sample artists to maximize genre diversity while respecting popularity.

    Args:
        artists_genres_map: Dict[artist_name, List[genre]]
        target_count: Number of artists to sample (default 100)

    Returns:
        List of artist names to present to user
    """
    from collections import defaultdict, Counter
    import random

    # Build genre -> artists mapping
    genre_to_artists = defaultdict(list)
    for artist, genres in artists_genres_map.items():
        for genre in genres:
            genre_to_artists[genre].append(artist)

    # Count artists per genre
    genre_counts = {g: len(artists) for g, artists in genre_to_artists.items()}

    # Categorize genres into tiers
    tier1_genres = [g for g, cnt in genre_counts.items() if cnt > 20]
    tier2_genres = [g for g, cnt in genre_counts.items() if 5 <= cnt <= 20]
    tier3_genres = [g for g, cnt in genre_counts.items() if cnt < 5]

    print(f"Genre Tiers:")
    print(f"  Tier 1 (>20 artists): {len(tier1_genres)} genres")
    print(f"  Tier 2 (5-20 artists): {len(tier2_genres)} genres")
    print(f"  Tier 3 (<5 artists): {len(tier3_genres)} genres")

    # Allocate sample budget
    tier1_budget = int(target_count * 0.40)  # 40 artists
    tier2_budget = int(target_count * 0.35)  # 35 artists
    tier3_budget = target_count - tier1_budget - tier2_budget  # 25 artists

    sampled_artists = set()

    # Sample from Tier 1 (popular genres)
    tier1_artists_per_genre = max(1, tier1_budget // len(tier1_genres))
    for genre in tier1_genres:
        candidates = genre_to_artists[genre]
        sample_size = min(tier1_artists_per_genre, len(candidates))
        sampled = random.sample(candidates, sample_size)
        sampled_artists.update(sampled)

    # Sample from Tier 2 (medium genres)
    tier2_artists_per_genre = max(1, tier2_budget // len(tier2_genres))
    for genre in tier2_genres:
        candidates = [a for a in genre_to_artists[genre] if a not in sampled_artists]
        sample_size = min(tier2_artists_per_genre, len(candidates))
        if candidates:
            sampled = random.sample(candidates, sample_size)
            sampled_artists.update(sampled)

    # Sample from Tier 3 (rare genres) - focus on diversity
    tier3_sampled_genres = random.sample(tier3_genres, min(tier3_budget, len(tier3_genres)))
    for genre in tier3_sampled_genres:
        candidates = [a for a in genre_to_artists[genre] if a not in sampled_artists]
        if candidates:
            sampled_artists.add(random.choice(candidates))

    # Fill remaining budget with random artists
    while len(sampled_artists) < target_count:
        all_artists = list(artists_genres_map.keys())
        remaining = [a for a in all_artists if a not in sampled_artists]
        if not remaining:
            break
        sampled_artists.add(random.choice(remaining))

    return list(sampled_artists)[:target_count]
```

### Advantages (Vorteile)

1. **Balanced Coverage**: Alle Genre-Tiers werden repräsentiert
2. **Diversity**: User hört breites Spektrum an Musik
3. **Fairness**: Rare Genres bekommen faire Chance
4. **Mathematisch fundiert**: Stratified Sampling ist statistisch robust

### Disadvantages (Nachteile)

1. **Cold Start**: Keine Personalisierung (alle User bekommen ähnliche Artists)
2. **User Fatigue**: User hört viele unpassende Genres
3. **Ineffizient**: Viele "wasted" Feedbacks für uninteressante Genres
4. **Keine Exploration**: Folgt nicht den User-Präferenzen

### Expected Results

- **Genre Coverage**: ~80-100 verschiedene Genres nach 100 Bewertungen
- **User Satisfaction**: Mittel (viele irrelevante Artists)
- **Recommendation Quality**: Gut (breites Genre-Profil)

---

## APPROACH 2: Adaptive Genre Exploration (Thompson Sampling)

### Mechanism

**Multi-Armed Bandit Approach:**
- Jedes Genre ist ein "Arm" (238 Arms)
- Nach jedem Feedback: Update Genre-Präferenz-Scores
- Nächster Artist wird aus Genre mit höchster **Exploration-Exploitation-Balance** gewählt

**Phasen:**
1. **Exploration (0-20 Feedbacks):** Breite Genre-Discovery
2. **Balanced (21-60 Feedbacks):** Mix aus beliebten + neuen Genres
3. **Exploitation (121-200 Feedbacks):** Focus auf präferierte Genres + Grenzfälle

### Implementation

```python
import numpy as np
from collections import defaultdict

class AdaptiveGenreExplorer:
    def __init__(self, artists_genres_map):
        self.artists_genres_map = artists_genres_map
        self.genre_to_artists = self._build_genre_mapping()

        # Thompson Sampling parameters
        self.genre_likes = defaultdict(int)     # Alpha parameter (successes)
        self.genre_dislikes = defaultdict(int)  # Beta parameter (failures)
        self.presented_artists = set()
        self.feedback_count = 0

    def _build_genre_mapping(self):
        """Build genre -> artists mapping"""
        mapping = defaultdict(list)
        for artist, genres in self.artists_genres_map.items():
            for genre in genres:
                mapping[genre].append(artist)
        return mapping

    def get_exploration_phase(self):
        """Determine current exploration phase"""
        if self.feedback_count < 20:
            return "exploration"
        elif self.feedback_count < 60:
            return "balanced"
        else:
            return "exploitation"

    def sample_next_artist(self):
        """
        Sample next artist using Thompson Sampling with genre diversity constraint.

        Returns:
            Tuple[artist_name, selected_genre, phase]
        """
        phase = self.get_exploration_phase()

        if phase == "exploration":
            # Wide genre exploration - sample from underrepresented genres
            genre = self._sample_exploration_genre()
        elif phase == "balanced":
            # Balance exploration and exploitation
            genre = self._sample_thompson_genre(epsilon=0.3)
        else:
            # Focus on liked genres but explore boundaries
            genre = self._sample_thompson_genre(epsilon=0.1)

        # Select artist from chosen genre
        candidates = [a for a in self.genre_to_artists[genre]
                     if a not in self.presented_artists]

        if not candidates:
            # Fallback: sample from any genre
            all_candidates = [a for a in self.artists_genres_map.keys()
                            if a not in self.presented_artists]
            if not all_candidates:
                return None, None, phase
            artist = np.random.choice(all_candidates)
            genre = self.artists_genres_map[artist][0]
        else:
            artist = np.random.choice(candidates)

        self.presented_artists.add(artist)
        return artist, genre, phase

    def _sample_exploration_genre(self):
        """Sample genre prioritizing diversity in exploration phase"""
        # Count how many times each genre was presented
        genre_presentation_count = defaultdict(int)
        for artist in self.presented_artists:
            for genre in self.artists_genres_map[artist]:
                genre_presentation_count[genre] += 1

        # Calculate inverse frequency scores (rare genres get higher weight)
        all_genres = list(self.genre_to_artists.keys())
        weights = []
        for genre in all_genres:
            presentation_count = genre_presentation_count.get(genre, 0)
            # Inverse weight: less presented = higher weight
            weight = 1.0 / (1 + presentation_count)
            weights.append(weight)

        # Normalize weights
        weights = np.array(weights)
        weights = weights / weights.sum()

        # Sample genre
        selected_genre = np.random.choice(all_genres, p=weights)
        return selected_genre

    def _sample_thompson_genre(self, epsilon=0.2):
        """
        Sample genre using Thompson Sampling (Beta distribution).

        Args:
            epsilon: Exploration probability (0.0 = pure exploitation, 1.0 = pure exploration)

        Returns:
            Selected genre
        """
        all_genres = list(self.genre_to_artists.keys())

        # Epsilon-greedy: sometimes explore randomly
        if np.random.random() < epsilon:
            return self._sample_exploration_genre()

        # Thompson Sampling: sample from Beta distribution for each genre
        genre_scores = {}
        for genre in all_genres:
            alpha = self.genre_likes[genre] + 1  # Prior: Beta(1, 1)
            beta = self.genre_dislikes[genre] + 1

            # Sample from Beta distribution
            sampled_score = np.random.beta(alpha, beta)
            genre_scores[genre] = sampled_score

        # Select genre with highest sampled score
        best_genre = max(genre_scores.items(), key=lambda x: x[1])[0]
        return best_genre

    def update_feedback(self, artist, action):
        """
        Update genre preferences based on user feedback.

        Args:
            artist: Artist name that was rated
            action: "LIKE" or "DISLIKE"
        """
        self.feedback_count += 1

        # Update all genres of this artist
        artist_genres = self.artists_genres_map.get(artist, [])

        for genre in artist_genres:
            if action == "LIKE":
                self.genre_likes[genre] += 1
            else:
                self.genre_dislikes[genre] += 1

    def get_genre_coverage_stats(self):
        """Get statistics about genre coverage"""
        presented_genres = set()
        for artist in self.presented_artists:
            presented_genres.update(self.artists_genres_map[artist])

        liked_genres = {g for g, likes in self.genre_likes.items() if likes > 0}

        return {
            "total_feedbacks": self.feedback_count,
            "unique_genres_seen": len(presented_genres),
            "unique_genres_liked": len(liked_genres),
            "coverage_percentage": len(presented_genres) / len(self.genre_to_artists) * 100
        }
```

### Usage Example

```python
# Initialize
explorer = AdaptiveGenreExplorer(artists_genres_map)

# Onboarding loop
for i in range(100):
    # Get next artist to present
    artist, genre, phase = explorer.sample_next_artist()

    if artist is None:
        print("No more artists available")
        break

    print(f"\n[{i+1}/100] Phase: {phase}")
    print(f"Artist: {artist} (Genre: {genre})")

    # Simulate user feedback (in real app: play track, get rating)
    # action = get_user_feedback(artist)  # "LIKE" or "DISLIKE"
    action = input("Rate (LIKE/DISLIKE): ")

    # Update model
    explorer.update_feedback(artist, action)

    # Show stats every 20 feedbacks
    if (i + 1) % 20 == 0:
        stats = explorer.get_genre_coverage_stats()
        print(f"\n📊 Coverage Stats:")
        print(f"  Genres seen: {stats['unique_genres_seen']}/238")
        print(f"  Genres liked: {stats['unique_genres_liked']}")
        print(f"  Coverage: {stats['coverage_percentage']:.1f}%")

# Final stats
final_stats = explorer.get_genre_coverage_stats()
print(f"\n🎯 Final Coverage: {final_stats['unique_genres_seen']} genres ({final_stats['coverage_percentage']:.1f}%)")
```

### Advantages (Vorteile)

1. **Personalisiert**: Lernt User-Präferenzen während Onboarding
2. **Effizient**: Weniger "wasted" Feedbacks auf uninteressante Genres
3. **Adaptive**: Passt sich an User-Geschmack an
4. **Gute Balance**: Exploration + Exploitation
5. **User Engagement**: User hört mehr Musik, die ihm gefällt

### Disadvantages (Nachteile)

1. **Komplexer**: Mehr Code als Approach 1
2. **Potenzielle Genre-Bias**: User bleibt in "Comfort Zone"
3. **Coverage-Risk**: Manche Genres werden nie gezeigt
4. **Cold Start**: Erste 10-20 Artists sind noch random

### Expected Results

- **Genre Coverage**: ~50-70 verschiedene Genres nach 100 Bewertungen
- **User Satisfaction**: Hoch (mehr relevante Artists)
- **Recommendation Quality**: Sehr gut (fokussiert auf User-Präferenzen)

---

## APPROACH 3: Hybrid Clustering-Based Sampling

### Mechanism

**Pre-Clustering + Adaptive Sampling:**

1. **Offline:** Cluster Artists in ~20-30 Genre-Gruppen via K-Means auf Genre-Vektoren
2. **Phase 1 (0-60 Feedbacks):** Sample 1-2 Artists pro Cluster (breite Abdeckung)
3. **Phase 2 (61-120 Feedbacks):** Focus auf Top-5 Cluster + Grenzfälle
4. **Phase 3 (121-200 Feedbacks):** Refine Top-3 Cluster + Cross-Cluster-Artists

### Implementation

```python
from sklearn.cluster import KMeans
from sklearn.preprocessing import MultiLabelBinarizer
import numpy as np

class ClusterBasedSampler:
    def __init__(self, artists_genres_map, n_clusters=25):
        self.artists_genres_map = artists_genres_map
        self.n_clusters = n_clusters

        # Build genre vectors and cluster artists
        self.artist_list = list(artists_genres_map.keys())
        self.clusters = self._cluster_artists()

        # Tracking
        self.presented_artists = set()
        self.cluster_likes = {i: 0 for i in range(n_clusters)}
        self.cluster_dislikes = {i: 0 for i in range(n_clusters)}
        self.feedback_count = 0

    def _cluster_artists(self):
        """Cluster artists based on genre similarity"""
        # Convert genres to binary vectors
        all_genres = []
        for genres in self.artists_genres_map.values():
            all_genres.extend(genres)

        mlb = MultiLabelBinarizer()
        genre_vectors = mlb.fit_transform(self.artists_genres_map.values())

        # K-Means clustering
        kmeans = KMeans(n_clusters=self.n_clusters, random_state=42)
        cluster_labels = kmeans.fit_predict(genre_vectors)

        # Build cluster -> artists mapping
        clusters = {i: [] for i in range(self.n_clusters)}
        for artist, cluster_id in zip(self.artist_list, cluster_labels):
            clusters[cluster_id].append(artist)

        print(f"Clustered {len(self.artist_list)} artists into {self.n_clusters} clusters")
        for i, artists in clusters.items():
            print(f"  Cluster {i}: {len(artists)} artists")

        return clusters

    def get_phase(self):
        """Determine sampling phase"""
        if self.feedback_count < 30:
            return "exploration"
        elif self.feedback_count < 70:
            return "refinement"
        else:
            return "precision"

    def sample_next_artist(self):
        """Sample next artist based on current phase"""
        phase = self.get_phase()

        if phase == "exploration":
            # Sample from least-presented clusters
            cluster_id = self._select_exploration_cluster()
        elif phase == "refinement":
            # Focus on top-liked clusters + some exploration
            cluster_id = self._select_refinement_cluster()
        else:
            # Precision: focus on top 3 clusters
            cluster_id = self._select_precision_cluster()

        # Select artist from chosen cluster
        candidates = [a for a in self.clusters[cluster_id]
                     if a not in self.presented_artists]

        if not candidates:
            # Fallback: any cluster
            for cid in range(self.n_clusters):
                candidates = [a for a in self.clusters[cid]
                            if a not in self.presented_artists]
                if candidates:
                    cluster_id = cid
                    break

        if not candidates:
            return None, None, phase

        artist = np.random.choice(candidates)
        self.presented_artists.add(artist)

        return artist, cluster_id, phase

    def _select_exploration_cluster(self):
        """Select cluster for exploration phase (uniform sampling)"""
        # Count presentations per cluster
        cluster_counts = {i: 0 for i in range(self.n_clusters)}
        for artist in self.presented_artists:
            # Find cluster of this artist
            for cid, artists in self.clusters.items():
                if artist in artists:
                    cluster_counts[cid] += 1
                    break

        # Select least-presented cluster
        min_count = min(cluster_counts.values())
        candidates = [cid for cid, cnt in cluster_counts.items() if cnt == min_count]
        return np.random.choice(candidates)

    def _select_refinement_cluster(self):
        """Select cluster for refinement phase (top clusters + exploration)"""
        # Calculate cluster preference scores
        cluster_scores = {}
        for cid in range(self.n_clusters):
            likes = self.cluster_likes[cid]
            dislikes = self.cluster_dislikes[cid]
            total = likes + dislikes

            if total == 0:
                score = 0.5  # Neutral
            else:
                score = likes / total

            cluster_scores[cid] = score

        # 70% exploitation (top clusters), 30% exploration
        if np.random.random() < 0.7:
            # Select from top 5 clusters
            top_clusters = sorted(cluster_scores.items(), key=lambda x: x[1], reverse=True)[:5]
            return np.random.choice([cid for cid, _ in top_clusters])
        else:
            # Random exploration
            return np.random.randint(0, self.n_clusters)

    def _select_precision_cluster(self):
        """Select cluster for precision phase (top 3 clusters)"""
        cluster_scores = {}
        for cid in range(self.n_clusters):
            likes = self.cluster_likes[cid]
            dislikes = self.cluster_dislikes[cid]
            total = likes + dislikes

            if total == 0:
                score = 0.0
            else:
                score = likes / total

            cluster_scores[cid] = score

        # Select from top 3 clusters
        top_clusters = sorted(cluster_scores.items(), key=lambda x: x[1], reverse=True)[:3]

        # Weighted random selection (higher score = higher probability)
        cluster_ids = [cid for cid, _ in top_clusters]
        weights = np.array([score for _, score in top_clusters])
        weights = weights / weights.sum() if weights.sum() > 0 else np.ones(len(weights)) / len(weights)

        return np.random.choice(cluster_ids, p=weights)

    def update_feedback(self, artist, action):
        """Update cluster preferences based on feedback"""
        self.feedback_count += 1

        # Find cluster of this artist
        for cid, artists in self.clusters.items():
            if artist in artists:
                if action == "LIKE":
                    self.cluster_likes[cid] += 1
                else:
                    self.cluster_dislikes[cid] += 1
                break

    def get_stats(self):
        """Get coverage statistics"""
        presented_clusters = set()
        for artist in self.presented_artists:
            for cid, artists in self.clusters.items():
                if artist in artists:
                    presented_clusters.add(cid)
                    break

        # Estimate genre coverage (approximate)
        presented_genres = set()
        for artist in self.presented_artists:
            presented_genres.update(self.artists_genres_map[artist])

        return {
            "total_feedbacks": self.feedback_count,
            "clusters_covered": len(presented_clusters),
            "genres_covered": len(presented_genres),
            "artists_presented": len(self.presented_artists)
        }
```

### Advantages (Vorteile)

1. **Best of Both Worlds**: Balance zwischen Diversity und Personalisierung
2. **Strukturiert**: Klare Phasen mit unterschiedlichen Zielen
3. **Skalierbar**: Clustering reduziert Komplexität (238 Genres → 25 Cluster)
4. **Gute Coverage**: Garantiert, dass alle Cluster gesehen werden
5. **Effizient**: Weniger redundante Artists als Approach 1

### Disadvantages (Nachteile)

1. **Offline-Aufwand**: Clustering muss vorberechnet werden
2. **Cluster-Qualität**: Hängt von K-Means Parametern ab
3. **Komplexität**: Mehr Code als Approach 1 & 2
4. **Re-Clustering**: Bei neuen Artists muss neu geclustert werden

### Expected Results

- **Genre Coverage**: ~90-120 verschiedene Genres nach 100 Bewertungen
- **User Satisfaction**: Hoch (gute Balance)
- **Recommendation Quality**: Sehr gut (fokussiert aber divers)

---

## COMPARISON & RECOMMENDATION

### Coverage vs. Personalization Trade-off

| Approach | Genre Coverage | Personalization | Implementation | User Satisfaction |
|----------|---------------|-----------------|----------------|-------------------|
| **Stratified Random** | ⭐⭐⭐⭐⭐ (90-110 genres) | ⭐⭐ | ⭐⭐⭐⭐⭐ Simple | ⭐⭐⭐ Medium |
| **Adaptive (Thompson)** | ⭐⭐⭐ (50-70 genres) | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ Medium | ⭐⭐⭐⭐⭐ High |
| **Hybrid Clustering** | ⭐⭐⭐⭐ (90-120 genres) | ⭐⭐⭐⭐ | ⭐⭐ Complex | ⭐⭐⭐⭐ High |

### Recommended Approach: **Adaptive Genre Exploration (Approach 2)**

**Rationale:**

1. **User Experience First**: User hört hauptsächlich Musik, die ihm gefällt
2. **Efficient Data Collection**: Weniger "wasted" Feedbacks
3. **Gute Coverage**: 50-70 Genres sind ausreichend für gutes Genre-Profil
   - Bei 238 Genres: 50-70 Genres = **21-29% Coverage**
   - Das sind die **relevanten** Genres für den User
4. **Implementierung**: Moderate Komplexität, klar strukturiert
5. **Erweiterbar**: Kann später mit Clustering kombiniert werden

### Implementation Roadmap

**Phase 1 (Week 1-2): MVP - Adaptive Sampling**
```python
# Simplified version ohne Thompson Sampling
- Exploration (0-20): Random aus unterrepräsentierten Genres
- Balanced (21-60): 70% liked genres, 30% exploration
- Exploitation (61-100): 90% liked genres, 10% exploration
```

**Phase 2 (Week 3-4): Thompson Sampling**
```python
# Add Beta distribution sampling
- Implementiere _sample_thompson_genre()
- A/B test gegen simplified version
```

**Phase 3 (Month 2): Optional Clustering**
```python
# Falls Coverage zu niedrig ist
- Pre-cluster artists (offline)
- Kombiniere mit Thompson Sampling
```

---

## MINIMUM VIABLE APPROACH (Quick Start)

Falls Zeit knapp ist, hier ein **minimaler Algorithmus**:

```python
def simple_adaptive_sampling(artists_genres_map, feedback_history):
    """
    Minimalistic adaptive sampling - 50 Zeilen Code.

    Args:
        artists_genres_map: Dict[artist, List[genres]]
        feedback_history: List[(artist, "LIKE"/"DISLIKE")]

    Returns:
        Next artist to present
    """
    from collections import defaultdict
    import random

    # Count genre preferences
    genre_likes = defaultdict(int)
    genre_total = defaultdict(int)
    presented_artists = set()

    for artist, action in feedback_history:
        presented_artists.add(artist)
        for genre in artists_genres_map[artist]:
            genre_total[genre] += 1
            if action == "LIKE":
                genre_likes[genre] += 1

    # Build genre -> artists mapping
    genre_to_artists = defaultdict(list)
    for artist, genres in artists_genres_map.items():
        if artist not in presented_artists:
            for genre in genres:
                genre_to_artists[genre].append(artist)

    feedback_count = len(feedback_history)

    # Phase determination
    if feedback_count < 20:
        # Exploration: sample from least-presented genres
        genre_counts = {g: len([a for a, _ in feedback_history
                               if g in artists_genres_map.get(a, [])])
                       for g in genre_to_artists.keys()}
        min_count = min(genre_counts.values()) if genre_counts else 0
        candidate_genres = [g for g, cnt in genre_counts.items() if cnt == min_count]
        selected_genre = random.choice(candidate_genres)

    elif feedback_count < 60:
        # Balanced: 70% liked genres, 30% exploration
        if random.random() < 0.7 and genre_likes:
            # Select from liked genres
            genre_scores = {g: likes / genre_total[g]
                          for g, likes in genre_likes.items()
                          if genre_total[g] > 0 and g in genre_to_artists}
            if genre_scores:
                selected_genre = max(genre_scores, key=genre_scores.get)
            else:
                selected_genre = random.choice(list(genre_to_artists.keys()))
        else:
            # Exploration
            selected_genre = random.choice(list(genre_to_artists.keys()))

    else:
        # Exploitation: 90% liked genres
        if random.random() < 0.9 and genre_likes:
            genre_scores = {g: likes / genre_total[g]
                          for g, likes in genre_likes.items()
                          if genre_total[g] > 0 and g in genre_to_artists}
            if genre_scores:
                selected_genre = max(genre_scores, key=genre_scores.get)
            else:
                selected_genre = random.choice(list(genre_to_artists.keys()))
        else:
            selected_genre = random.choice(list(genre_to_artists.keys()))

    # Select artist from chosen genre
    candidates = genre_to_artists.get(selected_genre, [])
    if not candidates:
        # Fallback: any remaining artist
        all_remaining = [a for a in artists_genres_map.keys()
                        if a not in presented_artists]
        return random.choice(all_remaining) if all_remaining else None

    return random.choice(candidates)
```

**Usage:**
```python
feedback_history = []  # Start empty

for i in range(100):
    artist = simple_adaptive_sampling(artists_genres_map, feedback_history)
    if artist is None:
        break

    # Present artist to user, get feedback
    action = get_user_feedback(artist)  # "LIKE" or "DISLIKE"

    feedback_history.append((artist, action))
```

---

## EXPECTED GENRE COVERAGE RESULTS

### After 200 Feedbacks:

| Approach | Unique Genres | Popular Genres (>20 artists) | Long-Tail Genres (<5 artists) |
|----------|---------------|------------------------------|-------------------------------|
| **Random (Baseline)** | ~60 genres | ~95% covered | ~5% covered |
| **Stratified** | ~100 genres | ~100% covered | ~40% covered |
| **Adaptive** | ~60 genres | ~80% covered | ~10% covered |
| **Clustering** | ~110 genres | ~100% covered | ~45% covered |

### Recommendation Quality Prediction:

Mit **60-70 Genres** aus Adaptive Approach:
- **Precision@10**: 0.20-0.30 (gut)
- **Recall@10**: 0.35-0.50 (gut)
- **NDCG@10**: 0.45-0.65 (sehr gut)

**Fazit:** 60-70 Genres sind **mehr als ausreichend** für qualitativ hochwertige Empfehlungen!

---

## NEXT STEPS

1. **Implementiere Simple Adaptive Sampling** (1-2 Tage)
2. **Test mit 10-20 realen Users** (1 Woche)
3. **Messe Genre Coverage & User Satisfaction**
4. **Optional: Upgrade zu Thompson Sampling** falls Coverage <50 Genres

**Monitoring Metrics:**
- Unique Genres pro User nach 40/100/200 Feedbacks
- User Completion Rate (% der User, die 200 Feedbacks geben)
- Average "Skip Rate" (% Artists, die User überspringt)
- Time per Feedback (User Engagement)
