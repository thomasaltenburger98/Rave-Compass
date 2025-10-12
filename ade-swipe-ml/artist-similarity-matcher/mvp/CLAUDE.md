# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is the **ML MVP component** of the Rave Compass, focused on scraping and processing artist data for similarity matching and recommendations.

**Location**: `/ade-swipe-ml/artist-similarity-matcher/mvp/`

## Architecture

### Component Structure

The MVP consists of two main parts:

1. **Web Scraper** (`/web-scraper/`)
   - Scrapes artist and event data from ADE website
   - Enriches artist data with Spotify metadata (ID, genres, popularity)
   - Finds YouTube video URLs for artists
   - Downloads Spotify audio previews

2. **Similarity Matcher** (`main.py` - currently stub)
   - Planned: Genre-based artist embeddings
   - Planned: User embedding based on liked/disliked artists

### Data Pipeline Flow

```
ADE Website → artists.json → Spotify enrichment → artists_with_spotify*.json
                                                ↓
                                          artists_genres.json
                                                ↓
                                    (Future: Artist embeddings)
```

### Key Scripts

#### `web-scraper/ade_web_scraper.py`
Selenium-based scraper that:
- Loads ADE artist filter page with lazy loading (`scroll_to_bottom()`)
- Extracts artist names, IDs, URLs from list page
- Visits each artist page to extract event associations
- Outputs: `artists.json`, `event_artists.json`, `event_urls.json`

**Key methods**:
- `scrape_artists_list()`: Main artist list scraping (Step 1)
- `scrape_artist_events()`: Per-artist event extraction (Step 2)
- `wait_for_loading_complete()`: Handles dynamic content loading

#### `web-scraper/spotify_data_scraper.py`
Spotify API integration using spotipy:
- Searches Spotify for each artist from `artists.json`
- Filters by exact name match
- Categorizes results as "certain" (1 match), "uncertain" (multiple matches), or "not found"
- Excludes artists without genre information
- Outputs: `artists_with_spotify.json`, `artists_with_spotify_uncertain_results.json`, `artists_with_spotify_not_found.json`, `artists_genres.json`

**Key methods**:
- `search_artist_on_spotify()`: Returns (artist_data, is_certain) tuple
- `clean_artist_name()`: Removes country codes and parenthetical info
- `normalize_name_for_comparison()`: Fuzzy matching logic

#### `web-scraper/youtube_url_finder.py`
Uses `yt-dlp` (no API quota limits):
- Searches for 3 YouTube videos per artist (DJ set, live, mix)
- Outputs: `artist_youtube_urls.json`
- Supports resume on interruption (checks existing results)

#### `web-scraper/spotify_preview_downloader.py`
Downloads 30-second preview MP3s:
- Uses Spotify API to get top tracks with preview URLs
- Downloads max 5 tracks per artist
- Organizes into artist-specific directories

## Running the Scripts

### Setup
```bash
# Install Selenium for web scraping
pip install selenium

# Install Spotify scraper dependencies
pip install -r web-scraper/requirements_spotify.txt

# Install yt-dlp for YouTube URLs
pip install yt-dlp
# or: brew install yt-dlp
```

### Spotify API Credentials
Set environment variables:
```bash
export SPOTIFY_CLIENT_ID='your_client_id'
export SPOTIFY_CLIENT_SECRET='your_client_secret'
# or: export SPOTIPY_CLIENT_ID / SPOTIPY_CLIENT_SECRET
```

Get credentials at: https://developer.spotify.com/dashboard

### Execution Order

1. **Scrape ADE artists** (creates `artists.json`):
```bash
cd web-scraper
python ade_web_scraper.py
```

2. **Enrich with Spotify data** (requires artists.json):
```bash
cd web-scraper
python spotify_data_scraper.py
```

3. **Find YouTube URLs** (optional):
```bash
python youtube_url_finder.py
```

4. **Download Spotify previews** (optional):
```bash
cd web-scraper
python spotify_preview_downloader.py
```

## Output Files

Located in `web-scraper/`:

- `artists.json`: Raw ADE artist list (id, name, url)
- `event_artists.json`: Event → Artists mapping
- `event_urls.json`: Event metadata (title, date, location)
- `artists_with_spotify.json`: Artists with certain Spotify match + genres
- `artists_with_spotify_uncertain_results.json`: Multiple Spotify matches
- `artists_with_spotify_not_found.json`: No match or missing genres
- `artists_genres.json`: Artist name → genres mapping
- `artist_youtube_urls.json`: Artist → YouTube video URLs
- `spotify_previews/`: Downloaded MP3 previews by artist

## Important Notes

- Scripts save intermediate results to allow resuming after interruptions
- Spotify scraper has built-in rate limiting (sleeps every 10 requests)
- YouTube finder checks for existing results before reprocessing
- ADE scraper can reuse `artists.json` if it exists (skip Step 1)
- Artists without genres are excluded from final results (needed for recommendations)
