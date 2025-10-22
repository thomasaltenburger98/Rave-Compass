"""
ADE Web Scraper
Scrapes artist and event data from the Amsterdam Dance Event website.

Steps:
1. Load the artists list page with lazy loading
2. Extract artist names and URLs
3. For each artist, visit their page and extract associated events
4. Save event-artist associations to event_artists.json
5. Save event URLs to event_urls.json
6. (Optional) Scrape event details (dateEnd, timeEnd) from individual event pages
"""

import json
import time
import re
from datetime import datetime, timedelta
from urllib.parse import unquote
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import TimeoutException, NoSuchElementException
from selenium.webdriver.chrome.options import Options
import os


class ADEWebScraper:
    def __init__(self, headless=True, delay=2, filter_by_spotify=True, scrape_event_details=True):
        """
        Initialize the ADE Web Scraper.

        Args:
            headless (bool): Run browser in headless mode
            delay (float): Delay between requests in seconds
            filter_by_spotify (bool): Only scrape artists that exist in artists_with_spotify_all.json
            scrape_event_details (bool): Also scrape dateEnd, timeEnd, venue, and address from individual event pages
        """
        self.delay = delay
        self.filter_by_spotify = filter_by_spotify
        self.scrape_event_details = scrape_event_details
        self.base_url = "https://www.amsterdam-dance-event.nl"
        self.artists_url = f"{self.base_url}/en/program/filter/?section=persons&type=8262%2C8263&from=2025-10-22&to=2025-10-26&category=1485951"
        
        # Load Spotify-matched artists for filtering
        self.spotify_artist_ids = set()
        if self.filter_by_spotify:
            self._load_spotify_artists()
        
        # Setup Chrome options
        chrome_options = Options()
        if headless:
            chrome_options.add_argument("--headless")
        chrome_options.add_argument("--no-sandbox")
        chrome_options.add_argument("--disable-dev-shm-usage")
        chrome_options.add_argument("--disable-blink-features=AutomationControlled")
        chrome_options.add_argument("user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
        
        self.driver = webdriver.Chrome(options=chrome_options)
        self.wait = WebDriverWait(self.driver, 10)
        
        # Data storage
        self.artists = []
        self.event_artists = {}
        self.event_urls = {}
    
    def _load_spotify_artists(self):
        """
        Load artist IDs from artists_with_spotify_all.json for filtering.
        """
        script_dir = os.path.dirname(os.path.abspath(__file__))
        spotify_artists_path = os.path.join(script_dir, "artists_with_spotify_all.json")
        
        try:
            with open(spotify_artists_path, 'r', encoding='utf-8') as f:
                spotify_artists = json.load(f)
            
            self.spotify_artist_ids = {artist['ade_id'] for artist in spotify_artists}
            print(f"✓ Loaded {len(self.spotify_artist_ids)} Spotify-matched artist IDs for filtering")
        except FileNotFoundError:
            print(f"⚠ Warning: artists_with_spotify_all.json not found. Scraping all artists.")
            self.filter_by_spotify = False
            self.spotify_artist_ids = set()
        except Exception as e:
            print(f"⚠ Warning: Error loading Spotify artists: {e}. Scraping all artists.")
            self.filter_by_spotify = False
            self.spotify_artist_ids = set()
        
    def scroll_to_bottom(self, pause_time=2):
        """
        Scroll to the bottom of the page to trigger lazy loading.
        
        Args:
            pause_time (float): Time to wait between scrolls
        """
        last_height = self.driver.execute_script("return document.body.scrollHeight")
        
        while True:
            # Scroll down
            self.driver.execute_script("window.scrollTo(0, document.body.scrollHeight);")
            
            # Wait for initial page load
            time.sleep(pause_time)
            
            # Wait for the loading indicator to disappear
            self.wait_for_loading_complete()
            
            # Calculate new scroll height
            new_height = self.driver.execute_script("return document.body.scrollHeight")
            
            # Check if we've reached the bottom
            if new_height == last_height:
                break
                
            last_height = new_height
            
        print(f"✓ Finished scrolling, page fully loaded")
    
    def wait_for_loading_complete(self, timeout=50):
        """
        Wait for the lazy loading indicator to disappear.
        Checks if the element with id 'results-loading' has style='display: none;'
        
        Args:
            timeout (int): Maximum time to wait in seconds
        """
        try:
            # Find the loading element
            loading_element = self.driver.find_element(By.ID, "results-loading")
            
            # Wait until the display style is 'none'
            start_time = time.time()
            while time.time() - start_time < timeout:
                print("check ...")
                display_style = loading_element.value_of_css_property("display")
                
                if display_style == "none":
                    return True
                
                time.sleep(0.2)  # Check every 200ms
            
            print("    ⚠ Loading indicator timeout")
            return False
            
        except NoSuchElementException:
            # If loading element doesn't exist, assume loading is complete
            return False
    
    def scrape_artists_list(self):
        """
        Scrape the list of artists from the main filter page.
        Returns list of artists with their names and URLs.
        """
        print(f"\n{'='*60}")
        print("STEP 1: Scraping Artists List")
        print(f"{'='*60}\n")
        
        print(f"Loading: {self.artists_url}")
        self.driver.get(self.artists_url)
        time.sleep(3)
        
        # Scroll to load all artists (lazy loading)
        print("Scrolling to load all artists...")
        self.scroll_to_bottom(pause_time=0.5)
        
        # Find all artist items
        try:
            artist_items = self.driver.find_elements(By.CSS_SELECTOR, "li.item-persons")
            print(f"Found {len(artist_items)} artists on page\n")
            
            filtered_count = 0
            skipped_count = 0
            
            for idx, item in enumerate(artist_items, 1):
                try:
                    # Extract artist ID from data-id attribute first (for filtering)
                    artist_id = item.get_attribute("data-id")
                    
                    # Filter by Spotify-matched artists if enabled
                    if self.filter_by_spotify and artist_id not in self.spotify_artist_ids:
                        skipped_count += 1
                        continue
                    
                    # Extract artist link
                    link_element = item.find_element(By.CSS_SELECTOR, "a.item-persons__link")
                    artist_url = link_element.get_attribute("href")
                    
                    # Extract artist name
                    title_element = item.find_element(By.CSS_SELECTOR, "h2.item-persons__artists--title")
                    artist_name = title_element.text.strip()
                    
                    artist_data = {
                        "id": artist_id,
                        "name": artist_name,
                        "url": artist_url,
                        "spotifyURL": None
                    }
                    
                    self.artists.append(artist_data)
                    filtered_count += 1
                    
                    if filtered_count % 50 == 0:
                        print(f"  Processed {filtered_count} matching artists (skipped {skipped_count})...")
                    
                except Exception as e:
                    print(f"  ⚠ Error extracting artist {idx}: {e}")
                    continue
            
            if self.filter_by_spotify:
                print(f"\n✓ Successfully scraped {len(self.artists)} Spotify-matched artists")
                print(f"  (Skipped {skipped_count} artists without Spotify match)")
            else:
                print(f"\n✓ Successfully scraped {len(self.artists)} artists")
            
            # Save artists to JSON immediately after scraping
            script_dir = os.path.dirname(os.path.abspath(__file__))
            artists_path = os.path.join(script_dir, "artists.json")
            with open(artists_path, 'w', encoding='utf-8') as f:
                json.dump(self.artists, f, indent=2, ensure_ascii=False)
            print(f"✓ Saved artists.json ({len(self.artists)} artists)\n")
            
            return self.artists
            
        except Exception as e:
            print(f"✗ Error scraping artists list: {e}")
            return []
    
    def scrape_artist_events(self, artist):
        """
        Scrape events for a specific artist.

        Args:
            artist (dict): Artist data with 'name', 'url', 'id'

        Returns:
            tuple: (list of events, spotify_url or None)
        """
        artist_name = artist['name']
        artist_url = artist['url']
        artist_id = artist['id']

        print(f"  → {artist_name}")

        try:
            self.driver.get(artist_url)
            time.sleep(self.delay)

            # Extract Spotify URL from social buttons
            spotify_url = None
            try:
                social_buttons = self.driver.find_element(By.CSS_SELECTOR, "div.social-buttons")
                links = social_buttons.find_elements(By.TAG_NAME, "a")
                for link in links:
                    href = link.get_attribute("href")
                    if href and "spotify.com" in href:
                        spotify_url = href
                        break
            except NoSuchElementException:
                pass

            events = []
            
            # Find the events container
            try:
                events_container = self.driver.find_element(By.CSS_SELECTOR, "div.ade-container.ade-mbottom--big")
                event_items = events_container.find_elements(By.CSS_SELECTOR, "li.item-events")
                
                # Find all date headers to track which day each event is on
                all_elements = events_container.find_elements(By.CSS_SELECTOR, "h4.item-events__date, li.item-events")
                
                current_date = None
                
                for element in all_elements:
                    # Check if this is a date header
                    if element.tag_name == "h4":
                        date_desktop = element.find_element(By.CSS_SELECTOR, "span.desktop").text.strip()
                        current_date = date_desktop
                        
                    # Check if this is an event item
                    elif element.tag_name == "li" and "item-events" in element.get_attribute("class"):
                        try:
                            # Extract event link
                            link_element = element.find_element(By.CSS_SELECTOR, "a.item-events__link")
                            event_url = link_element.get_attribute("href")
                            
                            # Extract event title
                            title_element = element.find_element(By.CSS_SELECTOR, "h2.item-events__title")
                            event_title = title_element.text.strip()
                            
                            # Extract event location
                            try:
                                location_element = element.find_element(By.CSS_SELECTOR, "span.item-events__location span")
                                event_location = location_element.text.strip()
                            except NoSuchElementException:
                                event_location = "N/A"
                            
                            # Extract event time
                            try:
                                time_element = element.find_element(By.CSS_SELECTOR, "span.item-events__time")
                                event_time = time_element.text.strip()
                            except NoSuchElementException:
                                event_time = "N/A"
                            
                            # Extract event category
                            try:
                                category_element = element.find_element(By.CSS_SELECTOR, "span.item-events__category")
                                event_category = category_element.text.strip()
                            except NoSuchElementException:
                                event_category = "N/A"
                            
                            # Extract event ID from URL
                            event_id = event_url.rstrip('/').split('/')[-1]
                            
                            event_data = {
                                "event_id": event_id,
                                "title": event_title,
                                "url": event_url,
                                "date": current_date,
                                "time": event_time,
                                "location": event_location,
                                "category": event_category
                            }
                            
                            events.append(event_data)
                            
                            # Store in event_urls
                            if event_id not in self.event_urls:
                                self.event_urls[event_id] = {
                                    "url": event_url,
                                    "title": event_title,
                                    "date": current_date,
                                    "time": event_time,
                                    "location": event_location
                                }
                            
                            # Store in event_artists
                            if event_id not in self.event_artists:
                                self.event_artists[event_id] = {
                                    "event_title": event_title,
                                    "event_url": event_url,
                                    "artists": []
                                }
                            
                            # Add artist to this event
                            self.event_artists[event_id]["artists"].append({
                                "artist_id": artist_id,
                                "artist_name": artist_name,
                                "artist_url": artist_url
                            })
                            
                        except Exception as e:
                            print(f"    ⚠ Error extracting event: {e}")
                            continue
                
                if events:
                    print(f"    ✓ Found {len(events)} event(s)")
                else:
                    print(f"    ℹ No events found")

                if spotify_url:
                    print(f"    ✓ Found Spotify URL")

                return events, spotify_url

            except NoSuchElementException:
                print(f"    ℹ No events container found")
                return [], spotify_url

        except Exception as e:
            print(f"    ✗ Error scraping events: {e}")
            return [], None
    
    def scrape_all_artists(self):
        """
        Scrape events for all artists in the list.
        """
        print(f"\n{'='*60}")
        print("STEP 2: Scraping Events for Each Artist")
        print(f"{'='*60}\n")

        total_artists = len(self.artists)

        for idx, artist in enumerate(self.artists, 1):
            print(f"[{idx}/{total_artists}]", end=" ")
            events, spotify_url = self.scrape_artist_events(artist)

            # Update artist with Spotify URL
            self.artists[idx - 1]['spotifyURL'] = spotify_url

            # Progress update and save every 10 artists
            if idx % 10 == 0:
                print(f"\n  Progress: {idx}/{total_artists} artists processed")
                print(f"  💾 Saving intermediate results...")
                self.save_data()
                print()

        print(f"\n✓ Completed scraping all {total_artists} artists")
        print(f"  Total events found: {len(self.event_urls)}")
        print(f"  Total event-artist associations: {sum(len(e['artists']) for e in self.event_artists.values())}")
    
    def parse_date_string(self, date_str):
        """
        Parse date string from format "Sat, Oct 25, 2025" to datetime object.

        Args:
            date_str (str): Date string from the page

        Returns:
            datetime: Parsed datetime object or None if parsing fails
        """
        try:
            # Remove day of week prefix (e.g., "Sat, ")
            date_parts = date_str.split(", ", 1)
            if len(date_parts) == 2:
                date_str = date_parts[1]

            # Parse date
            return datetime.strptime(date_str, "%b %d, %Y")
        except Exception as e:
            print(f"    ⚠ Error parsing date '{date_str}': {e}")
            return None

    def calculate_end_date(self, start_date, start_time, end_time):
        """
        Calculate end date based on start date and time logic.
        If end_time < start_time, the event goes into the next day.

        Args:
            start_date (datetime): Start date of the event
            start_time (str): Start time in HH:MM format
            end_time (str): End time in HH:MM format

        Returns:
            str: End date in ISO format (YYYY-MM-DD) or None
        """
        try:
            # Parse times
            start_hour, start_min = map(int, start_time.split(':'))
            end_hour, end_min = map(int, end_time.split(':'))

            # If end time is smaller than start time, event goes to next day
            if end_hour < start_hour or (end_hour == start_hour and end_min < start_min):
                end_date = start_date + timedelta(days=1)
            else:
                end_date = start_date

            return end_date.strftime("%Y-%m-%d")
        except Exception as e:
            print(f"    ⚠ Error calculating end date: {e}")
            return None

    def extract_address_from_maps_url(self, maps_url):
        """
        Extract address from Google Maps URL.
        Example: https://www.google.com/maps/search/?api=1&query=Johan Huizingalaan 763a, Amsterdam
        Returns: "Johan Huizingalaan 763a, Amsterdam"
        """
        try:
            # Extract query parameter
            match = re.search(r'query=([^&]+)', maps_url)
            if match:
                # URL decode
                address = unquote(match.group(1))
                return address
            return None
        except Exception as e:
            print(f"    ⚠ Error parsing maps URL: {e}")
            return None

    def scrape_event_details(self, event_id, event_data):
        """
        Scrape additional details for a specific event (dateEnd, timeEnd, venue, address).

        Args:
            event_id (str): Event ID
            event_data (dict): Event data with URL and date/time

        Returns:
            dict: Dictionary with dateEnd, timeEnd, venue, address or None if extraction fails
        """
        event_url = event_data.get('url')
        if not event_url:
            return None

        try:
            self.driver.get(event_url)
            time.sleep(self.delay)

            # Find the date info bar item
            info_bar_items = self.driver.find_elements(By.CSS_SELECTOR, "div.ade-info-bar__item")

            result = {}
            venue_name = None
            address = None

            for item in info_bar_items:
                try:
                    # Check if this is the date section
                    heading = item.find_element(By.CSS_SELECTOR, "h2.ade-info-bar__heading")
                    heading_text = heading.text.strip().lower()

                    if heading_text == "date":
                        # Extract date
                        date_element = item.find_element(By.CSS_SELECTOR, "span.ade-info-bar__data-date")
                        date_str = date_element.text.strip()

                        # Extract time range (format: "23:30 - 07:00")
                        data_div = item.find_element(By.CSS_SELECTOR, "div.ade-info-bar__data")
                        data_text = data_div.text.strip()

                        # Split by <br> - get the line after the date
                        lines = data_text.split('\n')
                        if len(lines) >= 2:
                            time_range = lines[1].strip()

                            # Parse time range (format: "23:30 - 07:00")
                            if ' - ' in time_range:
                                start_time, end_time = time_range.split(' - ')
                                start_time = start_time.strip()
                                end_time = end_time.strip()

                                # Validate time format (HH:MM)
                                if ':' in start_time and ':' in end_time:
                                    # Parse start date
                                    start_date = self.parse_date_string(date_str)
                                    if start_date:
                                        # Calculate end date
                                        date_end = self.calculate_end_date(start_date, start_time, end_time)
                                        if date_end:
                                            result["dateEnd"] = date_end
                                            result["timeEnd"] = end_time

                    elif heading_text == "location":
                        # Extract venue and address (METHOD 1: ade-info-bar structure)
                        data_div = item.find_element(By.CSS_SELECTOR, "div.ade-info-bar__data")
                        links = data_div.find_elements(By.CSS_SELECTOR, "a.ade-info-bar__data-link")

                        if len(links) >= 1:
                            venue_name = links[0].text.strip()

                        if len(links) >= 2:
                            maps_url = links[1].get_attribute('href')
                            if maps_url and 'google.com/maps' in maps_url:
                                address = self.extract_address_from_maps_url(maps_url)

                except NoSuchElementException:
                    continue

            # METHOD 2: Try h3 + p structure for location if not found via METHOD 1
            if not venue_name:
                try:
                    headings = self.driver.find_elements(By.TAG_NAME, "h3")
                    for h3 in headings:
                        if "location" in h3.text.lower():
                            # Try to find p element after h3
                            try:
                                p_element = h3.find_element(By.XPATH, "following-sibling::p[1]")
                                links = p_element.find_elements(By.TAG_NAME, "a")

                                if len(links) >= 1:
                                    venue_name = links[0].text.strip()

                                if len(links) >= 2:
                                    maps_url = links[1].get_attribute('href')
                                    if maps_url and 'google.com/maps' in maps_url:
                                        address = self.extract_address_from_maps_url(maps_url)

                                if venue_name:
                                    break
                            except NoSuchElementException:
                                continue
                except NoSuchElementException:
                    pass

            # Add venue info to result
            if venue_name:
                result["venue"] = venue_name
                result["address"] = address

            return result if result else None

        except Exception as e:
            print(f"    ✗ Error scraping event details: {e}")
            return None

    def scrape_all_event_details(self):
        """
        Scrape dateEnd, timeEnd, venue, and address for all events in event_urls.
        """
        print(f"\n{'='*60}")
        print("STEP 3: Scraping Event Details (dateEnd, timeEnd, venue, address)")
        print(f"{'='*60}\n")

        total_events = len(self.event_urls)
        updated_count = 0
        skipped_count = 0

        for idx, (event_id, event_data) in enumerate(self.event_urls.items(), 1):
            event_title = event_data.get('title', 'Unknown')
            print(f"[{idx}/{total_events}] {event_title}")

            details = self.scrape_event_details(event_id, event_data)

            if details:
                # Update event data with new fields
                if 'dateEnd' in details:
                    self.event_urls[event_id]['dateEnd'] = details['dateEnd']
                if 'timeEnd' in details:
                    self.event_urls[event_id]['timeEnd'] = details['timeEnd']
                if 'venue' in details:
                    self.event_urls[event_id]['venue'] = details['venue']
                if 'address' in details:
                    self.event_urls[event_id]['address'] = details['address']

                updated_count += 1

                # Build status message
                status_parts = []
                if 'dateEnd' in details and 'timeEnd' in details:
                    status_parts.append(f"dateEnd={details['dateEnd']}, timeEnd={details['timeEnd']}")
                if 'venue' in details:
                    status_parts.append(f"venue={details['venue']}")
                if 'address' in details:
                    status_parts.append(f"address={details['address']}")

                print(f"    ✓ Added: {', '.join(status_parts)}")
            else:
                skipped_count += 1
                print(f"    ℹ No details found - skipping update")

            # Save progress every 10 events
            if idx % 10 == 0:
                print(f"\n  Progress: {idx}/{total_events} events processed")
                print(f"  Updated: {updated_count}, Skipped: {skipped_count}")
                print(f"  💾 Saving intermediate results...")
                self.save_data()
                print()

        print(f"\n✓ Completed scraping event details for {total_events} events")
        print(f"  Updated: {updated_count}")
        print(f"  Skipped: {skipped_count}")

    def save_data(self):
        """
        Save scraped data to JSON files.
        """
        # Get the script directory
        script_dir = os.path.dirname(os.path.abspath(__file__))

        # Save event_artists.json
        event_artists_path = os.path.join(script_dir, "event_artists.json")
        with open(event_artists_path, 'w', encoding='utf-8') as f:
            json.dump(self.event_artists, f, indent=2, ensure_ascii=False)

        # Save event_urls.json
        event_urls_path = os.path.join(script_dir, "event_urls.json")
        with open(event_urls_path, 'w', encoding='utf-8') as f:
            json.dump(self.event_urls, f, indent=2, ensure_ascii=False)

        # Save artists.json (bonus)
        artists_path = os.path.join(script_dir, "artists.json")
        with open(artists_path, 'w', encoding='utf-8') as f:
            json.dump(self.artists, f, indent=2, ensure_ascii=False)
    
    def run(self):
        """
        Run the complete scraping process.
        """
        try:
            print(f"\n{'#'*60}")
            print("ADE WEB SCRAPER")
            if self.filter_by_spotify:
                print(f"Mode: SPOTIFY-FILTERED (only artists with Spotify match)")
            else:
                print(f"Mode: ALL ARTISTS")
            if self.scrape_event_details:
                print(f"Event Details: ENABLED (will scrape dateEnd, timeEnd, venue, address)")
            print(f"{'#'*60}\n")

            # Check if artists.json already exists and has data
            script_dir = os.path.dirname(os.path.abspath(__file__))
            artists_path = os.path.join(script_dir, "artists.json")

            if os.path.exists(artists_path):
                try:
                    with open(artists_path, 'r', encoding='utf-8') as f:
                        existing_artists = json.load(f)

                    if existing_artists and len(existing_artists) > 0:
                        print(f"{'='*60}")
                        print(f"ℹ Found existing artists.json with {len(existing_artists)} artists")

                        # Filter artists if Spotify filtering is enabled
                        if self.filter_by_spotify:
                            original_count = len(existing_artists)
                            self.artists = [
                                artist for artist in existing_artists
                                if artist.get('id') in self.spotify_artist_ids
                            ]
                            filtered_count = len(self.artists)
                            print(f"Filtered to {filtered_count} Spotify-matched artists (skipped {original_count - filtered_count})")
                        else:
                            self.artists = existing_artists

                        print(f"Skipping Step 1 and loading from file...")
                        print(f"{'='*60}\n")
                    else:
                        # File exists but is empty, scrape artists
                        self.scrape_artists_list()
                except (json.JSONDecodeError, Exception) as e:
                    print(f"⚠ Error reading artists.json: {e}")
                    print("Proceeding with fresh scraping...\n")
                    self.scrape_artists_list()
            else:
                # File doesn't exist, scrape artists
                self.scrape_artists_list()

            # Step 2: Scrape events for each artist
            if self.artists:
                self.scrape_all_artists()
            else:
                print("✗ No artists found, skipping event scraping")
                return

            # Step 3: Scrape event details if enabled
            if self.scrape_event_details and self.event_urls:
                self.scrape_all_event_details()

            # Step 4: Save data
            print(f"\n{'='*60}")
            print("Saving Final Data")
            print(f"{'='*60}\n")
            self.save_data()
            print(f"✓ Saved event_artists.json ({len(self.event_artists)} events)")
            print(f"✓ Saved event_urls.json ({len(self.event_urls)} events)")
            print(f"✓ Saved artists.json ({len(self.artists)} artists)")

            print(f"\n{'='*60}")
            print("✓ Scraping Complete!")
            print(f"{'='*60}\n")

        except Exception as e:
            print(f"\n✗ Critical error: {e}")
            import traceback
            traceback.print_exc()

        finally:
            # Close the browser
            self.driver.quit()
            print("\nBrowser closed.")


def main():
    """
    Main entry point for the scraper.
    """
    # Run with headless=False to see the browser in action
    # Set filter_by_spotify=False to scrape all artists (not just Spotify-matched ones)
    # scrape_event_details is enabled by default (scrapes dateEnd, timeEnd, venue, address)
    scraper = ADEWebScraper(
        headless=False,
        delay=0.35,
        filter_by_spotify=True,
        scrape_event_details=True
    )
    scraper.run()


if __name__ == "__main__":
    main()
