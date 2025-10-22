#!/usr/bin/env python3
"""
Find duplicate artists in artists.json based on artist name.
"""

import json
import os
from collections import defaultdict

def find_duplicates():
    """Find and display duplicate artists by name."""
    script_dir = os.path.dirname(os.path.abspath(__file__))
    artists_path = os.path.join(script_dir, "artists.json")

    # Load artists
    try:
        with open(artists_path, 'r', encoding='utf-8') as f:
            artists = json.load(f)
    except FileNotFoundError:
        print(f"ERROR: {artists_path} not found")
        return
    except Exception as e:
        print(f"ERROR loading artists.json: {e}")
        return

    print(f"Total artists: {len(artists)}\n")

    # Group by name
    name_groups = defaultdict(list)
    for artist in artists:
        name = artist.get('name', '').strip()
        if name:
            name_groups[name].append(artist)

    # Find duplicates
    duplicates = {name: artists_list for name, artists_list in name_groups.items() if len(artists_list) > 1}

    if not duplicates:
        print("✓ No duplicates found!")
        return

    # Display results
    print(f"Found {len(duplicates)} duplicate artist names:\n")
    print(f"{'='*80}")

    total_duplicate_entries = 0
    for name, artists_list in sorted(duplicates.items()):
        duplicate_count = len(artists_list) - 1
        total_duplicate_entries += duplicate_count

        print(f"\n'{name}' ({len(artists_list)} entries):")
        for artist in artists_list:
            print(f"  - ID: {artist.get('id')}, URL: {artist.get('url')}")

    print(f"\n{'='*80}")
    print(f"Summary:")
    print(f"  Unique names with duplicates: {len(duplicates)}")
    print(f"  Total duplicate entries: {total_duplicate_entries}")
    print(f"  Artists after deduplication: {len(artists) - total_duplicate_entries}")

if __name__ == "__main__":
    find_duplicates()
