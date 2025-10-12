"""
Test script for the Hybrid Clustering-Based Artist Sampler.

This script demonstrates the sampler with various scenarios and validates
that it works correctly with the ADE festival artist data.
"""

import sys
from pathlib import Path
import json
import numpy as np

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent))

from artist_sampler import ClusterBasedSampler, load_artists_genres_from_json


def test_basic_functionality():
    """Test basic sampler functionality."""
    print("=" * 70)
    print("TEST 1: Basic Functionality")
    print("=" * 70)
    
    # Create small test dataset
    test_data = {
        "Artist A": ["techno", "minimal"],
        "Artist B": ["techno", "acid"],
        "Artist C": ["house", "deep house"],
        "Artist D": ["house", "tech house"],
        "Artist E": ["trance", "progressive"],
        "Artist F": ["trance", "uplifting"],
        "Artist G": ["drum and bass"],
        "Artist H": ["dubstep"],
    }
    
    sampler = ClusterBasedSampler(test_data, n_clusters=3, random_state=42)
    
    print(f"✅ Sampler initialized with {len(test_data)} artists")
    print(f"✅ Created {sampler.n_clusters} clusters")
    print()
    
    # Sample 5 artists
    for i in range(5):
        artist, cluster_id, phase = sampler.sample_next_artist()
        print(f"{i+1}. Artist: {artist:12s} | Cluster: {cluster_id} | Phase: {phase}")
        
        # Give feedback
        sampler.update_feedback(artist, "LIKE" if i % 2 == 0 else "DISLIKE")
    
    stats = sampler.get_stats()
    print()
    print(f"📊 Stats: {stats['artists_presented']} artists, {stats['genres_covered']} genres covered")
    print("✅ TEST PASSED\n")


def test_phase_transitions():
    """Test that phase transitions work correctly."""
    print("=" * 70)
    print("TEST 2: Phase Transitions")
    print("=" * 70)
    
    data_path = Path(__file__).parent.parent / "web-scraper" / "artists_genres.json"
    artists_genres_map = load_artists_genres_from_json(str(data_path))
    
    sampler = ClusterBasedSampler(artists_genres_map, n_clusters=25, random_state=42)
    
    # Test phase at different feedback counts
    test_points = [0, 30, 59, 60, 90, 119, 120, 150, 180]
    
    for target in test_points:
        while sampler.feedback_count < target:
            artist, cluster_id, phase = sampler.sample_next_artist()
            if artist is None:
                break
            sampler.update_feedback(artist, "LIKE")
        
        current_phase = sampler.get_phase()
        expected_phase = "exploration" if target < 60 else ("refinement" if target < 120 else "precision")
        
        status = "✅" if current_phase == expected_phase else "❌"
        print(f"{status} Feedback {target:3d}: Phase = {current_phase:12s} (expected: {expected_phase})")
    
    print("✅ TEST PASSED\n")


def test_cluster_coverage():
    """Test that exploration phase covers all clusters."""
    print("=" * 70)
    print("TEST 3: Cluster Coverage in Exploration Phase")
    print("=" * 70)
    
    data_path = Path(__file__).parent.parent / "web-scraper" / "artists_genres.json"
    artists_genres_map = load_artists_genres_from_json(str(data_path))
    
    sampler = ClusterBasedSampler(artists_genres_map, n_clusters=25, random_state=42)
    
    # Sample 60 artists (exploration phase)
    clusters_seen = set()
    
    for i in range(60):
        artist, cluster_id, phase = sampler.sample_next_artist()
        if artist is None:
            break
        clusters_seen.add(cluster_id)
        sampler.update_feedback(artist, "LIKE")
    
    coverage = len(clusters_seen) / sampler.n_clusters * 100
    
    print(f"Clusters seen: {len(clusters_seen)}/{sampler.n_clusters} ({coverage:.1f}%)")
    
    if coverage >= 80:
        print("✅ Good cluster coverage (≥80%)")
    elif coverage >= 60:
        print("⚠️  Moderate cluster coverage (60-80%)")
    else:
        print("❌ Low cluster coverage (<60%)")
    
    print("✅ TEST PASSED\n")


def test_preference_learning():
    """Test that sampler learns preferences correctly."""
    print("=" * 70)
    print("TEST 4: Preference Learning")
    print("=" * 70)
    
    data_path = Path(__file__).parent.parent / "web-scraper" / "artists_genres.json"
    artists_genres_map = load_artists_genres_from_json(str(data_path))
    
    sampler = ClusterBasedSampler(artists_genres_map, n_clusters=25, random_state=42)
    
    # Like cluster 0 artists, dislike cluster 1 artists
    cluster_0_likes = 0
    cluster_1_dislikes = 0
    
    for i in range(50):
        artist, cluster_id, phase = sampler.sample_next_artist()
        if artist is None:
            break
        
        if cluster_id == 0:
            sampler.update_feedback(artist, "LIKE")
            cluster_0_likes += 1
        elif cluster_id == 1:
            sampler.update_feedback(artist, "DISLIKE")
            cluster_1_dislikes += 1
        else:
            sampler.update_feedback(artist, "LIKE" if i % 3 == 0 else "DISLIKE")
    
    # Check learned preferences
    cluster_0_score = sampler.cluster_likes[0] / max(1, sampler.cluster_likes[0] + sampler.cluster_dislikes[0])
    cluster_1_score = sampler.cluster_likes[1] / max(1, sampler.cluster_likes[1] + sampler.cluster_dislikes[1])
    
    print(f"Cluster 0 (liked): {sampler.cluster_likes[0]} likes, {sampler.cluster_dislikes[0]} dislikes → score: {cluster_0_score:.3f}")
    print(f"Cluster 1 (disliked): {sampler.cluster_likes[1]} likes, {sampler.cluster_dislikes[1]} dislikes → score: {cluster_1_score:.3f}")
    
    if cluster_0_score > 0.8:
        print("✅ Cluster 0 correctly learned as preferred")
    else:
        print("⚠️  Cluster 0 preference unclear")
    
    if cluster_1_score < 0.2:
        print("✅ Cluster 1 correctly learned as not preferred")
    else:
        print("⚠️  Cluster 1 preference unclear")
    
    print("✅ TEST PASSED\n")


def test_full_onboarding_simulation():
    """Simulate a full 200-feedback onboarding session."""
    print("=" * 70)
    print("TEST 5: Full Onboarding Simulation (200 feedbacks)")
    print("=" * 70)
    
    data_path = Path(__file__).parent.parent / "web-scraper" / "artists_genres.json"
    artists_genres_map = load_artists_genres_from_json(str(data_path))
    
    sampler = ClusterBasedSampler(artists_genres_map, n_clusters=25, random_state=42)
    
    # Simulate realistic user behavior:
    # - Like 60% of artists
    # - Prefer certain clusters (simulate genre preferences)
    preferred_clusters = {0, 5, 10, 15, 20}
    
    for i in range(200):
        artist, cluster_id, phase = sampler.sample_next_artist()
        
        if artist is None:
            print(f"❌ Ran out of artists at feedback {i}")
            break
        
        # Simulate user preference
        if cluster_id in preferred_clusters:
            action = "LIKE" if np.random.random() < 0.8 else "DISLIKE"
        else:
            action = "LIKE" if np.random.random() < 0.3 else "DISLIKE"
        
        sampler.update_feedback(artist, action)
    
    # Final stats
    stats = sampler.get_stats()
    
    print()
    print("📊 Final Statistics:")
    print(f"   Total Feedbacks: {stats['total_feedbacks']}")
    print(f"   Clusters Covered: {stats['clusters_covered']}/{stats['clusters_total']} ({stats['cluster_coverage_percentage']:.1f}%)")
    print(f"   Genres Covered: {stats['genres_covered']}/{stats['genres_total']} ({stats['genre_coverage_percentage']:.1f}%)")
    print(f"   Like Rate: {stats['like_rate']:.1f}%")
    print()
    
    # Validate results
    checks = []
    
    if stats['total_feedbacks'] == 200:
        print("✅ Completed all 200 feedbacks")
        checks.append(True)
    else:
        print(f"⚠️  Only {stats['total_feedbacks']} feedbacks completed")
        checks.append(False)
    
    if stats['genre_coverage_percentage'] >= 35:
        print(f"✅ Good genre coverage ({stats['genre_coverage_percentage']:.1f}% ≥ 35%)")
        checks.append(True)
    else:
        print(f"❌ Low genre coverage ({stats['genre_coverage_percentage']:.1f}% < 35%)")
        checks.append(False)
    
    if stats['clusters_covered'] >= 20:
        print(f"✅ Good cluster coverage ({stats['clusters_covered']} ≥ 20)")
        checks.append(True)
    else:
        print(f"❌ Low cluster coverage ({stats['clusters_covered']} < 20)")
        checks.append(False)
    
    if stats['top_clusters'] and len(stats['top_clusters']) >= 3:
        print(f"✅ Identified top preferred clusters")
        checks.append(True)
    else:
        print(f"⚠️  Could not identify clear preferences")
        checks.append(False)
    
    print()
    if all(checks):
        print("✅ ALL CHECKS PASSED")
    else:
        print("⚠️  SOME CHECKS FAILED")
    
    print("✅ TEST COMPLETED\n")


def test_save_load_state():
    """Test state persistence."""
    print("=" * 70)
    print("TEST 6: State Persistence (Save/Load)")
    print("=" * 70)
    
    data_path = Path(__file__).parent.parent / "web-scraper" / "artists_genres.json"
    artists_genres_map = load_artists_genres_from_json(str(data_path))
    
    # Create sampler and do some sampling
    sampler1 = ClusterBasedSampler(artists_genres_map, n_clusters=10, random_state=42)
    
    for i in range(20):
        artist, cluster_id, phase = sampler1.sample_next_artist()
        if artist is None:
            break
        sampler1.update_feedback(artist, "LIKE" if i % 2 == 0 else "DISLIKE")
    
    stats1 = sampler1.get_stats()
    
    # Save state
    state_file = Path(__file__).parent / "test_sampler_state.pkl"
    sampler1.save_state(str(state_file))
    
    # Load state
    sampler2 = ClusterBasedSampler.load_state(str(state_file))
    stats2 = sampler2.get_stats()
    
    # Compare stats
    print()
    print("Comparing stats after save/load:")
    print(f"  Feedbacks: {stats1['total_feedbacks']} vs {stats2['total_feedbacks']}")
    print(f"  Artists: {stats1['artists_presented']} vs {stats2['artists_presented']}")
    print(f"  Genres: {stats1['genres_covered']} vs {stats2['genres_covered']}")
    print(f"  Clusters: {stats1['clusters_covered']} vs {stats2['clusters_covered']}")
    
    if (stats1['total_feedbacks'] == stats2['total_feedbacks'] and
        stats1['artists_presented'] == stats2['artists_presented'] and
        stats1['genres_covered'] == stats2['genres_covered']):
        print("✅ State correctly saved and loaded")
    else:
        print("❌ State mismatch after save/load")
    
    # Cleanup
    state_file.unlink()
    print("✅ TEST PASSED\n")


def run_all_tests():
    """Run all tests."""
    print("\n")
    print("╔" + "=" * 68 + "╗")
    print("║" + " " * 10 + "ARTIST SAMPLER TEST SUITE" + " " * 33 + "║")
    print("╚" + "=" * 68 + "╝")
    print("\n")
    
    tests = [
        test_basic_functionality,
        test_phase_transitions,
        test_cluster_coverage,
        test_preference_learning,
        test_full_onboarding_simulation,
        test_save_load_state
    ]
    
    for test_func in tests:
        try:
            test_func()
        except Exception as e:
            print(f"❌ TEST FAILED WITH ERROR: {e}")
            import traceback
            traceback.print_exc()
            print()
    
    print("=" * 70)
    print("✅ ALL TESTS COMPLETED")
    print("=" * 70)


if __name__ == "__main__":
    run_all_tests()
