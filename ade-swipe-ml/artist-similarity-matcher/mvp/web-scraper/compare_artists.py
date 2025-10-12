#!/usr/bin/env python3
"""
Vergleicht Artist-Namen aus event_artists.json mit artists_genres.json
und zeigt an, welche Artists in artists_genres.json fehlen.
"""

import json
from pathlib import Path

def load_json(filepath):
    """Lädt eine JSON-Datei und gibt den Inhalt zurück."""
    with open(filepath, 'r', encoding='utf-8') as f:
        return json.load(f)

def normalize_artist_name(name):
    """
    Normalisiert Artist-Namen durch Entfernung von Zusatzinformationen.
    Beispiel: ".VRIL (Artist, DE)" -> "VRIL"
    """
    # Entferne führenden Punkt
    name = name.lstrip('.')
    
    # Entferne Text in Klammern am Ende
    if '(' in name:
        name = name.split('(')[0]
    
    # Entferne Whitespace und konvertiere zu Lowercase für Vergleich
    return name.strip().lower()

def get_artist_names_from_events(events_dict):
    """Extrahiert alle Artist-Namen aus event_artists.json."""
    artist_names = set()
    original_names = {}  # Mapping von normalized -> original für Ausgabe
    
    for event_id, event_data in events_dict.items():
        if 'artists' in event_data:
            for artist in event_data['artists']:
                if 'artist_name' in artist:
                    original = artist['artist_name']
                    normalized = normalize_artist_name(original)
                    artist_names.add(normalized)
                    if normalized not in original_names:
                        original_names[normalized] = original
    
    return artist_names, original_names

def get_artist_names_from_genres(artists_dict):
    """Extrahiert alle Artist-Namen aus artists_genres.json."""
    artist_names = set()
    # artists_genres.json ist ein Dictionary mit Artist-Namen als Keys
    for artist_name in artists_dict.keys():
        normalized = normalize_artist_name(artist_name)
        artist_names.add(normalized)
    return artist_names

def main():
    # Pfade zu den JSON-Dateien
    script_dir = Path(__file__).parent
    event_artists_path = script_dir / 'event_artists.json'
    artists_genres_path = script_dir / 'artists_genres.json'
    
    print("🔍 Lade JSON-Dateien...\n")
    
    # Lade beide JSON-Dateien
    events = load_json(event_artists_path)
    artists_with_genres = load_json(artists_genres_path)
    
    # Extrahiere Artist-Namen
    event_artists, original_names = get_artist_names_from_events(events)
    genre_artists = get_artist_names_from_genres(artists_with_genres)
    
    # Finde fehlende Artists
    missing_artists = event_artists - genre_artists
    
    # Statistiken
    print(f"📊 Statistiken:")
    print(f"   Artists in event_artists.json: {len(event_artists)}")
    print(f"   Artists in artists_genres.json: {len(genre_artists)}")
    print(f"   Fehlende Artists: {len(missing_artists)}")
    print(f"   Übereinstimmung: {len(event_artists & genre_artists)}")
    print()
    
    if missing_artists:
        print(f"❌ Folgende {len(missing_artists)} Artists fehlen in artists_genres.json:\n")
        for artist in sorted(missing_artists):
            # Zeige den originalen Namen aus event_artists.json
            original = original_names.get(artist, artist)
            print(f"   - {original}")
    else:
        print("✅ Alle Artists aus event_artists.json sind in artists_genres.json vorhanden!")

if __name__ == "__main__":
    main()
