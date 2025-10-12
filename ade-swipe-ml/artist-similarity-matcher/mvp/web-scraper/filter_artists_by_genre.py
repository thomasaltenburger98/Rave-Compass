#!/usr/bin/env python3
"""
Script to filter out artists with specific genres from artists_with_spotify_all.json
"""

import json
from pathlib import Path

# Genres to exclude
EXCLUDED_GENRES = {
    # Hip Hop variants
    "afro r&b",
    "arabic hip hop",
    "brazilian hip hop",
    "chinese hip hop",
    "desi hip hop",
    "french rap",
    "german hip hop",
    "hindi hip hop",
    "italian trap",
    "latin hip hop",
    "norwegian hip hop",
    "pinoy hip hop",
    "portuguese hip hop",
    "punjabi hip hop",
    "southern hip hop",
    "underground hip hop",
    "uk r&b",
    "alté",
    "cloud rap",
    "trap",
    "trap funk",
    "afrobeat",
    "afrobeats",
    
    # Jazz/Soul variants
    "acid jazz",
    "classic soul",
    "funk",
    "neo soul",
    "nu jazz",
    "jazz fusion",
    "jazz funk",
    "jazz house",
    
    # Classical/Christian
    "classical piano",
    "christian rock",
    "christian alternative rock",
    "christian",
    "ccm",
    "neoclassical",
    
    # Latin/African/Regional
    "bachata",
    "salsa",
    "mambo",
    "forró",
    "reggaeton chileno",
    "reggaeton mexa",
    "coupé décalé",
    "zouk",
    "kizomba",
    "kuduro",
    "bongo flava",
    "rumba congolaise",
    "ndombolo",
    "sertanejo",
    "guaracha",
    "afropiano",
    "brega",
    "manele",
    "piseiro",
    "tecnobrega",
    
    # Asian Pop
    "chinese pop",
    "j-pop",
    "k-pop",
    "thai rock",
    "indonesian pop",
    "egyptian pop",
    
    # European Traditional
    "german schlager",
    "dansband",
    "hollands",
    "variété française",
    
    # Other
    "anime",
    "new age",
    "traditional country",
    "traditional music",
    "motown",
    "gospel",
    
    # Additional Pop variants
    "brazilian pop",
    "turkish pop",
    "haryanvi pop",
    
    # Additional Regional
    "tejano",
    "maluku",
    "taiwanese indie",
    "german indie",
    "german indie pop",
    "french indie pop",
    "nederpop",
    
    # Reggae variants
    "reggae",
    "roots reggae",
    "nz reggae",
    "ragga",
    "spanish-language reggae",
    "soca",
    
    # More Regional
    "son jarocho",
    "sholawat",
    "mizrahi",
    "gnawa",
    "schlager",
    "schlagerparty",
    "rally house",
    "power pop",
}


def has_excluded_genre(artist_genres):
    """Check if any of the artist's genres are in the exclusion list"""
    if not artist_genres:
        return False
    
    # Convert artist genres to lowercase for case-insensitive comparison
    artist_genres_lower = [genre.lower() for genre in artist_genres]
    
    # Check if any excluded genre is present
    for genre in artist_genres_lower:
        if genre in EXCLUDED_GENRES:
            return True
    
    return False


def filter_artists(input_file, output_file):
    """Filter artists and save to new file"""
    
    # Read the input file
    print(f"Reading from: {input_file}")
    with open(input_file, 'r', encoding='utf-8') as f:
        artists = json.load(f)
    
    initial_count = len(artists)
    print(f"Initial artist count: {initial_count}")
    
    # Filter artists
    filtered_artists = []
    excluded_artists = []
    
    for artist in artists:
        artist_genres = artist.get('genres', [])
        
        if has_excluded_genre(artist_genres):
            excluded_artists.append({
                'name': artist.get('name', 'Unknown'),
                'genres': artist_genres
            })
        else:
            filtered_artists.append(artist)
    
    final_count = len(filtered_artists)
    excluded_count = len(excluded_artists)
    
    print(f"\nFiltering complete:")
    print(f"  Remaining artists: {final_count}")
    print(f"  Excluded artists: {excluded_count}")
    print(f"  Reduction: {excluded_count / initial_count * 100:.1f}%")
    
    # Show some examples of excluded artists
    if excluded_artists:
        print(f"\nExample excluded artists (first 10):")
        for artist in excluded_artists[:10]:
            print(f"  - {artist['name']}: {', '.join(artist['genres'])}")
    
    # Save filtered artists to output file
    print(f"\nSaving filtered artists to: {output_file}")
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(filtered_artists, f, indent=2, ensure_ascii=False)
    
    # Also save excluded artists for reference
    excluded_file = str(output_file).replace('.json', '_excluded.json')
    print(f"Saving excluded artists to: {excluded_file}")
    with open(excluded_file, 'w', encoding='utf-8') as f:
        json.dump(excluded_artists, f, indent=2, ensure_ascii=False)
    
    print("\nDone!")


def main():
    # File paths
    script_dir = Path(__file__).parent
    input_file = script_dir / "artists_with_spotify_all.json"
    output_file = script_dir / "artists_with_spotify_all_filtered.json"
    
    # Check if input file exists
    if not input_file.exists():
        print(f"Error: Input file not found: {input_file}")
        return
    
    # Filter artists
    filter_artists(input_file, output_file)


if __name__ == "__main__":
    main()
