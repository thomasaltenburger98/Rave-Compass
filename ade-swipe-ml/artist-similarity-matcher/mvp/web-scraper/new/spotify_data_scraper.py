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
        self.output_file = None  # Will be set in process_artists
        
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

    def is_edm_artist(self, genres: List[str]) -> bool:
        """
        Prüft ob ein Artist zur EDM/Electronic-Szene gehört.
        Verwendet Broad Electronic Scope mit Ausschlussliste für False Positives.

        Args:
            genres: Liste von Spotify-Genres

        Returns:
            True wenn Artist EDM/Electronic ist
        """
        # Broad electronic genre keywords
        edm_keywords = {
            'techno', 'house', 'trance', 'dubstep', 'drum and bass', 'dnb',
            'electronic', 'electro', 'edm', 'dance', 'minimal', 'ambient',
            'idm', 'breakbeat', 'garage', 'hardstyle', 'hardcore', 'gabber',
            'progressive house', 'deep house', 'tech house', 'bass house',
            'future house', 'tropical house', 'melodic techno', 'hard techno',
            'acid', 'rave', 'jungle', 'footwork', 'juke', 'grime',
            'trap', 'bass music', 'downtempo', 'trip hop', 'electronica',
            'synthwave', 'vaporwave', 'leftfield', 'experimental electronic'
        }

        # Exclusion list for false positives
        exclusions = {
            'dance pop', 'dance rock', 'dance punk', 'indie dance rock',
            'dance-punk', 'new wave pop', 'rock', 'pop', 'indie rock',
            'alternative rock', 'punk rock'
        }

        for genre in genres:
            genre_lower = genre.lower()

            # Check if genre is in exclusion list
            if any(excl in genre_lower for excl in exclusions):
                continue

            # Check if genre contains EDM keywords
            if any(keyword in genre_lower for keyword in edm_keywords):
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
                artist_data['selection_metadata'] = {
                    'selection_reason': 'single_match',
                    'total_matches': 1
                }
                return artist_data, True

            # Mehrere Matches = uncertain (apply filtering strategy)
            if len(exact_matches) > 1:
                best_match = None
                selection_reason = 'popularity_fallback'
                country_matches = []
                edm_matches = []

                # Priority 1: Filter by country code (if available)
                if country:
                    # Look for artists with matching country in available_markets or explicit country hint
                    for artist in exact_matches:
                        # Check if country is in available markets (if present)
                        available_markets = artist.get('available_markets', [])
                        if country in available_markets:
                            country_matches.append(artist)

                    if country_matches:
                        # Select most popular country match, tiebreak by followers
                        best_match = max(country_matches, key=lambda x: (x.get('popularity', 0), x['followers']['total']))
                        selection_reason = 'country_match'

                # Priority 2: Filter by EDM genres (if no country match)
                if not best_match:
                    for artist in exact_matches:
                        if self.is_edm_artist(artist.get('genres', [])):
                            edm_matches.append(artist)

                    if edm_matches:
                        # Select most popular EDM artist, tiebreak by followers
                        best_match = max(edm_matches, key=lambda x: (x.get('popularity', 0), x['followers']['total']))
                        selection_reason = 'edm_genre_match'

                # Priority 3: Fallback to most popular overall
                if not best_match:
                    best_match = max(exact_matches, key=lambda x: (x.get('popularity', 0), x['followers']['total']))
                    selection_reason = 'popularity_fallback'

                artist_data = self._format_artist_data(best_match)
                # Überspringe Artists ohne Genre-Informationen
                if not artist_data['genres'] or len(artist_data['genres']) == 0:
                    return None, False

                # Add selection metadata
                artist_data['selection_metadata'] = {
                    'selection_reason': selection_reason,
                    'total_matches': len(exact_matches),
                    'country_matches': len(country_matches) if country_matches else 0,
                    'edm_matches': len(edm_matches) if edm_matches else 0
                }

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

    def _save_current_results(self):
        """
        Speichert die aktuellen Ergebnisse in die Output-Dateien.
        Wird nach jeweils 100 Artists aufgerufen.
        """
        if not self.output_file:
            return

        # Speichere nur eindeutige Ergebnisse in der Hauptdatei
        with open(self.output_file, 'w', encoding='utf-8') as f:
            json.dump(self.certain_results, f, indent=2, ensure_ascii=False)

        # Speichere unsichere Matches in separater Datei
        uncertain_results_file = self.output_file.replace('.json', '_uncertain_results.json')
        with open(uncertain_results_file, 'w', encoding='utf-8') as f:
            json.dump(self.uncertain_results, f, indent=2, ensure_ascii=False)

        # Speichere nicht gefundene Artists
        not_found_file = self.output_file.replace('.json', '_not_found.json')
        with open(not_found_file, 'w', encoding='utf-8') as f:
            json.dump(self.not_found, f, indent=2, ensure_ascii=False)

        # Speichere Artist -> Genres Mapping
        genres_file = self.output_file.replace('artists_with_spotify.json', 'artists_genres.json')
        with open(genres_file, 'w', encoding='utf-8') as f:
            json.dump(self.artist_genres, f, indent=2, ensure_ascii=False)
    
    def process_artists(self, artists_file: str, output_file: str, limit: Optional[int] = None):
        """
        Verarbeitet alle Artists aus der JSON-Datei.
        Lädt Spotify-Daten für Artists mit spotifyURL = null.
        Artists mit vorhandener spotifyURL werden aus der URL geladen.
        Speichert Ergebnisse automatisch nach jeweils 100 Artists.

        Args:
            artists_file: Pfad zur artists.json
            output_file: Pfad für die Output-Datei mit Spotify-Daten
            limit: Optionales Limit für Testing
        """
        # Setze output_file für auto-save
        self.output_file = output_file

        # Lade Artists
        with open(artists_file, 'r', encoding='utf-8') as f:
            artists = json.load(f)

        # Separate artists into two groups
        artists_with_url = [a for a in artists if a.get('spotifyURL') is not None]
        artists_to_process = [a for a in artists if a.get('spotifyURL') is None]

        if limit:
            artists_to_process = artists_to_process[:limit]

        print(f"Total artists in file: {len(artists)}")
        print(f"Artists already with Spotify URL: {len(artists_with_url)}")
        print(f"Artists to process (spotifyURL = null): {len(artists_to_process)}")
        if limit:
            print(f"Limited to: {limit}")
        print(f"Auto-save enabled: Results will be saved every 100 artists")
        print()

        # First, load data for artists that already have spotifyURL
        print("Loading data for artists with existing Spotify URLs...")
        for i, artist in enumerate(artists_with_url, 1):
            artist_name = artist['name']
            artist_id = artist['id']
            spotify_url = artist['spotifyURL']

            # Extract spotify_id from URL
            # Format: https://open.spotify.com/artist/1nOi03kPUAMbOCl4lX9Avp
            spotify_id = spotify_url.split('/')[-1].split('?')[0]

            try:
                # Fetch artist data from Spotify API by ID
                artist_data = self.sp.artist(spotify_id)
                formatted_data = self._format_artist_data(artist_data)

                # Skip if no genres
                if not formatted_data['genres'] or len(formatted_data['genres']) == 0:
                    self.not_found.append({
                        'ade_id': artist_id,
                        'name': artist_name,
                        'country': self.extract_country_from_name(artist_name)
                    })
                    print(f"[{i}/{len(artists_with_url)}] ✗ Skipped (no genres): {artist_name}")
                    continue

                # Extract country hint
                country = self.extract_country_from_name(artist_name)

                formatted_data['selection_metadata'] = {
                    'selection_reason': 'existing_url',
                    'total_matches': 1
                }

                result = {
                    'ade_id': artist_id,
                    'ade_name': artist_name,
                    'ade_url': artist['url'],
                    'country_hint': country,
                    **formatted_data
                }

                self.certain_results.append(result)
                self.artist_genres[formatted_data['spotify_name']] = formatted_data['genres']
                print(f"[{i}/{len(artists_with_url)}] ✓ Loaded (existing URL): {artist_name} -> {formatted_data['spotify_name']}")

            except Exception as e:
                print(f"[{i}/{len(artists_with_url)}] ✗ Error loading '{artist_name}': {str(e)}")
                self.not_found.append({
                    'ade_id': artist_id,
                    'name': artist_name,
                    'country': self.extract_country_from_name(artist_name)
                })

            # Rate limiting
            if i % 10 == 0:
                time.sleep(1)

            # Auto-save every 100 artists
            if i % 100 == 0:
                self._save_current_results()
                print(f"    💾 Auto-saved results after {i} artists")

        # Save after completing all artists with existing URLs
        if len(artists_with_url) > 0:
            self._save_current_results()
            print(f"    💾 Saved results after processing {len(artists_with_url)} artists with existing URLs\n")

        print(f"Now processing {len(artists_to_process)} artists without Spotify URLs...\n")

        for i, artist in enumerate(artists_to_process, 1):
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
                    print(f"[{i}/{len(artists_to_process)}] ✓ Found (certain): {artist_name} -> {spotify_data['spotify_name']}")
                else:
                    selection_metadata = spotify_data.get('selection_metadata', {})
                    reason = selection_metadata.get('selection_reason', 'unknown')
                    self.uncertain_results.append(result)
                    print(f"[{i}/{len(artists_to_process)}] ⚠ Found (uncertain - {reason}): {artist_name} -> {spotify_data['spotify_name']}")

                # Speichere Genres für diesen Artist
                self.artist_genres[spotify_data['spotify_name']] = spotify_data['genres']
            else:
                self.not_found.append({
                    'ade_id': artist_id,
                    'name': artist_name,
                    'country': country
                })
                print(f"[{i}/{len(artists_to_process)}] ✗ Not found (no match or no genres): {artist_name}")
            
            # Rate limiting: Pause nach jedem Request
            if i % 10 == 0:
                time.sleep(1)

            # Auto-save every 100 artists
            if i % 100 == 0:
                self._save_current_results()
                total_artists_processed = len(artists_with_url) + i
                print(f"    💾 Auto-saved results after {total_artists_processed} total artists ({i} searched)")

        # Final save
        print(f"\n💾 Saving final results...")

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
        total_processed = len(artists_with_url) + len(artists_to_process)
        print("\n" + "="*60)
        print("STATISTICS")
        print("="*60)
        print(f"Total artists in file: {len(artists)}")
        print(f"Artists with existing spotifyURL: {len(artists_with_url)}")
        print(f"Artists searched (spotifyURL = null): {len(artists_to_process)}")
        print(f"Total processed: {total_processed}")
        print()
        print(f"Results breakdown:")
        print(f"  ✓ Certain (single match or existing URL): {len(self.certain_results)} ({len(self.certain_results)/total_processed*100:.1f}%)")
        print(f"  ⚠ Uncertain (multiple matches): {len(self.uncertain_results)} ({len(self.uncertain_results)/total_processed*100:.1f}%)")
        print(f"  ✗ Not found (no match or no genres): {len(self.not_found)} ({len(self.not_found)/total_processed*100:.1f}%)")
        print(f"\nResults saved to:")
        print(f"  ✓ Certain: {output_file}")
        print(f"  ⚠ Uncertain: {uncertain_results_file}")
        print(f"  ✗ Not found: {not_found_file}")
        print(f"  🎵 Genres: {genres_file}")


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
