"""
ADE Event Details Scraper
Scrapes additional event details (end date and end time) from individual event pages.

Reads event_urls.json and visits each event page to extract:
- dateEnd: End date in ISO format (YYYY-MM-DD)
- timeEnd: End time in HH:MM format

Updates event_urls.json with the new fields only if extraction is successful.
"""

import json
import time
from datetime import datetime, timedelta
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import TimeoutException, NoSuchElementException
from selenium.webdriver.chrome.options import Options
import os


class ADEEventDetailsScraper:
    def __init__(self, headless=True, delay=1.5):
        """
        Initialize the ADE Event Details Scraper.

        Args:
            headless (bool): Run browser in headless mode
            delay (float): Delay between requests in seconds
        """
        self.delay = delay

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
        self.event_urls = {}

    def load_event_urls(self):
        """
        Load event URLs from event_urls.json
        """
        script_dir = os.path.dirname(os.path.abspath(__file__))
        event_urls_path = os.path.join(script_dir, "event_urls.json")

        try:
            with open(event_urls_path, 'r', encoding='utf-8') as f:
                self.event_urls = json.load(f)
            print(f"✓ Loaded {len(self.event_urls)} events from event_urls.json\n")
            return True
        except FileNotFoundError:
            print(f"✗ Error: event_urls.json not found at {event_urls_path}")
            return False
        except Exception as e:
            print(f"✗ Error loading event_urls.json: {e}")
            return False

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

    def scrape_event_details(self, event_id, event_data):
        """
        Scrape additional details for a specific event.

        Args:
            event_id (str): Event ID
            event_data (dict): Event data with URL

        Returns:
            dict: Dictionary with dateEnd and timeEnd or None if extraction fails
        """
        event_url = event_data.get('url')
        if not event_url:
            return None

        try:
            self.driver.get(event_url)
            time.sleep(self.delay)

            # Find the date info bar item
            info_bar_items = self.driver.find_elements(By.CSS_SELECTOR, "div.ade-info-bar__item")

            for item in info_bar_items:
                try:
                    # Check if this is the date section
                    heading = item.find_element(By.CSS_SELECTOR, "h2.ade-info-bar__heading")
                    if heading.text.strip().lower() == "date":
                        # Extract date
                        date_element = item.find_element(By.CSS_SELECTOR, "span.ade-info-bar__data-date")
                        date_str = date_element.text.strip()

                        # Extract time range (format: "23:30 - 07:00")
                        data_div = item.find_element(By.CSS_SELECTOR, "div.ade-info-bar__data")
                        data_text = data_div.text.strip()

                        # Split by <br> - get the line after the date
                        lines = data_text.split('\n')
                        if len(lines) < 2:
                            return None

                        time_range = lines[1].strip()

                        # Parse time range (format: "23:30 - 07:00")
                        if ' - ' not in time_range:
                            return None

                        start_time, end_time = time_range.split(' - ')
                        start_time = start_time.strip()
                        end_time = end_time.strip()

                        # Validate time format (HH:MM)
                        if ':' not in start_time or ':' not in end_time:
                            return None

                        # Parse start date
                        start_date = self.parse_date_string(date_str)
                        if not start_date:
                            return None

                        # Calculate end date
                        date_end = self.calculate_end_date(start_date, start_time, end_time)
                        if not date_end:
                            return None

                        return {
                            "dateEnd": date_end,
                            "timeEnd": end_time
                        }

                except NoSuchElementException:
                    continue

            return None

        except Exception as e:
            print(f"    ✗ Error scraping event details: {e}")
            return None

    def scrape_all_events(self):
        """
        Scrape details for all events in event_urls.json
        """
        print(f"\n{'='*60}")
        print("Scraping Event Details (dateEnd, timeEnd)")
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
                self.event_urls[event_id]['dateEnd'] = details['dateEnd']
                self.event_urls[event_id]['timeEnd'] = details['timeEnd']
                updated_count += 1
                print(f"    ✓ Added: dateEnd={details['dateEnd']}, timeEnd={details['timeEnd']}")
            else:
                skipped_count += 1
                print(f"    ℹ No end date/time found - skipping update")

            # Save progress every 10 events
            if idx % 10 == 0:
                print(f"\n  Progress: {idx}/{total_events} events processed")
                print(f"  Updated: {updated_count}, Skipped: {skipped_count}")
                print(f"  💾 Saving intermediate results...")
                self.save_data()
                print()

        print(f"\n✓ Completed scraping all {total_events} events")
        print(f"  Updated: {updated_count}")
        print(f"  Skipped: {skipped_count}")

    def save_data(self):
        """
        Save updated event data back to event_urls.json
        """
        script_dir = os.path.dirname(os.path.abspath(__file__))
        event_urls_path = os.path.join(script_dir, "event_urls.json")

        try:
            with open(event_urls_path, 'w', encoding='utf-8') as f:
                json.dump(self.event_urls, f, indent=2, ensure_ascii=False)
            print(f"✓ Saved event_urls.json ({len(self.event_urls)} events)")
        except Exception as e:
            print(f"✗ Error saving event_urls.json: {e}")

    def run(self):
        """
        Run the complete scraping process.
        """
        try:
            print(f"\n{'#'*60}")
            print("ADE EVENT DETAILS SCRAPER")
            print(f"{'#'*60}\n")

            # Load existing event URLs
            if not self.load_event_urls():
                return

            # Scrape details for all events
            self.scrape_all_events()

            # Save final data
            print(f"\n{'='*60}")
            print("Saving Final Data")
            print(f"{'='*60}\n")
            self.save_data()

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
    scraper = ADEEventDetailsScraper(headless=True, delay=1.0)
    scraper.run()


if __name__ == "__main__":
    main()
