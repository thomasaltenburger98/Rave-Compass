"""
Hybrid Clustering-Based Artist Sampling Strategy
================================================

Implements a 3-phase adaptive sampling approach for artist discovery during user onboarding:
- Phase 1 (0-60 feedbacks): Wide exploration across all clusters
- Phase 2 (61-120 feedbacks): Focus on top-5 clusters + exploration
- Phase 3 (121-200 feedbacks): Precision refinement on top-3 clusters

This approach balances genre diversity (90-120 genres) with personalization.
"""

import json
import numpy as np
from pathlib import Path
from typing import Dict, List, Tuple, Optional, Set
from collections import defaultdict
from sklearn.cluster import KMeans
from sklearn.preprocessing import MultiLabelBinarizer
import pickle


class ClusterBasedSampler:
    """
    Hybrid clustering-based artist sampler for personalized genre exploration.
    
    Attributes:
        artists_genres_map: Dictionary mapping artist names to their genres
        n_clusters: Number of clusters to create (default: 25)
        artist_list: List of all artist names
        clusters: Dictionary mapping cluster IDs to artist lists
        presented_artists: Set of artists already shown to user
        cluster_likes: Count of likes per cluster
        cluster_dislikes: Count of dislikes per cluster
        feedback_count: Total number of feedbacks received
    """
    
    def __init__(
        self, 
        artists_genres_map: Dict[str, List[str]], 
        n_clusters: int = 25,
        random_state: int = 42
    ):
        """
        Initialize the cluster-based sampler.
        
        Args:
            artists_genres_map: Dictionary mapping artist names to genre lists
            n_clusters: Number of clusters to create (default: 25)
            random_state: Random seed for reproducibility
        """
        self.artists_genres_map = artists_genres_map
        self.n_clusters = n_clusters
        self.random_state = random_state
        
        # Build genre vectors and cluster artists
        self.artist_list = list(artists_genres_map.keys())
        self.mlb = None
        self.kmeans = None
        self.clusters = self._cluster_artists()
        
        # Tracking state
        self.presented_artists: Set[str] = set()
        self.cluster_likes = {i: 0 for i in range(n_clusters)}
        self.cluster_dislikes = {i: 0 for i in range(n_clusters)}
        self.cluster_presentation_count = {i: 0 for i in range(n_clusters)}
        self.feedback_count = 0
        
    def _cluster_artists(self) -> Dict[int, List[str]]:
        """
        Cluster artists based on genre similarity using K-Means.
        
        Returns:
            Dictionary mapping cluster IDs to lists of artist names
        """
        print(f"🔄 Clustering {len(self.artist_list)} artists into {self.n_clusters} clusters...")
        
        # Convert genres to binary vectors
        self.mlb = MultiLabelBinarizer()
        genre_vectors = self.mlb.fit_transform(self.artists_genres_map.values())
        
        print(f"   Created genre vectors with {len(self.mlb.classes_)} unique genres")
        
        # K-Means clustering
        self.kmeans = KMeans(
            n_clusters=self.n_clusters, 
            random_state=self.random_state,
            n_init=10
        )
        cluster_labels = self.kmeans.fit_predict(genre_vectors)
        
        # Build cluster -> artists mapping
        clusters = {i: [] for i in range(self.n_clusters)}
        for artist, cluster_id in zip(self.artist_list, cluster_labels):
            clusters[cluster_id].append(artist)
        
        print(f"✅ Clustering complete!")
        print(f"   Cluster sizes:")
        for i, artists in clusters.items():
            print(f"   Cluster {i:2d}: {len(artists):3d} artists")
        
        return clusters
    
    def get_phase(self) -> str:
        """
        Determine current sampling phase based on feedback count.
        
        Returns:
            Phase name: "exploration", "refinement", or "precision"
        """
        if self.feedback_count < 60:
            return "exploration"
        elif self.feedback_count < 120:
            return "refinement"
        else:
            return "precision"
    
    def sample_next_artist(self) -> Tuple[Optional[str], Optional[int], str]:
        """
        Sample the next artist to present to the user based on current phase.
        
        Returns:
            Tuple of (artist_name, cluster_id, phase)
            Returns (None, None, phase) if no more artists available
        """
        phase = self.get_phase()
        
        # Select cluster based on phase
        if phase == "exploration":
            cluster_id = self._select_exploration_cluster()
        elif phase == "refinement":
            cluster_id = self._select_refinement_cluster()
        else:
            cluster_id = self._select_precision_cluster()
        
        # Select artist from chosen cluster
        candidates = [
            a for a in self.clusters[cluster_id]
            if a not in self.presented_artists
        ]
        
        if not candidates:
            # Fallback: try other clusters
            for cid in range(self.n_clusters):
                candidates = [
                    a for a in self.clusters[cid]
                    if a not in self.presented_artists
                ]
                if candidates:
                    cluster_id = cid
                    break
        
        if not candidates:
            return None, None, phase
        
        # Random selection from candidates
        artist = np.random.choice(candidates)
        self.presented_artists.add(artist)
        self.cluster_presentation_count[cluster_id] += 1
        
        return artist, cluster_id, phase
    
    def _select_exploration_cluster(self) -> int:
        """
        Select cluster for exploration phase (uniform coverage).
        
        Strategy: Select from least-presented clusters to ensure wide coverage.
        
        Returns:
            Selected cluster ID
        """
        # Find clusters with minimum presentation count
        min_count = min(self.cluster_presentation_count.values())
        candidate_clusters = [
            cid for cid, cnt in self.cluster_presentation_count.items()
            if cnt == min_count and len([a for a in self.clusters[cid] 
                                        if a not in self.presented_artists]) > 0
        ]
        
        if not candidate_clusters:
            # Fallback: any cluster with available artists
            candidate_clusters = [
                cid for cid in range(self.n_clusters)
                if len([a for a in self.clusters[cid] 
                       if a not in self.presented_artists]) > 0
            ]
        
        return np.random.choice(candidate_clusters) if candidate_clusters else 0
    
    def _select_refinement_cluster(self) -> int:
        """
        Select cluster for refinement phase (focus on liked clusters + exploration).
        
        Strategy: 70% exploitation (top-5 clusters), 30% exploration
        
        Returns:
            Selected cluster ID
        """
        # Calculate cluster preference scores
        cluster_scores = {}
        for cid in range(self.n_clusters):
            likes = self.cluster_likes[cid]
            dislikes = self.cluster_dislikes[cid]
            total = likes + dislikes
            
            if total == 0:
                # No feedback yet for this cluster
                score = 0.5  # Neutral score
            else:
                score = likes / total
            
            # Only include clusters with available artists
            available_count = len([
                a for a in self.clusters[cid]
                if a not in self.presented_artists
            ])
            
            if available_count > 0:
                cluster_scores[cid] = score
        
        if not cluster_scores:
            return 0
        
        # 70% exploitation (top clusters), 30% exploration
        if np.random.random() < 0.7:
            # Select from top 5 clusters
            top_clusters = sorted(
                cluster_scores.items(), 
                key=lambda x: x[1], 
                reverse=True
            )[:5]
            
            if top_clusters:
                return np.random.choice([cid for cid, _ in top_clusters])
        
        # 30% exploration: random cluster
        return np.random.choice(list(cluster_scores.keys()))
    
    def _select_precision_cluster(self) -> int:
        """
        Select cluster for precision phase (top-3 clusters with weighted selection).
        
        Strategy: Focus on top-3 liked clusters with weighted random selection
        
        Returns:
            Selected cluster ID
        """
        cluster_scores = {}
        for cid in range(self.n_clusters):
            likes = self.cluster_likes[cid]
            dislikes = self.cluster_dislikes[cid]
            total = likes + dislikes
            
            if total == 0:
                score = 0.0  # Ignore clusters without feedback in precision phase
            else:
                score = likes / total
            
            # Only include clusters with available artists
            available_count = len([
                a for a in self.clusters[cid]
                if a not in self.presented_artists
            ])
            
            if available_count > 0 and score > 0:
                cluster_scores[cid] = score
        
        if not cluster_scores:
            # Fallback: any cluster with available artists
            for cid in range(self.n_clusters):
                if len([a for a in self.clusters[cid] 
                       if a not in self.presented_artists]) > 0:
                    return cid
            return 0
        
        # Select from top 3 clusters
        top_clusters = sorted(
            cluster_scores.items(), 
            key=lambda x: x[1], 
            reverse=True
        )[:3]
        
        if not top_clusters:
            return 0
        
        # Weighted random selection (higher score = higher probability)
        cluster_ids = [cid for cid, _ in top_clusters]
        weights = np.array([score for _, score in top_clusters])
        
        # Normalize weights
        if weights.sum() > 0:
            weights = weights / weights.sum()
        else:
            weights = np.ones(len(weights)) / len(weights)
        
        return np.random.choice(cluster_ids, p=weights)
    
    def update_feedback(self, artist: str, action: str) -> None:
        """
        Update cluster preferences based on user feedback.
        
        Args:
            artist: Name of the artist that was rated
            action: User action, either "LIKE" or "DISLIKE"
        """
        self.feedback_count += 1
        
        # Find cluster of this artist
        for cid, artists in self.clusters.items():
            if artist in artists:
                if action.upper() == "LIKE":
                    self.cluster_likes[cid] += 1
                elif action.upper() == "DISLIKE":
                    self.cluster_dislikes[cid] += 1
                break
    
    def get_stats(self) -> Dict:
        """
        Get comprehensive statistics about sampling progress.
        
        Returns:
            Dictionary with coverage and preference statistics
        """
        # Count presented clusters
        presented_clusters = set()
        for artist in self.presented_artists:
            for cid, artists in self.clusters.items():
                if artist in artists:
                    presented_clusters.add(cid)
                    break
        
        # Count presented genres
        presented_genres = set()
        for artist in self.presented_artists:
            presented_genres.update(self.artists_genres_map.get(artist, []))
        
        # Count liked/disliked artists
        total_likes = sum(self.cluster_likes.values())
        total_dislikes = sum(self.cluster_dislikes.values())
        
        # Calculate cluster preference distribution
        cluster_preferences = []
        for cid in range(self.n_clusters):
            likes = self.cluster_likes[cid]
            dislikes = self.cluster_dislikes[cid]
            total = likes + dislikes
            
            if total > 0:
                preference_score = likes / total
                cluster_preferences.append({
                    "cluster_id": cid,
                    "likes": likes,
                    "dislikes": dislikes,
                    "total": total,
                    "preference_score": preference_score,
                    "size": len(self.clusters[cid])
                })
        
        # Sort by preference score
        cluster_preferences.sort(key=lambda x: x["preference_score"], reverse=True)
        
        return {
            "total_feedbacks": self.feedback_count,
            "artists_presented": len(self.presented_artists),
            "clusters_covered": len(presented_clusters),
            "clusters_total": self.n_clusters,
            "cluster_coverage_percentage": len(presented_clusters) / self.n_clusters * 100,
            "genres_covered": len(presented_genres),
            "genres_total": len(self.mlb.classes_) if self.mlb else 0,
            "genre_coverage_percentage": len(presented_genres) / len(self.mlb.classes_) * 100 if self.mlb else 0,
            "total_likes": total_likes,
            "total_dislikes": total_dislikes,
            "like_rate": total_likes / (total_likes + total_dislikes) * 100 if (total_likes + total_dislikes) > 0 else 0,
            "current_phase": self.get_phase(),
            "top_clusters": cluster_preferences[:5]
        }
    
    def save_state(self, filepath: str) -> None:
        """
        Save sampler state to disk for persistence.
        
        Args:
            filepath: Path to save the state file
        """
        state = {
            "artists_genres_map": self.artists_genres_map,
            "n_clusters": self.n_clusters,
            "random_state": self.random_state,
            "presented_artists": list(self.presented_artists),
            "cluster_likes": self.cluster_likes,
            "cluster_dislikes": self.cluster_dislikes,
            "cluster_presentation_count": self.cluster_presentation_count,
            "feedback_count": self.feedback_count,
            "mlb": self.mlb,
            "kmeans": self.kmeans,
            "clusters": self.clusters
        }
        
        with open(filepath, 'wb') as f:
            pickle.dump(state, f)
        
        print(f"✅ State saved to {filepath}")
    
    @classmethod
    def load_state(cls, filepath: str) -> 'ClusterBasedSampler':
        """
        Load sampler state from disk.
        
        Args:
            filepath: Path to the state file
            
        Returns:
            Loaded ClusterBasedSampler instance
        """
        with open(filepath, 'rb') as f:
            state = pickle.load(f)
        
        # Create instance
        sampler = cls(
            artists_genres_map=state["artists_genres_map"],
            n_clusters=state["n_clusters"],
            random_state=state["random_state"]
        )
        
        # Restore state
        sampler.presented_artists = set(state["presented_artists"])
        sampler.cluster_likes = state["cluster_likes"]
        sampler.cluster_dislikes = state["cluster_dislikes"]
        sampler.cluster_presentation_count = state["cluster_presentation_count"]
        sampler.feedback_count = state["feedback_count"]
        sampler.mlb = state["mlb"]
        sampler.kmeans = state["kmeans"]
        sampler.clusters = state["clusters"]
        
        print(f"✅ State loaded from {filepath}")
        return sampler


def load_artists_genres_from_json(filepath: str) -> Dict[str, List[str]]:
    """
    Load artist-genre mapping from JSON file.
    
    Args:
        filepath: Path to artists_genres.json file
        
    Returns:
        Dictionary mapping artist names to genre lists
    """
    with open(filepath, 'r', encoding='utf-8') as f:
        artists_genres = json.load(f)
    
    print(f"✅ Loaded {len(artists_genres)} artists from {filepath}")
    
    # Count total genres
    all_genres = set()
    for genres in artists_genres.values():
        all_genres.update(genres)
    
    print(f"   Total unique genres: {len(all_genres)}")
    
    return artists_genres


def main():
    """
    Example usage and testing of the ClusterBasedSampler.
    """
    print("=" * 70)
    print("Hybrid Clustering-Based Artist Sampling")
    print("=" * 70)
    print()
    
    # Load artist-genre data
    data_path = Path(__file__).parent.parent / "web-scraper" / "artists_genres.json"
    artists_genres_map = load_artists_genres_from_json(str(data_path))
    
    print()
    
    # Initialize sampler
    sampler = ClusterBasedSampler(
        artists_genres_map=artists_genres_map,
        n_clusters=25,
        random_state=42
    )
    
    print()
    print("=" * 70)
    print("Starting Onboarding Simulation")
    print("=" * 70)
    print()
    
    # Simulate onboarding process
    for i in range(200):
        # Get next artist
        artist, cluster_id, phase = sampler.sample_next_artist()
        
        if artist is None:
            print("❌ No more artists available!")
            break
        
        # Display artist info
        genres = artists_genres_map.get(artist, [])
        print(f"[{i+1}/200] Phase: {phase:12s} | Cluster: {cluster_id:2d} | Artist: {artist}")
        print(f"         Genres: {', '.join(genres[:3])}{'...' if len(genres) > 3 else ''}")
        
        # Simulate user feedback (replace with actual user input in production)
        # For demo: Like artists from odd-numbered clusters, dislike even-numbered
        action = "LIKE" if cluster_id % 2 == 1 else "DISLIKE"
        
        # In production, get real user feedback:
        # action = input("         Rate (LIKE/DISLIKE): ").strip().upper()
        
        # Update sampler
        sampler.update_feedback(artist, action)
        
        # Show stats every 40 feedbacks
        if (i + 1) % 40 == 0:
            stats = sampler.get_stats()
            print()
            print(f"📊 Stats after {stats['total_feedbacks']} feedbacks:")
            print(f"   Phase: {stats['current_phase']}")
            print(f"   Clusters: {stats['clusters_covered']}/{stats['clusters_total']} ({stats['cluster_coverage_percentage']:.1f}%)")
            print(f"   Genres: {stats['genres_covered']}/{stats['genres_total']} ({stats['genre_coverage_percentage']:.1f}%)")
            print(f"   Likes: {stats['total_likes']} | Dislikes: {stats['total_dislikes']} | Rate: {stats['like_rate']:.1f}%")
            
            if stats['top_clusters']:
                print(f"   Top 3 Clusters:")
                for cluster_info in stats['top_clusters'][:3]:
                    print(f"      Cluster {cluster_info['cluster_id']}: {cluster_info['preference_score']:.2f} "
                          f"({cluster_info['likes']}L / {cluster_info['dislikes']}D)")
            print()
    
    # Final stats
    print()
    print("=" * 70)
    print("Final Results")
    print("=" * 70)
    final_stats = sampler.get_stats()
    print(f"Total Feedbacks: {final_stats['total_feedbacks']}")
    print(f"Artists Presented: {final_stats['artists_presented']}")
    print(f"Clusters Covered: {final_stats['clusters_covered']}/{final_stats['clusters_total']} ({final_stats['cluster_coverage_percentage']:.1f}%)")
    print(f"Genres Covered: {final_stats['genres_covered']}/{final_stats['genres_total']} ({final_stats['genre_coverage_percentage']:.1f}%)")
    print(f"Like Rate: {final_stats['like_rate']:.1f}%")
    print()
    
    if final_stats['top_clusters']:
        print("Top 5 Preferred Clusters:")
        for cluster_info in final_stats['top_clusters']:
            print(f"  Cluster {cluster_info['cluster_id']:2d}: Score {cluster_info['preference_score']:.3f} "
                  f"({cluster_info['likes']:2d}L / {cluster_info['dislikes']:2d}D) | "
                  f"Size: {cluster_info['size']} artists")
    
    print()
    print("✅ Onboarding complete!")


if __name__ == "__main__":
    main()
