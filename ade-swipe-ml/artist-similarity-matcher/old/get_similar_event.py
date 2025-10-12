#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Get Similar Events
- Loads event embeddings
- Computes cosine similarity between events
- Returns top-k most similar events

Usage:
  python3 get_similar_event.py "ade2024_awakenings_mainstage" --top 5
"""

import os
import re
import argparse
import json
from typing import List, Tuple, Dict

import numpy as np

ROOT_DIR = os.path.dirname(__file__)
DOWNLOADS_DIR = os.path.join(ROOT_DIR, "downloads")
EVENT_EMB_DIR = os.path.join(DOWNLOADS_DIR, "event_embeddings")
VECTORS_PATH = os.path.join(EVENT_EMB_DIR, "event_vectors.npy")
INDEX_PATH = os.path.join(EVENT_EMB_DIR, "event_embeddings_index.json")


def _safe_load_json(path: str) -> any:
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        print(f"[ERROR] Failed to load {path}: {e}")
        return None


def _normalize_event_id(event_id: str) -> str:
    """Normalize event ID for matching."""
    if event_id is None:
        return ""
    s = event_id.strip().lower()
    s = re.sub(r"\s+", "_", s)
    s = re.sub(r"[^a-z0-9_\-]", "", s)
    return s


def _load_event_embeddings() -> Tuple[np.ndarray, List[Dict], Dict]:
    """Load event vectors and index."""
    if not os.path.exists(VECTORS_PATH) or not os.path.exists(INDEX_PATH):
        raise FileNotFoundError(
            f"Event embeddings not found. Expected {VECTORS_PATH} and {INDEX_PATH}. "
            f"Run event_embedding.py first.")
    
    vectors = np.load(VECTORS_PATH)
    index = _safe_load_json(INDEX_PATH)
    
    if index is None:
        raise ValueError("Failed to load event embeddings index.")
    
    events = index.get("events", [])
    
    if vectors.ndim != 2 or len(events) != vectors.shape[0]:
        raise ValueError(
            f"Vectors/event index mismatch: vectors shape {vectors.shape}, "
            f"but {len(events)} events in index.")
    
    return vectors.astype(np.float32), events, index


def _find_event_index(events: List[Dict], query: str) -> int:
    """Find event index by ID or name (fuzzy matching)."""
    norm_query = _normalize_event_id(query)
    
    # Exact match by event_id
    for i, e in enumerate(events):
        event_id = e.get("event_id", "")
        if event_id == query:
            return i
    
    # Case-insensitive match by event_id
    for i, e in enumerate(events):
        event_id = e.get("event_id", "")
        if event_id.lower() == query.lower():
            return i
    
    # Normalized match by event_id
    for i, e in enumerate(events):
        event_id = e.get("event_id", "")
        if _normalize_event_id(event_id) == norm_query:
            return i
    
    # Match by event_name (case-insensitive)
    for i, e in enumerate(events):
        event_name = e.get("event_name", "")
        if event_name.lower() == query.lower():
            return i
    
    # Contains match in event_name
    for i, e in enumerate(events):
        event_name = e.get("event_name", "").lower()
        if query.lower() in event_name:
            return i
    
    return -1


def _cosine_similarity_matrix(x: np.ndarray, y: np.ndarray) -> np.ndarray:
    """Compute cosine similarity between rows of x and y."""
    x_norm = x / (np.linalg.norm(x, axis=1, keepdims=True) + 1e-12)
    y_norm = y / (np.linalg.norm(y, axis=1, keepdims=True) + 1e-12)
    return np.matmul(x_norm, y_norm.T)


def get_similar_events(event_id: str, top_k: int = 5) -> List[Tuple[Dict, float]]:
    """
    Find similar events by cosine similarity.
    
    Args:
        event_id: Event ID or name to query
        top_k: Number of similar events to return
    
    Returns:
        List of (event_data, similarity_score) tuples
    """
    vectors, events, index = _load_event_embeddings()
    
    if vectors.shape[0] == 0 or len(events) == 0:
        print("[WARN] No events found in embeddings.")
        return []
    
    idx = _find_event_index(events, event_id)
    if idx < 0:
        available = [e.get("event_id", "unknown") for e in events[:5]]
        raise ValueError(
            f"Event '{event_id}' not found in embeddings. "
            f"Available events (showing first 5): {', '.join(available)}")
    
    query_vec = vectors[idx:idx+1, :]
    sims = _cosine_similarity_matrix(query_vec, vectors).flatten()
    
    # Sort by similarity (excluding self)
    order = np.argsort(-sims)
    results: List[Tuple[Dict, float]] = []
    
    for j in order:
        if j == idx:
            continue
        results.append((events[j], float(sims[j])))
        if len(results) >= top_k:
            break
    
    return results


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Find similar events by cosine similarity over aggregated embeddings.")
    parser.add_argument("event", type=str, nargs="?", default=None,
                       help="Event ID or name to query")
    parser.add_argument("--top", type=int, default=5,
                       help="Number of similar events to return")
    args = parser.parse_args()
    
    # Load index to show available events if no query
    if args.event is None:
        try:
            _, events, _ = _load_event_embeddings()
            print("Available events:")
            for i, e in enumerate(events, start=1):
                event_id = e.get("event_id", "unknown")
                event_name = e.get("event_name", "Unknown")
                num_artists = e.get("num_artists_matched", 0)
                print(f"{i:2d}. {event_id:<35} | {event_name:<40} | {num_artists} artists")
            print(f"\nUsage: python3 {os.path.basename(__file__)} <event_id> --top 5")
        except Exception as e:
            print(f"[ERROR] {e}")
        return
    
    # Find similar events
    try:
        similar = get_similar_events(args.event, top_k=args.top)
        
        # Load query event for display
        _, events, _ = _load_event_embeddings()
        idx = _find_event_index(events, args.event)
        query_event = events[idx]
        
        print(f"\nQuery event: {query_event.get('event_name', 'Unknown')}")
        print(f"Event ID: {query_event.get('event_id', 'unknown')}")
        print(f"Lineup: {', '.join(query_event.get('matched_artists', [])[:5])}"
              + ("..." if len(query_event.get('matched_artists', [])) > 5 else ""))
        print(f"Cohesion: {query_event.get('diversity_metrics', {}).get('cohesion_score', 0):.3f}")
        
        print(f"\nSimilar events:")
        for i, (event_data, score) in enumerate(similar, start=1):
            event_name = event_data.get("event_name", "Unknown")
            event_id = event_data.get("event_id", "unknown")
            lineup = event_data.get("matched_artists", [])
            cohesion = event_data.get("diversity_metrics", {}).get("cohesion_score", 0)
            
            print(f"{i:2d}. {event_name:<40} | cosine={score:+.4f}")
            print(f"    ID: {event_id}")
            print(f"    Lineup: {', '.join(lineup[:5])}" + ("..." if len(lineup) > 5 else ""))
            print(f"    Cohesion: {cohesion:.3f}")
            print()
        
    except Exception as e:
        print(f"[ERROR] {e}")


if __name__ == "__main__":
    main()
