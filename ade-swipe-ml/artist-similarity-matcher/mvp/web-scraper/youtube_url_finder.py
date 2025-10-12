"""
YouTube URL Finder for Artists
Uses yt-dlp to search for YouTube videos without API quota limits.
Finds 3 YouTube videos per artist and saves results to JSON.
"""

import json
import time
import os
from pathlib import Path
import subprocess
import re


class YouTubeURLFinder:
    def __init__(self, artists_file='artists.json', output_file='artist_youtube_urls.json'):
        self.artists_file = artists_file
        self.output_file = output_file
        self.results = {}
        self.processed_count = 0
        self.error_count = 0
        
    def load_artists(self):
        """Load artists from JSON file."""
        with open(self.artists_file, 'r', encoding='utf-8') as f:
            return json.load(f)
    
    def load_existing_results(self):
        """Load existing results to resume processing."""
        if os.path.exists(self.output_file):
            try:
                with open(self.output_file, 'r', encoding='utf-8') as f:
                    return json.load(f)
            except:
                return {}
        return {}
    
    def clean_artist_name(self, artist_name):
        """
        Clean artist name for better YouTube search results.
        Removes country codes and extra info in parentheses.
        """
        # Remove country codes like (NL), (DE), (GB), etc.
        cleaned = re.sub(r'\s*\([A-Z]{2}\)\s*$', '', artist_name)
        
        # Remove other parentheses content like (Artist, DE)
        cleaned = re.sub(r'\s*\(.*?\)\s*$', '', cleaned)
        
        return cleaned.strip()
    
    def search_youtube_videos(self, artist_name, max_results=3):
        """
        Search for YouTube videos using yt-dlp.
        Returns list of video URLs.
        """
        cleaned_name = self.clean_artist_name(artist_name)
        search_query = f"ytsearch{max_results}:{cleaned_name} DJ set OR {cleaned_name} live OR {cleaned_name} mix"
        
        try:
            # Use yt-dlp to search YouTube
            cmd = [
                'yt-dlp',
                '--get-id',
                '--get-title',
                '--no-playlist',
                '--skip-download',
                search_query
            ]
            
            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                timeout=30
            )
            
            if result.returncode != 0:
                print(f"  ⚠️  Error searching for {artist_name}: {result.stderr}")
                return []
            
            # Parse output (alternates between title and video ID)
            lines = result.stdout.strip().split('\n')
            videos = []
            
            for i in range(0, len(lines), 2):
                if i + 1 < len(lines):
                    title = lines[i]
                    video_id = lines[i + 1]
                    video_url = f"https://www.youtube.com/watch?v={video_id}"
                    videos.append({
                        'title': title,
                        'url': video_url,
                        'video_id': video_id
                    })
            
            return videos[:max_results]
            
        except subprocess.TimeoutExpired:
            print(f"  ⏱️  Timeout searching for {artist_name}")
            return []
        except Exception as e:
            print(f"  ❌ Exception searching for {artist_name}: {str(e)}")
            return []
    
    def save_results(self):
        """Save results to JSON file."""
        with open(self.output_file, 'w', encoding='utf-8') as f:
            json.dump(self.results, indent=2, ensure_ascii=False, fp=f)
    
    def process_artists(self, limit=None, delay=1.0):
        """
        Process all artists and find YouTube URLs.
        
        Args:
            limit: Maximum number of artists to process (None for all)
            delay: Delay in seconds between requests to be respectful
        """
        print("🎵 YouTube URL Finder Started")
        print("=" * 60)
        
        # Load artists
        artists = self.load_artists()
        print(f"📋 Loaded {len(artists)} artists")
        
        # Load existing results
        self.results = self.load_existing_results()
        already_processed = len(self.results)
        print(f"✅ Already processed: {already_processed} artists")
        
        # Filter out already processed artists
        artists_to_process = [a for a in artists if a['id'] not in self.results]
        
        if limit:
            artists_to_process = artists_to_process[:limit]
        
        total_to_process = len(artists_to_process)
        print(f"🔄 Will process: {total_to_process} artists")
        print("=" * 60)
        
        # Process each artist
        for idx, artist in enumerate(artists_to_process, 1):
            artist_id = artist['id']
            artist_name = artist['name']
            
            print(f"\n[{idx}/{total_to_process}] Processing: {artist_name}")
            
            # Search for videos
            videos = self.search_youtube_videos(artist_name)
            
            if videos:
                self.results[artist_id] = {
                    'artist_name': artist_name,
                    'artist_name_cleaned': self.clean_artist_name(artist_name),
                    'youtube_videos': videos,
                    'video_count': len(videos)
                }
                print(f"  ✅ Found {len(videos)} videos")
                for i, video in enumerate(videos, 1):
                    print(f"     {i}. {video['title'][:60]}...")
                self.processed_count += 1
            else:
                self.results[artist_id] = {
                    'artist_name': artist_name,
                    'artist_name_cleaned': self.clean_artist_name(artist_name),
                    'youtube_videos': [],
                    'video_count': 0,
                    'error': 'No videos found'
                }
                print(f"  ⚠️  No videos found")
                self.error_count += 1
            
            # Save after each artist (in case of interruption)
            if idx % 10 == 0:
                self.save_results()
                print(f"\n💾 Progress saved ({idx}/{total_to_process})")
            
            # Be respectful with delays
            if idx < total_to_process:
                time.sleep(delay)
        
        # Final save
        self.save_results()
        
        # Print summary
        print("\n" + "=" * 60)
        print("🎉 Processing Complete!")
        print(f"✅ Successfully processed: {self.processed_count}")
        print(f"⚠️  Errors/No results: {self.error_count}")
        print(f"💾 Results saved to: {self.output_file}")
        print(f"📊 Total artists in database: {len(self.results)}")
        print("=" * 60)


def main():
    """Main function to run the YouTube URL finder."""
    
    # Check if yt-dlp is installed
    try:
        subprocess.run(['yt-dlp', '--version'], capture_output=True, check=True)
    except (subprocess.CalledProcessError, FileNotFoundError):
        print("❌ Error: yt-dlp is not installed!")
        print("📦 Please install it with: pip install yt-dlp")
        print("   or: brew install yt-dlp (on macOS)")
        return
    
    # Initialize finder
    finder = YouTubeURLFinder(
        artists_file='web-scraper/artists.json',
        output_file='web-scraper/artist_youtube_urls.json'
    )
    
    # Process artists
    # You can set a limit for testing: limit=10
    # Or process all: limit=None
    finder.process_artists(limit=None, delay=1.0)


if __name__ == "__main__":
    main()
