"""
Spotify Data Scraper
Findet für jeden Artist aus artists.json die zugehörige Spotify-ID.
Bei mehreren Ergebnissen wird nach Land gefiltert oder der bekannteste Artist gewählt.
"""

import json
import re
import time
import os
from typing import Optional, Dict, List
import spotipy
from spotipy.oauth2 import SpotifyClientCredentials


class SpotifyArtistScraper:
    def __init__(self, client_id: str, client_secret: str):
        """
        Initialisiert den Spotify Scraper mit API-Credentials.
        
        Args:
            client_id: Spotify Client ID
            client_secret: Spotify Client Secret
        """
        self.sp = spotipy.Spotify(
            auth_manager=SpotifyClientCredentials(
                client_id=client_id,
                client_secret=client_secret
            )
        )
        self.not_found = []
        self.certain_results = []  # Exakte Namensübereinstimmung (nur 1 Artist)
        self.uncertain_results = []  # Mehrere Artists mit selben Namen
        self.artist_genres = {}  # Artist Name -> Genres Mapping
        
    def extract_country_from_name(self, name: str) -> Optional[str]:
        """
        Extrahiert das Land aus dem Artist-Namen (z.B. "Artist Name (NL)" -> "NL").
        
        Args:
            name: Artist Name mit optionalem Land in Klammern
            
        Returns:
            Länderkürzel oder None
        """
        # Suche nach Länderkürzeln in Klammern am Ende
        match = re.search(r'\(([A-Z]{2})\)(?:\s*$|[,)])', name)
        if match:
            return match.group(1)
        return None
    
    def clean_artist_name(self, name: str) -> str:
        """
        Bereinigt den Artist-Namen von zusätzlichen Informationen.
        
        Args:
            name: Original Artist Name
            
        Returns:
            Bereinigter Artist Name
        """
        # Entferne alles in Klammern (Land, Rolle, etc.)
        cleaned = re.sub(r'\s*\([^)]*\)', '', name)
        # Entferne führende Punkte und Leerzeichen (z.B. ".VRIL" -> "VRIL")
        cleaned = cleaned.lstrip('.')
        # Entferne überflüssige Leerzeichen
        cleaned = ' '.join(cleaned.split())
        return cleaned
    
    def normalize_name_for_comparison(self, name: str) -> str:
        """
        Normalisiert einen Namen für den Vergleich (entfernt Sonderzeichen, etc.).
        
        Args:
            name: Artist Name
            
        Returns:
            Normalisierter Name (lowercase, nur Buchstaben/Zahlen)
        """
        # Lowercase und entferne Sonderzeichen
        normalized = re.sub(r'[^a-z0-9]', '', name.lower())
        return normalized
    
    def is_similar_name(self, name1: str, name2: str) -> bool:
        """
        Prüft ob zwei Namen ähnlich sind (für fuzzy matching).
        
        Args:
            name1: Erster Name
            name2: Zweiter Name
            
        Returns:
            True wenn Namen ähnlich sind
        """
        norm1 = self.normalize_name_for_comparison(name1)
        norm2 = self.normalize_name_for_comparison(name2)
        
        # Exakte Übereinstimmung
        if norm1 == norm2:
            return True
        
        # Einer ist im anderen enthalten (z.B. "2MAU" in "MAU2M")
        if norm1 in norm2 or norm2 in norm1:
            # Aber nur wenn die Längen ähnlich sind (maximal 3 Zeichen Unterschied)
            if abs(len(norm1) - len(norm2)) <= 3:
                return True
        
        return False
    
    def search_artist_on_spotify(self, name: str, country: Optional[str] = None, ade_id: str = None, ade_url: str = None) -> Optional[tuple]:
        """
        Sucht einen Artist auf Spotify und gibt das beste Ergebnis zurück.
        
        Args:
            name: Artist Name
            country: Optionales Länderkürzel zur Filterung
            ade_id: ADE Artist ID (für Duplicate Tracking)
            ade_url: ADE Artist URL (für Duplicate Tracking)
            
        Returns:
            Tuple (Dict mit Spotify-Daten oder None, is_certain: bool)
        """
        try:
            # Bereinige den Namen für die Suche
            search_name = self.clean_artist_name(name)
            
            # Suche auf Spotify mit mehr Ergebnissen für bessere Matches
            results = self.sp.search(q=f'artist:{search_name}', type='artist', limit=20)
            
            if not results['artists']['items']:
                return None, False
            
            artists = results['artists']['items']
            
            # Suche nach exakten Namensübereinstimmungen (case-insensitive)
            exact_matches = [a for a in artists if a['name'].lower() == search_name.lower()]
            
            # Kein exakter Match gefunden
            if not exact_matches:
                return None, False
            
            # Genau 1 Match = certain (eindeutig)
            if len(exact_matches) == 1:
                artist_data = self._format_artist_data(exact_matches[0])
                # Überspringe Artists ohne Genre-Informationen
                if not artist_data['genres'] or len(artist_data['genres']) == 0:
                    return None, False
                return artist_data, True
            
            # Mehrere Matches = uncertain (speichere alle Varianten)
            if len(exact_matches) > 1:
                # Wähle den bekanntesten für die Rückgabe
                best_match = max(exact_matches, key=lambda x: x.get('popularity', 0))
                artist_data = self._format_artist_data(best_match)
                # Überspringe Artists ohne Genre-Informationen
                if not artist_data['genres'] or len(artist_data['genres']) == 0:
                    return None, False
                return artist_data, False
            
        except Exception as e:
            print(f"Error searching for '{name}': {str(e)}")
            return None, False
    
    def _format_artist_data(self, artist_data: Dict) -> Dict:
        """
        Formatiert die Spotify Artist-Daten.
        
        Args:
            artist_data: Rohe Spotify API Antwort
            
        Returns:
            Formatierte Artist-Daten
        """
        return {
            'spotify_id': artist_data['id'],
            'spotify_name': artist_data['name'],
            'spotify_url': artist_data['external_urls']['spotify'],
            'popularity': artist_data.get('popularity', 0),
            'followers': artist_data['followers']['total'],
            'genres': artist_data.get('genres', []),
            'images': artist_data.get('images', [])
        }
    
    def process_artists(self, artists_file: str, output_file: str, limit: Optional[int] = None):
        """
        Verarbeitet alle Artists aus der JSON-Datei.
        
        Args:
            artists_file: Pfad zur artists.json
            output_file: Pfad für die Output-Datei mit Spotify-Daten
            limit: Optionales Limit für Testing
        """
        # Lade Artists
        with open(artists_file, 'r', encoding='utf-8') as f:
            artists = json.load(f)
        
        if limit:
            artists = artists[:limit]
        
        print(f"Processing {len(artists)} artists...")
        
        for i, artist in enumerate(artists, 1):
            artist_name = artist['name']
            artist_id = artist['id']
            
            # Extrahiere Land aus dem Namen
            country = self.extract_country_from_name(artist_name)
            
            # Suche auf Spotify
            spotify_data, is_certain = self.search_artist_on_spotify(
                artist_name, 
                country,
                ade_id=artist_id,
                ade_url=artist['url']
            )
            
            if spotify_data:
                result = {
                    'ade_id': artist_id,
                    'ade_name': artist_name,
                    'ade_url': artist['url'],
                    'country_hint': country,
                    **spotify_data
                }
                
                # Speichere in der entsprechenden Liste
                if is_certain:
                    self.certain_results.append(result)
                    print(f"[{i}/{len(artists)}] ✓ Found (certain): {artist_name} -> {spotify_data['spotify_name']}")
                else:
                    self.uncertain_results.append(result)
                    print(f"[{i}/{len(artists)}] ⚠ Found (uncertain - multiple matches): {artist_name} -> {spotify_data['spotify_name']}")
                
                # Speichere Genres für diesen Artist
                self.artist_genres[spotify_data['spotify_name']] = spotify_data['genres']
            else:
                self.not_found.append({
                    'ade_id': artist_id,
                    'name': artist_name,
                    'country': country
                })
                print(f"[{i}/{len(artists)}] ✗ Not found (no match or no genres): {artist_name}")
            
            # Rate limiting: Pause nach jedem Request
            if i % 10 == 0:
                time.sleep(1)
        
        # Speichere nur eindeutige Ergebnisse in der Hauptdatei
        with open(output_file, 'w', encoding='utf-8') as f:
            json.dump(self.certain_results, f, indent=2, ensure_ascii=False)
        
        # Speichere unsichere Matches in separater Datei
        uncertain_results_file = output_file.replace('.json', '_uncertain_results.json')
        with open(uncertain_results_file, 'w', encoding='utf-8') as f:
            json.dump(self.uncertain_results, f, indent=2, ensure_ascii=False)
        
        # Speichere nicht gefundene Artists
        not_found_file = output_file.replace('.json', '_not_found.json')
        with open(not_found_file, 'w', encoding='utf-8') as f:
            json.dump(self.not_found, f, indent=2, ensure_ascii=False)
        
        # Speichere Artist -> Genres Mapping
        genres_file = output_file.replace('artists_with_spotify.json', 'artists_genres.json')
        with open(genres_file, 'w', encoding='utf-8') as f:
            json.dump(self.artist_genres, f, indent=2, ensure_ascii=False)
        
        # Statistiken
        print("\n" + "="*60)
        print("STATISTICS")
        print("="*60)
        print(f"Total artists processed: {len(artists)}")
        print(f"Found (certain - 1 match): {len(self.certain_results)} ({len(self.certain_results)/len(artists)*100:.1f}%)")
        print(f"Found (uncertain - multiple matches): {len(self.uncertain_results)} ({len(self.uncertain_results)/len(artists)*100:.1f}%)")
        print(f"Not found (no match or no genres): {len(self.not_found)} ({len(self.not_found)/len(artists)*100:.1f}%)")
        print(f"\nResults saved to:")
        print(f"  ✓ Certain (exakter Name, 1 Artist, mit Genres): {output_file}")
        print(f"  ⚠ Uncertain (mehrere Artists mit selben Namen, mit Genres): {uncertain_results_file}")
        print(f"  ✗ Not found (kein Match oder keine Genres): {not_found_file}")
        print(f"  🎵 Artist Genres Mapping: {genres_file}")


def main():
    """
    Main function zum Ausführen des Scrapers.
    """
    # Spotify API Credentials aus Umgebungsvariablen oder hier eintragen
    CLIENT_ID = os.getenv('SPOTIFY_CLIENT_ID', 'YOUR_CLIENT_ID_HERE')
    CLIENT_SECRET = os.getenv('SPOTIFY_CLIENT_SECRET', 'YOUR_CLIENT_SECRET_HERE')
    
    if CLIENT_ID == 'YOUR_CLIENT_ID_HERE' or CLIENT_SECRET == 'YOUR_CLIENT_SECRET_HERE':
        print("ERROR: Bitte setze die Spotify API Credentials!")
        print("Entweder als Umgebungsvariablen:")
        print("  export SPOTIFY_CLIENT_ID='your_client_id'")
        print("  export SPOTIFY_CLIENT_SECRET='your_client_secret'")
        print("\nOder direkt im Code (spotify_data_scraper.py)")
        print("\nWie man Credentials bekommt:")
        print("1. Gehe zu https://developer.spotify.com/dashboard")
        print("2. Logge dich ein oder erstelle einen Account")
        print("3. Erstelle eine neue App")
        print("4. Kopiere Client ID und Client Secret")
        return
    
    # Dateipfade
    artists_file = 'artists.json'
    output_file = 'artists_with_spotify.json'
    
    # Initialisiere Scraper
    scraper = SpotifyArtistScraper(CLIENT_ID, CLIENT_SECRET)
    
    # Teste erst mit wenigen Artists (entferne limit=10 für alle)
    #scraper.process_artists(artists_file, output_file, limit=30)
    
    # Für alle Artists:
    scraper.process_artists(artists_file, output_file)


if __name__ == '__main__':
    main()
