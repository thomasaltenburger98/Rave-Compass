import json
import os
import requests
import spotipy
from spotipy.oauth2 import SpotifyClientCredentials
from pathlib import Path
import time
import re


def sanitize_filename(name):
    """Bereinigt den Dateinamen von ungültigen Zeichen"""
    return re.sub(r'[<>:"/\\|?*]', '_', name)


def download_preview(url, filepath):
    """Lädt eine Spotify Preview-Datei herunter"""
    try:
        response = requests.get(url, timeout=30)
        response.raise_for_status()
        
        with open(filepath, 'wb') as f:
            f.write(response.content)
        
        print(f"✓ Heruntergeladen: {filepath}")
        return filepath
    except Exception as e:
        print(f"✗ Fehler beim Download: {e}")
        return None


def search_artist_on_spotify(spotify_client, artist_name):
    """Sucht einen Künstler auf Spotify"""
    # Bereinige den Artist-Namen (entferne z.B. "(Artist, DE)" etc.)
    clean_name = re.sub(r'\s*\([^)]*\)', '', artist_name).strip()
    
    try:
        results = spotify_client.search(q=f'artist:{clean_name}', type='artist', limit=1)
        
        if results['artists']['items']:
            return results['artists']['items'][0]
        else:
            print(f"✗ Künstler nicht gefunden auf Spotify: {artist_name}")
            return None
    except Exception as e:
        print(f"✗ Fehler bei der Suche nach {artist_name}: {e}")
        return None


def download_spotify_previews(spotify_client, artist_name, output_dir, max_tracks=5):
    """
    Lädt Spotify Previews für einen Künstler herunter
    
    Args:
        spotify_client: Spotipy Client
        artist_name: Name des Künstlers
        output_dir: Ausgabeverzeichnis
        max_tracks: Maximale Anzahl der zu ladenden Tracks (Standard: 5)
    
    Returns:
        Liste der heruntergeladenen Dateipfade
    """
    # Suche den Künstler auf Spotify
    artist = search_artist_on_spotify(spotify_client, artist_name)
    
    if not artist:
        return []
    
    artist_id = artist['id']
    artist_spotify_name = artist['name']
    
    print(f"\n🎵 Verarbeite: {artist_spotify_name}")
    
    # Erstelle Künstler-Verzeichnis
    artist_dir = os.path.join(output_dir, sanitize_filename(artist_spotify_name))
    os.makedirs(artist_dir, exist_ok=True)
    
    try:
        # Hole Top-Tracks des Künstlers
        tracks = spotify_client.artist_top_tracks(artist_id)
        preview_tracks = [t for t in tracks['tracks'] if t.get('preview_url')]
        
        if not preview_tracks:
            print(f"  ℹ️  Keine Previews verfügbar für {artist_spotify_name}")
            return []
        
        print(f"  📥 Gefunden: {len(preview_tracks)} Tracks mit Previews")
        
        audio_files = []
        for i, track in enumerate(preview_tracks[:max_tracks], 1):
            track_name = track['name']
            preview_url = track['preview_url']
            
            # Erstelle Dateiname
            filename = f"{i:02d}_{sanitize_filename(track_name)}.mp3"
            filepath = os.path.join(artist_dir, filename)
            
            # Überspringe, wenn bereits vorhanden
            if os.path.exists(filepath):
                print(f"  ⊙ Bereits vorhanden: {filename}")
                audio_files.append(filepath)
                continue
            
            # Download mit kurzer Pause zwischen Requests
            result = download_preview(preview_url, filepath)
            if result:
                audio_files.append(result)
            
            time.sleep(0.5)  # Kurze Pause zwischen Downloads
        
        return audio_files
        
    except Exception as e:
        print(f"✗ Fehler beim Abrufen der Tracks für {artist_spotify_name}: {e}")
        return []


def main():
    """Hauptfunktion: Lädt Previews für die ersten 5 Künstler aus artists.json"""
    
    # Spotify API Setup
    # WICHTIG: Setze deine Spotify API Credentials als Umgebungsvariablen:
    # export SPOTIPY_CLIENT_ID='your-client-id'
    # export SPOTIPY_CLIENT_SECRET='your-client-secret'
    
    client_id = os.getenv('SPOTIPY_CLIENT_ID')
    client_secret = os.getenv('SPOTIPY_CLIENT_SECRET')
    
    if not client_id or not client_secret:
        print("❌ FEHLER: Spotify API Credentials fehlen!")
        print("Setze die Umgebungsvariablen SPOTIPY_CLIENT_ID und SPOTIPY_CLIENT_SECRET")
        print("\nBeispiel:")
        print("export SPOTIPY_CLIENT_ID='your-client-id'")
        print("export SPOTIPY_CLIENT_SECRET='your-client-secret'")
        return
    
    # Initialisiere Spotify Client
    auth_manager = SpotifyClientCredentials(
        client_id=client_id,
        client_secret=client_secret
    )
    spotify = spotipy.Spotify(auth_manager=auth_manager)
    
    # Lade artists.json
    script_dir = Path(__file__).parent
    artists_file = script_dir / 'artists.json'
    
    if not artists_file.exists():
        print(f"❌ artists.json nicht gefunden: {artists_file}")
        return
    
    with open(artists_file, 'r', encoding='utf-8') as f:
        artists = json.load(f)
    
    # Ausgabeverzeichnis
    output_dir = script_dir / 'spotify_previews'
    output_dir.mkdir(exist_ok=True)
    
    print(f"📂 Ausgabeverzeichnis: {output_dir}")
    print(f"🎯 Verarbeite die ersten 5 Künstler aus {len(artists)} Künstlern\n")
    print("="*60)
    
    # Verarbeite nur die ersten 5 Künstler (Testzwecke)
    test_artists = artists[:5]
    
    total_downloaded = 0
    for idx, artist in enumerate(test_artists, 1):
        artist_name = artist['name']
        print(f"\n[{idx}/5] {artist_name}")
        print("-"*60)
        
        files = download_spotify_previews(
            spotify_client=spotify,
            artist_name=artist_name,
            output_dir=str(output_dir),
            max_tracks=5
        )
        
        total_downloaded += len(files)
        time.sleep(1)  # Pause zwischen Künstlern
    
    print("\n" + "="*60)
    print(f"✅ Fertig! Insgesamt {total_downloaded} Previews heruntergeladen")
    print(f"📂 Speicherort: {output_dir}")


if __name__ == "__main__":
    main()