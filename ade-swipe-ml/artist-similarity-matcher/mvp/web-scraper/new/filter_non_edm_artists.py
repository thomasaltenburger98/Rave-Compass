"""
Filter Non-EDM Artists
Entfernt alle Artists aus artists_with_spotify.json, die keine EDM-Artists sind.
Verwendet dieselbe is_edm_artist Logik wie der spotify_data_scraper.
"""

import json
from typing import List, Tuple, Set
from collections import Counter


def is_edm_artist(genres: List[str]) -> Tuple[bool, List[str]]:
    """
    Prüft ob ein Artist zur EDM/Electronic-Szene gehört.
    Verwendet Broad Electronic Scope mit Ausschlussliste für False Positives.

    Args:
        genres: Liste von Spotify-Genres

    Returns:
        Tuple (is_edm: bool, non_edm_genres: List[str])
    """
    # Broad electronic genre keywords (massiv erweitert)
    edm_keywords = {
        # Core EDM
        'techno', 'house', 'trance', 'dubstep', 'drum and bass', 'dnb',
        'electronic', 'electro', 'edm', 'dance', 'minimal', 'ambient',
        'idm', 'breakbeat', 'garage', 'hardstyle', 'hardcore', 'gabber',

        # House Subgenres
        'progressive house', 'deep house', 'tech house', 'bass house',
        'future house', 'tropical house', 'melodic house', 'organic house',
        'afro house', 'latin house', 'tribal house', 'funky house',
        'disco house', 'jazz house',

        # Techno Subgenres
        'melodic techno', 'hard techno', 'acid techno', 'minimal techno',
        'dub techno', 'industrial techno', 'hardcore techno',

        # Trance Subgenres
        'progressive trance', 'uplifting trance', 'psytrance', 'goa trance',

        # Bass Music
        'bass music', 'future bass', 'melodic bass', 'brazilian bass',
        'miami bass', 'riddim', 'dubstep', 'brostep', 'uk bass',

        # UK Electronic
        'uk funky', 'uk garage', '2-step', '3 step', 'grime', 'bassline',

        # Afro-Electronic
        'afro tech', 'afro house', 'amapiano', 'gqom', 'kuduro',
        'shatta', 'azonto', 'afrobeats', 'afrobeat', 'afropiano',
        'afroswing', 'bongo flava', 'bongo piano', 'singeli',
        'latin afrobeats', 'techengue',

        # EDM Big Room & Festival
        'big room', 'festival edm', 'mainstage', 'electro house',
        'progressive electro', 'complextro',

        # Latin Electronic
        'moombahton', 'moombahcore', 'reggaeton', 'neoperreo',
        'brazilian phonk', 'baile funk',

        # Experimental & Industrial
        'industrial', 'ebm', 'darkwave', 'cold wave', 'synthwave',
        'vaporwave', 'witch house', 'hyperpop', 'glitch', 'noise',
        'experimental electronic', 'leftfield', 'art pop electronic',

        # Chill & Downtempo
        'downtempo', 'chillwave', 'chillout', 'lofi', 'lo-fi beats',
        'trip hop', 'nu jazz', 'future jazz', 'organic downtempo',

        # Disco & Funk Electronic
        'nu disco', 'disco', 'french house', 'filter house',
        'electro funk', 'boogie', 'space disco', 'cosmic disco',

        # Indie Electronic
        'indie dance', 'indietronica', 'electroclash', 'new rave',
        'dance-punk', 'synthpop',

        # Bounce & Club
        'bounce', 'melbourne bounce', 'ghetto house', 'juke',
        'footwork', 'ballroom', 'ballroom vogue', 'club',

        # Misc Electronic
        'acid', 'rave', 'jungle', 'phonk', 'drift phonk',
        'tekno', 'electronica', 'glitch hop', 'neoclassical darkwave',
        'dub', 'reggae dub', 'steppers', 'uk dub'
    }

    # Exclusion list for false positives
    exclusions = {
        'dance pop', 'dance rock', 'dance punk', 'indie dance rock',
        'dance-punk', 'new wave pop', 'rock', 'pop', 'indie rock',
        'alternative rock', 'punk rock'
    }

    has_edm_genre = False
    non_edm_genres = []

    for genre in genres:
        genre_lower = genre.lower()
        is_edm_genre = False

        # Check if genre is in exclusion list
        if any(excl in genre_lower for excl in exclusions):
            non_edm_genres.append(genre)
            continue

        # Check if genre contains EDM keywords
        if any(keyword in genre_lower for keyword in edm_keywords):
            has_edm_genre = True
            is_edm_genre = True

        # Track non-EDM genres
        if not is_edm_genre:
            non_edm_genres.append(genre)

    return has_edm_genre, non_edm_genres


def filter_edm_artists(input_file: str, output_file: str):
    """
    Filtert artists_with_spotify.json und behält nur EDM-Artists.

    Args:
        input_file: Pfad zur Input-Datei (artists_with_spotify.json)
        output_file: Pfad zur Output-Datei (gefilterte Artists)
    """
    # Lade Artists
    with open(input_file, 'r', encoding='utf-8') as f:
        artists = json.load(f)

    print(f"Geladene Artists: {len(artists)}")

    # Filtere EDM-Artists
    edm_artists = []
    non_edm_artists = []
    all_non_edm_genres: Set[str] = set()

    for artist in artists:
        # Skip filtering for artists with selection_reason == "existing_url"
        selection_metadata = artist.get('selection_metadata', {})
        if selection_metadata.get('selection_reason') == 'existing_url':
            edm_artists.append(artist)
            continue

        genres = artist.get('genres', [])

        is_edm, non_edm_genres_found = is_edm_artist(genres)

        if is_edm:
            edm_artists.append(artist)
        else:
            # Sammle Nicht-EDM-Genres
            all_non_edm_genres.update(non_edm_genres_found)

            non_edm_artists.append({
                'ade_id': artist['ade_id'],
                'ade_name': artist['ade_name'],
                'spotify_name': artist['spotify_name'],
                'all_genres': genres,
                'non_edm_genres': non_edm_genres_found,
                'reason': f"Hat nur Nicht-EDM-Genres: {', '.join(non_edm_genres_found)}"
            })

    # Speichere gefilterte EDM-Artists
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(edm_artists, f, indent=2, ensure_ascii=False)

    # Speichere auch die entfernten Non-EDM Artists für Review
    non_edm_file = output_file.replace('.json', '_removed_non_edm.json')
    with open(non_edm_file, 'w', encoding='utf-8') as f:
        json.dump(non_edm_artists, f, indent=2, ensure_ascii=False)

    # Zähle Häufigkeit der Nicht-EDM-Genres
    genre_counter = Counter()
    for artist in non_edm_artists:
        genre_counter.update(artist['non_edm_genres'])

    # Statistiken
    print("\n" + "="*60)
    print("FILTER RESULTS")
    print("="*60)
    print(f"Original Artists: {len(artists)}")
    print(f"EDM Artists (behalten): {len(edm_artists)} ({len(edm_artists)/len(artists)*100:.1f}%)")
    print(f"Non-EDM Artists (entfernt): {len(non_edm_artists)} ({len(non_edm_artists)/len(artists)*100:.1f}%)")

    print("\n" + "="*60)
    print("GEFUNDENE NICHT-EDM-GENRES")
    print("="*60)
    print(f"Anzahl verschiedener Nicht-EDM-Genres: {len(all_non_edm_genres)}")
    print("\nAlle Nicht-EDM-Genres (alphabetisch):")
    for genre in sorted(all_non_edm_genres):
        count = genre_counter[genre]
        print(f"  - {genre} ({count}x)")

    print("\n" + "="*60)
    print("TOP 10 HÄUFIGSTE NICHT-EDM-GENRES")
    print("="*60)
    for genre, count in genre_counter.most_common(10):
        print(f"  {count:3d}x {genre}")

    print(f"\n" + "="*60)
    print("OUTPUT FILES")
    print("="*60)
    print(f"  ✓ Gefilterte EDM Artists: {output_file}")
    print(f"  ✗ Entfernte Non-EDM Artists: {non_edm_file}")


def main():
    input_file = 'artists_with_spotify_uncertain_results.json'
    output_file = 'artists_with_spotify_uncertain_results_edm_only.json'

    filter_edm_artists(input_file, output_file)


if __name__ == '__main__':
    main()
