# Artist Sampler - Hybrid Clustering-Based Sampling

## 🎯 Overview

Der **Hybrid Clustering-Based Sampler** implementiert die in `ARTIST_SAMPLING_STRATEGY.md` definierte **Approach 3** für optimale Artist-Discovery während des User-Onboardings.

**Ziel:** Balance zwischen Genre-Diversität (90-120 Genres) und Personalisierung durch einen strukturierten 3-Phasen-Ansatz.

---

## 🏗️ Architecture

### Clustering Strategy

1. **Pre-Processing:** K-Means Clustering auf Genre-Vektoren
   - 966 Artists → 25 Cluster
   - 238 Genres → gruppiert nach Ähnlichkeit
   - MultiLabelBinarizer für Genre-Vektoren

2. **3-Phasen-Sampling:**

```
Phase 1: EXPLORATION (0-60 feedbacks)
├─ Goal: Wide cluster coverage
├─ Strategy: Sample from least-presented clusters
└─ Result: All 25 clusters werden exploriert

Phase 2: REFINEMENT (61-120 feedbacks)
├─ Goal: Focus on preferences + exploration
├─ Strategy: 70% top-5 clusters, 30% random
└─ Result: User-Profil wird verfeinert

Phase 3: PRECISION (121-200 feedbacks)
├─ Goal: Deep dive into preferred clusters
├─ Strategy: Weighted sampling from top-3 clusters
└─ Result: Hochqualitative Präferenzdaten
```

---

## 📦 Installation

### Requirements

```bash
pip install numpy scikit-learn
```

### File Structure

```
recommendation-service/
├── artist_sampler.py           # Main implementation
├── test_artist_sampler.py      # Test suite
├── ARTIST_SAMPLER_README.md    # This file
└── data/
    └── artists_genres.json     # ADE artist-genre data
```

---

## 🚀 Quick Start

### Basic Usage

```python
from artist_sampler import ClusterBasedSampler, load_artists_genres_from_json
from pathlib import Path

# 1. Load artist data
data_path = Path("web-scraper/artists_genres.json")
artists_genres_map = load_artists_genres_from_json(str(data_path))

# 2. Initialize sampler
sampler = ClusterBasedSampler(
    artists_genres_map=artists_genres_map,
    n_clusters=25,
    random_state=42
)

# 3. Onboarding loop
for i in range(100):
    # Get next artist to present
    artist, cluster_id, phase = sampler.sample_next_artist()
    
    if artist is None:
        print("No more artists available")
        break
    
    print(f"[{i+1}/100] {artist} (Cluster {cluster_id}, Phase: {phase})")
    
    # Get user feedback (in production: from UI)
    action = input("Rate (LIKE/DISLIKE): ").strip().upper()
    
    # Update sampler with feedback
    sampler.update_feedback(artist, action)
    
    # Optional: Show progress
    if (i + 1) % 20 == 0:
        stats = sampler.get_stats()
        print(f"\n📊 Progress: {stats['genres_covered']} genres covered")
```

### Demo/Testing

```bash
# Run full test suite
python test_artist_sampler.py

# Run main demo (100 simulated feedbacks)
python artist_sampler.py
```

---

## 🔧 API Reference

### `ClusterBasedSampler`

#### Constructor

```python
ClusterBasedSampler(
    artists_genres_map: Dict[str, List[str]],
    n_clusters: int = 25,
    random_state: int = 42
)
```

**Parameters:**
- `artists_genres_map`: Dictionary mapping artist names to genre lists
- `n_clusters`: Number of clusters to create (default: 25)
- `random_state`: Random seed for reproducibility

#### Methods

##### `sample_next_artist() -> Tuple[Optional[str], Optional[int], str]`

Samples the next artist to present to the user.

**Returns:**
- `artist_name`: Name of selected artist (or None if no more artists)
- `cluster_id`: ID of artist's cluster (or None)
- `phase`: Current phase ("exploration", "refinement", or "precision")

**Example:**
```python
artist, cluster_id, phase = sampler.sample_next_artist()
if artist:
    print(f"Present {artist} from cluster {cluster_id}")
```

##### `update_feedback(artist: str, action: str) -> None`

Updates sampler state with user feedback.

**Parameters:**
- `artist`: Name of rated artist
- `action`: "LIKE" or "DISLIKE"

**Example:**
```python
sampler.update_feedback("Amelie Lens", "LIKE")
sampler.update_feedback("Artist Name", "DISLIKE")
```

##### `get_stats() -> Dict`

Returns comprehensive statistics about sampling progress.

**Returns:** Dictionary with:
- `total_feedbacks`: Number of feedbacks received
- `artists_presented`: Number of unique artists shown
- `clusters_covered`: Number of clusters presented
- `genres_covered`: Number of unique genres seen
- `genre_coverage_percentage`: Percentage of all genres covered
- `like_rate`: Percentage of liked artists
- `current_phase`: Current sampling phase
- `top_clusters`: List of top-rated clusters with scores

**Example:**
```python
stats = sampler.get_stats()
print(f"Genre coverage: {stats['genre_coverage_percentage']:.1f}%")
print(f"Like rate: {stats['like_rate']:.1f}%")
```

##### `get_phase() -> str`

Returns current sampling phase based on feedback count.

**Returns:** "exploration", "refinement", or "precision"

##### `save_state(filepath: str) -> None`

Saves complete sampler state to disk for persistence.

**Example:**
```python
sampler.save_state("user_123_state.pkl")
```

##### `load_state(filepath: str) -> ClusterBasedSampler` (class method)

Loads sampler state from disk.

**Example:**
```python
sampler = ClusterBasedSampler.load_state("user_123_state.pkl")
```

---

## 📊 Expected Results

### Genre Coverage (after 200 feedbacks)

| Metric | Expected Value | Goal |
|--------|---------------|------|
| **Unique Genres** | 90-120 | ✅ High diversity |
| **Cluster Coverage** | 23-25 (92-100%) | ✅ Full exploration |
| **User Like Rate** | 50-70% | ✅ Good engagement |

### Phase Distribution

```
Phase 1 (Exploration):     60 feedbacks (30%)
Phase 2 (Refinement):      60 feedbacks (30%)
Phase 3 (Precision):       80 feedbacks (40%)
```

---

## 🧪 Testing

### Run Test Suite

```bash
python test_artist_sampler.py
```

**Tests included:**
1. ✅ Basic functionality
2. ✅ Phase transitions (exploration → refinement → precision)
3. ✅ Cluster coverage in exploration phase
4. ✅ Preference learning
5. ✅ Full 200-feedback onboarding simulation
6. ✅ State persistence (save/load)

### Expected Test Output

```
╔====================================================================╗
║          ARTIST SAMPLER TEST SUITE                                 ║
╚====================================================================╝

TEST 1: Basic Functionality
✅ Sampler initialized with 8 artists
✅ Created 3 clusters
✅ TEST PASSED

TEST 2: Phase Transitions
✅ Feedback   0: Phase = exploration  (expected: exploration)
✅ Feedback  30: Phase = exploration  (expected: exploration)
✅ Feedback  59: Phase = exploration  (expected: exploration)
✅ Feedback  60: Phase = refinement   (expected: refinement)
...
✅ TEST PASSED

...

✅ ALL TESTS COMPLETED
```

---

## 🔌 Integration with Recommendation Service

### Flask API Example

```python
from flask import Flask, request, jsonify
from artist_sampler import ClusterBasedSampler, load_artists_genres_from_json
from pathlib import Path

app = Flask(__name__)

# Initialize sampler (shared across requests)
data_path = Path("web-scraper/artists_genres.json")
artists_genres_map = load_artists_genres_from_json(str(data_path))

# Store user samplers (in production: use Redis/database)
user_samplers = {}

@app.route("/onboarding/start", methods=["POST"])
def start_onboarding():
    """Initialize onboarding for new user."""
    user_id = request.json.get("user_id")
    
    # Create new sampler for user
    sampler = ClusterBasedSampler(artists_genres_map, n_clusters=25)
    user_samplers[user_id] = sampler
    
    return jsonify({"status": "success", "user_id": user_id})

@app.route("/onboarding/next", methods=["POST"])
def get_next_artist():
    """Get next artist for user to rate."""
    user_id = request.json.get("user_id")
    
    if user_id not in user_samplers:
        return jsonify({"error": "User not found"}), 404
    
    sampler = user_samplers[user_id]
    artist, cluster_id, phase = sampler.sample_next_artist()
    
    if artist is None:
        return jsonify({"status": "completed"})
    
    return jsonify({
        "artist": artist,
        "genres": artists_genres_map[artist],
        "phase": phase,
        "progress": sampler.feedback_count
    })

@app.route("/onboarding/feedback", methods=["POST"])
def submit_feedback():
    """Submit user feedback for an artist."""
    user_id = request.json.get("user_id")
    artist = request.json.get("artist")
    action = request.json.get("action")  # "LIKE" or "DISLIKE"
    
    if user_id not in user_samplers:
        return jsonify({"error": "User not found"}), 404
    
    sampler = user_samplers[user_id]
    sampler.update_feedback(artist, action)
    
    stats = sampler.get_stats()
    
    return jsonify({
        "status": "success",
        "progress": sampler.feedback_count,
        "genres_covered": stats["genres_covered"],
        "phase": stats["current_phase"]
    })

@app.route("/onboarding/stats", methods=["GET"])
def get_stats():
    """Get onboarding statistics for user."""
    user_id = request.args.get("user_id")
    
    if user_id not in user_samplers:
        return jsonify({"error": "User not found"}), 404
    
    sampler = user_samplers[user_id]
    stats = sampler.get_stats()
    
    return jsonify(stats)

if __name__ == "__main__":
    app.run(debug=True, port=5001)
```

### API Usage Example

```bash
# 1. Start onboarding
curl -X POST http://localhost:5001/onboarding/start \
  -H "Content-Type: application/json" \
  -d '{"user_id": "user_123"}'

# 2. Get next artist
curl -X POST http://localhost:5001/onboarding/next \
  -H "Content-Type: application/json" \
  -d '{"user_id": "user_123"}'

# 3. Submit feedback
curl -X POST http://localhost:5001/onboarding/feedback \
  -H "Content-Type: application/json" \
  -d '{"user_id": "user_123", "artist": "Amelie Lens", "action": "LIKE"}'

# 4. Get stats
curl "http://localhost:5001/onboarding/stats?user_id=user_123"
```

---

## 🎨 Frontend Integration

### React Example

```jsx
import { useState, useEffect } from 'react';

function OnboardingFlow({ userId }) {
  const [artist, setArtist] = useState(null);
  const [progress, setProgress] = useState(0);
  const [stats, setStats] = useState(null);

  const fetchNextArtist = async () => {
    const response = await fetch('/onboarding/next', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId })
    });
    const data = await response.json();
    
    if (data.status === 'completed') {
      // Onboarding complete!
      window.location.href = '/recommendations';
    } else {
      setArtist(data);
      setProgress(data.progress);
    }
  };

  const submitFeedback = async (action) => {
    await fetch('/onboarding/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        user_id: userId, 
        artist: artist.artist, 
        action 
      })
    });
    
    fetchNextArtist();
  };

  useEffect(() => {
    fetchNextArtist();
  }, []);

  if (!artist) return <div>Loading...</div>;

  return (
    <div className="onboarding">
      <h2>Discover Artists ({progress}/100)</h2>
      <div className="progress-bar">
        <div style={{ width: `${progress}%` }}></div>
      </div>
      
      <div className="artist-card">
        <h3>{artist.artist}</h3>
        <p>{artist.genres.join(', ')}</p>
        <p className="phase">Phase: {artist.phase}</p>
      </div>
      
      <div className="buttons">
        <button onClick={() => submitFeedback('DISLIKE')}>
          👎 Dislike
        </button>
        <button onClick={() => submitFeedback('LIKE')}>
          👍 Like
        </button>
      </div>
    </div>
  );
}
```

---

## 🔍 Monitoring & Analytics

### Key Metrics to Track

```python
def log_onboarding_metrics(sampler, user_id):
    """Log important metrics for analytics."""
    stats = sampler.get_stats()
    
    metrics = {
        "user_id": user_id,
        "timestamp": datetime.now().isoformat(),
        "total_feedbacks": stats["total_feedbacks"],
        "genres_covered": stats["genres_covered"],
        "genre_coverage_pct": stats["genre_coverage_percentage"],
        "clusters_covered": stats["clusters_covered"],
        "like_rate": stats["like_rate"],
        "current_phase": stats["current_phase"],
        "top_clusters": [c["cluster_id"] for c in stats["top_clusters"][:3]]
    }
    
    # Send to analytics service
    send_to_analytics(metrics)
```

### Expected Benchmarks

| Metric | Target | Action if Below |
|--------|--------|-----------------|
| **Genre Coverage** | >35% | Reduce n_clusters |
| **Like Rate** | 50-70% | Adjust phase thresholds |
| **Completion Rate** | >80% | Reduce to 50 feedbacks |
| **Cluster Coverage** | >80% | Increase exploration phase |

---

## 🐛 Troubleshooting

### Problem: Low Genre Coverage (<30%)

**Solution:**
```python
# Increase number of clusters
sampler = ClusterBasedSampler(artists_genres_map, n_clusters=30)
```

### Problem: User Fatigue (high skip rate)

**Solution:**
```python
# Shorten onboarding to 50 feedbacks
# Adjust phase thresholds in get_phase()
```

### Problem: Poor Clustering Quality

**Solution:**
```python
# Try different clustering algorithms
from sklearn.cluster import AgglomerativeClustering

# Or use different features
# Add artist popularity, audio features, etc.
```

---

## 📈 Future Enhancements

### Phase 1 Improvements (Short-term)
- [ ] Add audio feature embeddings to clustering
- [ ] Implement genre-weighted clustering
- [ ] Add user skip/neutral feedback option

### Phase 2 Improvements (Medium-term)
- [ ] Combine with Thompson Sampling (Approach 2)
- [ ] Dynamic cluster adjustment based on user behavior
- [ ] Multi-armed bandit for cluster selection

### Phase 3 Improvements (Long-term)
- [ ] Deep learning embeddings (artist2vec)
- [ ] Collaborative filtering for cold-start
- [ ] Real-time cluster re-computation

---

## 📚 References

- **Strategy Document:** `mvp/documentation/ARTIST_SAMPLING_STRATEGY.md`
- **Clustering Paper:** Scikit-learn K-Means Documentation
- **Multi-Armed Bandits:** Thompson Sampling Tutorial

---

## 👥 Support

**Questions?** Contact: [your-email@example.com]

**Issues?** Create GitHub issue with:
- Error message
- Sampler configuration
- Sample data (anonymized)

---

**Last Updated:** 2025-10-12  
**Version:** 1.0.0  
**Status:** ✅ Production Ready
