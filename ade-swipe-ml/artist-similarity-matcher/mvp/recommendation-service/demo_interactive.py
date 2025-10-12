#!/usr/bin/env python3
"""
Interactive Demo for Hybrid Clustering-Based Artist Sampler

This script allows you to manually test the sampler with real user feedback.
Perfect for demonstrating the system to stakeholders or testing the UX flow.
"""

import sys
from pathlib import Path
import json

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent))

from artist_sampler import ClusterBasedSampler, load_artists_genres_from_json


def clear_screen():
    """Clear the terminal screen."""
    import os
    os.system('clear' if os.name != 'nt' else 'cls')


def print_header(feedback_count, phase):
    """Print the header with progress bar."""
    progress = int((feedback_count / 200) * 50)
    bar = "█" * progress + "░" * (50 - progress)
    
    print("\n" + "=" * 70)
    print(f"🎵  ADE Festival - Artist Discovery Onboarding  🎵")
    print("=" * 70)
    print(f"\nProgress: [{bar}] {feedback_count}/200")
    print(f"Phase: {phase.upper()}")
    print()


def print_artist_card(artist, genres, cluster_id):
    """Print artist information card."""
    print("┌" + "─" * 68 + "┐")
    print(f"│  🎧  {artist:58s}  │")
    print("├" + "─" * 68 + "┤")
    
    # Format genres
    genre_str = ", ".join(genres[:5])
    if len(genres) > 5:
        genre_str += f" + {len(genres) - 5} more"
    
    # Wrap long genre strings
    if len(genre_str) > 64:
        genre_str = genre_str[:61] + "..."
    
    print(f"│  🎼  Genres: {genre_str:53s}  │")
    print(f"│  📊  Cluster: {cluster_id:2d}                                                 │")
    print("└" + "─" * 68 + "┘")


def print_stats(stats):
    """Print current statistics."""
    print("\n" + "─" * 70)
    print("📊 YOUR DISCOVERY STATS")
    print("─" * 70)
    print(f"✨ Genres discovered:   {stats['genres_covered']}/{stats['genres_total']} "
          f"({stats['genre_coverage_percentage']:.1f}%)")
    print(f"🎯 Clusters explored:   {stats['clusters_covered']}/{stats['clusters_total']} "
          f"({stats['cluster_coverage_percentage']:.1f}%)")
    print(f"💚 Like rate:           {stats['like_rate']:.1f}%")
    
    if stats['top_clusters']:
        print(f"\n🏆 Your favorite genres (top 3 clusters):")
        for i, cluster in enumerate(stats['top_clusters'][:3], 1):
            print(f"   {i}. Cluster {cluster['cluster_id']:2d}: "
                  f"{cluster['preference_score']:.0%} liked "
                  f"({cluster['likes']} 👍 / {cluster['dislikes']} 👎)")


def get_user_input():
    """Get user feedback with nice formatting."""
    print("\n" + "─" * 70)
    print("💭 How do you feel about this artist?")
    print("─" * 70)
    print("   [L] 👍  I LIKE this!")
    print("   [D] 👎  Not for me")
    print("   [S] 📊  Show stats")
    print("   [Q] 🚪  Quit")
    print()
    
    while True:
        choice = input("Your choice: ").strip().upper()
        
        if choice in ['L', 'LIKE', '1']:
            return 'LIKE'
        elif choice in ['D', 'DISLIKE', '2']:
            return 'DISLIKE'
        elif choice in ['S', 'STATS']:
            return 'STATS'
        elif choice in ['Q', 'QUIT', 'EXIT']:
            return 'QUIT'
        else:
            print("⚠️  Please enter L (like), D (dislike), S (stats), or Q (quit)")


def run_interactive_demo():
    """Run the interactive demo."""
    # Load data
    print("Loading artist data...")
    data_path = Path(__file__).parent.parent / "web-scraper" / "artists_genres.json"
    
    if not data_path.exists():
        print(f"❌ Error: Could not find {data_path}")
        print("   Make sure you're running this from the recommendation-service directory")
        return
    
    artists_genres_map = load_artists_genres_from_json(str(data_path))
    
    print(f"✅ Loaded {len(artists_genres_map)} artists")
    print()
    
    # Initialize sampler
    print("Initializing sampler...")
    sampler = ClusterBasedSampler(
        artists_genres_map=artists_genres_map,
        n_clusters=25,
        random_state=42
    )
    print("✅ Ready!\n")
    
    input("Press ENTER to start onboarding... ")
    
    # Main loop
    while sampler.feedback_count < 200:
        # Get next artist
        artist, cluster_id, phase = sampler.sample_next_artist()
        
        if artist is None:
            print("\n❌ No more artists available!")
            break
        
        # Get artist info
        genres = artists_genres_map.get(artist, [])
        
        # Display
        clear_screen()
        print_header(sampler.feedback_count, phase)
        print_artist_card(artist, genres, cluster_id)
        
        # Get feedback
        action = get_user_input()
        
        if action == 'QUIT':
            print("\n👋 Thanks for trying the demo!")
            break
        elif action == 'STATS':
            clear_screen()
            stats = sampler.get_stats()
            print_header(sampler.feedback_count, phase)
            print_stats(stats)
            input("\n\nPress ENTER to continue... ")
            continue
        
        # Update sampler
        sampler.update_feedback(artist, action)
        
        # Show milestone stats
        if sampler.feedback_count % 40 == 0:
            clear_screen()
            print_header(sampler.feedback_count, phase)
            print("\n🎉 Milestone reached!\n")
            stats = sampler.get_stats()
            print_stats(stats)
            input("\n\nPress ENTER to continue... ")
    
    # Final stats
    clear_screen()
    print("\n" + "=" * 70)
    print("🎉  ONBOARDING COMPLETE!  🎉")
    print("=" * 70)
    
    final_stats = sampler.get_stats()
    print_stats(final_stats)
    
    print("\n" + "─" * 70)
    print("🎵 You're now ready to get personalized recommendations!")
    print("─" * 70)
    print("\nBased on your preferences, we can recommend artists from your")
    print("favorite genres and discover new artists similar to what you liked.")
    print()


def main():
    """Main entry point."""
    try:
        run_interactive_demo()
    except KeyboardInterrupt:
        print("\n\n👋 Demo interrupted. Goodbye!")
    except Exception as e:
        print(f"\n\n❌ Error: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    main()
