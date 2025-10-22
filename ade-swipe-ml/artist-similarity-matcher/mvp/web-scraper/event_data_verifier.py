"""
Event Data Verifier
Verifies the data in event_urls.json by scraping each event page and comparing extracted data.

Checks all fields:
- title
- date
- time
- location
- dateEnd (calculated from time logic)
- timeEnd

Outputs a verification report in JSON format.
"""

import json
import time
from datetime import datetime, timedelta
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.common.exceptions import NoSuchElementException
from selenium.webdriver.chrome.options import Options
import os


class EventDataVerifier:
    def __init__(self, headless=True, delay=1.5):
        """
        Initialize the Event Data Verifier.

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

        # Load event data
        self.event_data = {}
        self._load_event_data()

        # Verification results
        self.results = {
            "total_events": 0,
            "verified": 0,
            "errors": 0,
            "discrepancies": [],
            "error_types": {
                "title": 0,
                "date": 0,
                "time": 0,
                "location": 0,
                "dateEnd": 0,
                "timeEnd": 0,
                "page_not_found": 0,
                "extraction_failed": 0
            }
        }

    def _load_event_data(self):
        """Load event data from event_urls.json."""
        script_dir = os.path.dirname(os.path.abspath(__file__))
        event_urls_path = os.path.join(script_dir, "event_urls.json")

        try:
            with open(event_urls_path, 'r', encoding='utf-8') as f:
                self.event_data = json.load(f)
            print(f"✓ Loaded {len(self.event_data)} events from event_urls.json\n")
        except FileNotFoundError:
            print(f"✗ Error: event_urls.json not found")
            self.event_data = {}
        except Exception as e:
            print(f"✗ Error loading event data: {e}")
            self.event_data = {}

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
            return None

    def normalize_string(self, s):
        """Normalize string for comparison (strip whitespace, lowercase)."""
        if s is None:
            return ""
        return s.strip().lower()

    def scrape_event_page(self, event_url):
        """
        Scrape event page and extract all relevant data.

        Args:
            event_url (str): URL of the event page

        Returns:
            dict: Extracted event data or None if extraction fails
        """
        try:
            self.driver.get(event_url)
            time.sleep(self.delay)

            extracted_data = {}

            # Extract title (simple h1 selector works)
            try:
                title_element = self.driver.find_element(By.CSS_SELECTOR, "h1")
                extracted_data["title"] = title_element.text.strip()
            except NoSuchElementException:
                extracted_data["title"] = None

            # Extract location, date, and time from info bar
            info_bar_items = self.driver.find_elements(By.CSS_SELECTOR, "div.ade-info-bar__item")

            for item in info_bar_items:
                try:
                    # Get the full text of the item
                    item_text = item.text.strip()
                    lines = item_text.split('\n')

                    if not lines:
                        continue

                    heading_text = lines[0].strip().lower()

                    if heading_text == "location" and len(lines) >= 2:
                        # Extract location (second line, before | separator if exists)
                        location_text = lines[1].strip()
                        if ' | ' in location_text:
                            location_name = location_text.split(' | ')[0].strip()
                        else:
                            location_name = location_text
                        extracted_data["location"] = location_name

                    elif heading_text == "date" and len(lines) >= 3:
                        # Extract date (second line)
                        date_str = lines[1].strip()
                        extracted_data["date_raw"] = date_str

                        # Parse date for display format (e.g., "Thursday, October 23")
                        date_obj = self.parse_date_string(date_str)
                        if date_obj:
                            extracted_data["date"] = date_obj.strftime("%A, %B %-d").replace(" 0", " ")
                        else:
                            extracted_data["date"] = None

                        # Extract time range (third line, format: "16:00 - 21:00")
                        time_range = lines[2].strip()

                        # Parse time range
                        if ' - ' in time_range:
                            start_time, end_time = time_range.split(' - ')
                            extracted_data["time"] = start_time.strip()
                            extracted_data["timeEnd"] = end_time.strip()

                            # Calculate end date
                            if date_obj and extracted_data.get("time") and extracted_data.get("timeEnd"):
                                extracted_data["dateEnd"] = self.calculate_end_date(
                                    date_obj,
                                    extracted_data["time"],
                                    extracted_data["timeEnd"]
                                )

                except (NoSuchElementException, IndexError):
                    continue

            return extracted_data

        except Exception as e:
            return None

    def compare_event_data(self, event_id, stored_data, extracted_data):
        """
        Compare stored data with extracted data and record discrepancies.

        Args:
            event_id (str): Event ID
            stored_data (dict): Data from event_urls.json
            extracted_data (dict): Data scraped from website

        Returns:
            bool: True if data matches, False if discrepancies found
        """
        if extracted_data is None:
            self.results["errors"] += 1
            self.results["error_types"]["extraction_failed"] += 1
            self.results["discrepancies"].append({
                "event_id": event_id,
                "url": stored_data.get("url"),
                "error": "extraction_failed",
                "details": "Failed to extract data from page"
            })
            return False

        discrepancies = {}

        # Compare each field
        fields_to_check = ["title", "date", "time", "location", "timeEnd", "dateEnd"]

        for field in fields_to_check:
            stored_value = stored_data.get(field)
            extracted_value = extracted_data.get(field)

            # Normalize for comparison
            stored_normalized = self.normalize_string(stored_value)
            extracted_normalized = self.normalize_string(extracted_value)

            if stored_normalized != extracted_normalized:
                discrepancies[field] = {
                    "stored": stored_value,
                    "extracted": extracted_value
                }
                self.results["error_types"][field] += 1

        if discrepancies:
            self.results["errors"] += 1
            self.results["discrepancies"].append({
                "event_id": event_id,
                "url": stored_data.get("url"),
                "title": stored_data.get("title"),
                "discrepancies": discrepancies
            })
            return False
        else:
            self.results["verified"] += 1
            return True

    def verify_all_events(self):
        """Verify all events in event_urls.json."""
        print(f"{'='*60}")
        print("EVENT DATA VERIFICATION")
        print(f"{'='*60}\n")

        total_events = len(self.event_data)
        self.results["total_events"] = total_events

        for idx, (event_id, stored_data) in enumerate(self.event_data.items(), 1):
            event_url = stored_data.get("url")
            event_title = stored_data.get("title", "Unknown")

            print(f"[{idx}/{total_events}] {event_title}")

            # Scrape event page
            extracted_data = self.scrape_event_page(event_url)

            # Compare data
            is_match = self.compare_event_data(event_id, stored_data, extracted_data)

            if is_match:
                print(f"    ✓ Verified")
            else:
                print(f"    ✗ Discrepancies found")

            # Progress update and save every 50 events
            if idx % 50 == 0:
                print(f"\n  Progress: {idx}/{total_events} events processed")
                print(f"  Verified: {self.results['verified']}, Errors: {self.results['errors']}")
                print(f"  💾 Saving intermediate results...")
                self.save_report()
                print()

        print(f"\n{'='*60}")
        print("VERIFICATION COMPLETE")
        print(f"{'='*60}")
        print(f"Total Events: {self.results['total_events']}")
        print(f"Verified: {self.results['verified']}")
        print(f"Errors: {self.results['errors']}")
        print(f"\nError Breakdown:")
        for error_type, count in self.results["error_types"].items():
            if count > 0:
                print(f"  {error_type}: {count}")

    def save_report(self):
        """Save verification report to JSON file."""
        script_dir = os.path.dirname(os.path.abspath(__file__))
        report_path = os.path.join(script_dir, "verification_report.json")

        with open(report_path, 'w', encoding='utf-8') as f:
            json.dump(self.results, f, indent=2, ensure_ascii=False)

    def run(self):
        """Run the complete verification process."""
        try:
            if not self.event_data:
                print("✗ No event data loaded. Exiting.")
                return

            self.verify_all_events()

            # Save final report
            print(f"\n{'='*60}")
            print("Saving Final Report")
            print(f"{'='*60}\n")
            self.save_report()
            print(f"✓ Saved verification_report.json")

        except Exception as e:
            print(f"\n✗ Critical error: {e}")
            import traceback
            traceback.print_exc()

        finally:
            # Close the browser
            self.driver.quit()
            print("\nBrowser closed.")


def main():
    """Main entry point for the verifier."""
    verifier = EventDataVerifier(
        headless=True,
        delay=1.5
    )
    verifier.run()


if __name__ == "__main__":
    main()
