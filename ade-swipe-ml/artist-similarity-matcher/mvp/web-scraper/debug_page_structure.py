"""
Debug script to inspect page structure
"""

import time
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.options import Options

# Setup Chrome
chrome_options = Options()
chrome_options.add_argument("--no-sandbox")
chrome_options.add_argument("--disable-dev-shm-usage")

driver = webdriver.Chrome(options=chrome_options)

# Test URL from event_urls.json
test_url = "https://www.amsterdam-dance-event.nl/en/program/2025/vril-wata-igarashi-pres-phantom-circuits-live/2707354/"

print(f"Loading: {test_url}\n")
driver.get(test_url)
time.sleep(3)

print("=" * 60)
print("PAGE SOURCE (first 2000 chars):")
print("=" * 60)
print(driver.page_source[:2000])
print("\n")

print("=" * 60)
print("Searching for title element...")
print("=" * 60)

# Try different selectors for title
title_selectors = [
    "h1.ade-event-header__title",
    "h1",
    ".ade-event-header__title",
    "[class*='title']",
    "[class*='event-header']"
]

for selector in title_selectors:
    try:
        elements = driver.find_elements(By.CSS_SELECTOR, selector)
        if elements:
            print(f"\n✓ Found with '{selector}':")
            for elem in elements[:3]:  # Show first 3
                print(f"  - {elem.text[:100]}")
    except Exception as e:
        print(f"✗ Error with '{selector}': {e}")

print("\n" + "=" * 60)
print("Searching for location/info elements...")
print("=" * 60)

# Try different selectors for info bar
info_selectors = [
    "div.ade-info-bar__item",
    ".ade-info-bar",
    "[class*='info-bar']",
    "[class*='location']",
    "[class*='date']"
]

for selector in info_selectors:
    try:
        elements = driver.find_elements(By.CSS_SELECTOR, selector)
        if elements:
            print(f"\n✓ Found {len(elements)} with '{selector}':")
            for elem in elements[:2]:  # Show first 2
                print(f"  - {elem.text[:150]}")
    except Exception as e:
        print(f"✗ Error with '{selector}': {e}")

# Keep browser open for manual inspection
input("\nPress Enter to close browser...")
driver.quit()
