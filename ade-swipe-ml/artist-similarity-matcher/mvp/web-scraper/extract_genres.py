#!/usr/bin/env python3
"""
Script to extract all unique genres from artists_with_spotify_all.json
and write them to genres.json
"""

import json
from pathlib import Path
from typing import Set

def extract_genres(input_file: str, output_file: str) -> None:
    """
    Extract all unique genres from the artists data and write to genres.json
    
    Args:
        input_file: Path to artists_with_spotify_all.json
        output_file: Path to genres.json output file
    """
    # Read the artists data
    print(f"Reading artists data from {input_file}...")
    with open(input_file, 'r', encoding='utf-8') as f:
        artists = json.load(f)
    
    # Extract unique genres
    genres: Set[str] = set()
    artist_count = 0
    genres_count = 0
    
    for artist in artists:
        artist_count += 1
        if 'genres' in artist and artist['genres']:
            for genre in artist['genres']:
                genres.add(genre)
                genres_count += 1
    
    # Convert to sorted list for better readability
    genres_list = sorted(list(genres))
    
    # Write to output file
    print(f"Writing {len(genres_list)} unique genres to {output_file}...")
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(genres_list, f, indent=2, ensure_ascii=False)
    
    # Print statistics
    print(f"\n✓ Successfully extracted genres!")
    print(f"  - Total artists processed: {artist_count}")
    print(f"  - Total genre occurrences: {genres_count}")
    print(f"  - Unique genres found: {len(genres_list)}")
    print(f"  - Output written to: {output_file}")
    
    # Print first 20 genres as preview
    if genres_list:
        print(f"\nFirst 20 genres (alphabetically):")
        for i, genre in enumerate(genres_list[:20], 1):
            print(f"  {i}. {genre}")

if __name__ == "__main__":
    # Set file paths
    script_dir = Path(__file__).parent
    input_file = script_dir / "artists_with_spotify_all.json"
    output_file = script_dir / "genres.json"
    
    # Extract and write genres
    extract_genres(str(input_file), str(output_file))
