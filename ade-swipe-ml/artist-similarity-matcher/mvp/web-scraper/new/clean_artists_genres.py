#!/usr/bin/env python3
"""
Clean artists_genres.json by keeping only artists that exist in artists_with_spotify_final.json
"""
import json
import shutil
from pathlib import Path


def main():
    script_dir = Path(__file__).parent

    # File paths
    spotify_file = script_dir / "artists_with_spotify_final.json"
    genres_file = script_dir / "artists_genres.json"
    backup_file = script_dir / "artists_genres_backup.json"

    # Load artists_with_spotify_final.json
    print(f"Loading {spotify_file.name}...")
    with open(spotify_file, 'r', encoding='utf-8') as f:
        spotify_artists = json.load(f)

    # Extract all valid spotify_name values
    valid_names = {artist['spotify_name'] for artist in spotify_artists}
    print(f"Found {len(valid_names)} valid artist names from Spotify data")

    # Load artists_genres.json
    print(f"\nLoading {genres_file.name}...")
    with open(genres_file, 'r', encoding='utf-8') as f:
        artists_genres = json.load(f)

    total_before = len(artists_genres)
    print(f"Total artists in genres file: {total_before}")

    # Create backup
    print(f"\nCreating backup: {backup_file.name}")
    shutil.copy2(genres_file, backup_file)

    # Filter artists_genres to keep only valid names
    cleaned_genres = {
        name: genres
        for name, genres in artists_genres.items()
        if name in valid_names
    }

    total_after = len(cleaned_genres)
    removed = total_before - total_after

    # Save cleaned data
    print(f"\nSaving cleaned data to {genres_file.name}...")
    with open(genres_file, 'w', encoding='utf-8') as f:
        json.dump(cleaned_genres, f, ensure_ascii=False, indent=2)

    # Print statistics
    print("\n" + "="*50)
    print("CLEANUP COMPLETE")
    print("="*50)
    print(f"Artists before: {total_before}")
    print(f"Artists after:  {total_after}")
    print(f"Artists removed: {removed}")
    print(f"Backup saved to: {backup_file.name}")
    print("="*50)


if __name__ == "__main__":
    main()
