# -*- coding: utf-8 -*-
"""Quick test to verify scraping works"""

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.options import Options
import time

chrome_options = Options()
chrome_options.add_argument("--headless")

driver = webdriver.Chrome(options=chrome_options)

test_url = "https://www.amsterdam-dance-event.nl/en/program/2025/vril-wata-igarashi-pres-phantom-circuits-live/2707354/"

print(f"Loading: {test_url}")
driver.get(test_url)
time.sleep(3)

print("\nLooking for ade-info-bar__item elements...")
info_items = driver.find_elements(By.CSS_SELECTOR, "div.ade-info-bar__item")
print(f"Found {len(info_items)} info bar items")

for i, item in enumerate(info_items):
    try:
        heading = item.find_element(By.CSS_SELECTOR, "h2.ade-info-bar__heading")
        print(f"\nItem {i}: {heading.text}")
        print(f"  'location' in text.lower(): {'location' in heading.text.lower()}")

        if "location" in heading.text.lower():
            print("  -> FOUND LOCATION!")
            data_div = item.find_element(By.CSS_SELECTOR, "div.ade-info-bar__data")
            links = data_div.find_elements(By.CSS_SELECTOR, "a.ade-info-bar__data-link")
            print(f"  -> Found {len(links)} links")
            for j, link in enumerate(links):
                print(f"     Link {j}: {link.text} -> {link.get_attribute('href')}")
    except Exception as e:
        print(f"  Error: {e}")

driver.quit()
print("\nDone!")
