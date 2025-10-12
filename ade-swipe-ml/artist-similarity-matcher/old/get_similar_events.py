#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Get Similar Events
- Findet ähnliche Events basierend auf Event-Embeddings
- Verwendet Cosine Similarity

Usage:
    python get_similar_events.py "Example Techno Night" --top 5
"""

import os
import re
import argparse
import json
from typing import List, Tuple, Dict, Any
import numpy as np

ROOT_DIR = os.path.dirname(__file__)
EVENT_EMB_DIR = os.path.join(ROOT_DIR, "downloads", "event_embeddings")
VECTORS_PATH = os.path.join(EVENT_EMB_DIR, "event_vectors.npy")
INDEX_PATH = os.path.join(EVENT_EMB_DIR, "event_embeddings_index.json")


def _safe_load_json(path: str) -> Any:
    """Lädt JSON-Datei sicher."""
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def _normalize_name(name: str) -> str:
    """Normalisiert Namen für Matching."""
    if name is None:
        return ""
    s = name.strip().lower()
    s = re.sub(r"\s+", " ", s)
    s = re.sub(r"[^a-z0-9&+\-_' ]", "", s)
    return s


def _load_embeddings() -> Tuple[np.ndarray, List[Dict[str, Any]], Dict[str, Any]]:
    """
    Lädt Event-Vektoren und Index.
    Returns: (vectors, events_list, index)
    """
    if not os.path.exists(VECTORS_PATH) or not os.path.exists(INDEX_PATH):
        raise FileNotFoundError(
            f"Event embeddings not found. Expected:\n"
            f"  - {VECTORS_PATH}\n"
            f"  - {INDEX_PATH}\n"
            f"Run event_embedding.py first."
        )
    
    vectors = np.load(VECTORS_PATH)
    index = _safe_load_json(INDEX_PATH) or {}
    events = index.get("events", [])
    
    if vectors.ndim != 2 or len(events) != vectors.shape[0]:
        raise ValueError("Event vectors/index mismatch.")
    
    return vectors.astype(np.float32), events, index


def _cosine_similarity_matrix(x: np.ndarray, y: np.ndarray) -> np.ndarray:
    """Berechnet Cosine Similarity zwischen zwei Vektor-Mengen."""
    x_norm = x / (np.linalg.norm(x, axis=1, keepdims=True) + 1e-12)
    y_norm = y / (np.linalg.norm(y, axis=1, keepdims=True) + 1e-12)
    return np.matmul(x_norm, y_norm.T)


def _find_event_index(events: List[Dict[str, Any]], query: str) -> int:
    """
    Findet Event-Index basierend auf Query.
    Sucht in event_id und event_name.
    Returns: Index oder -1 wenn nicht gefunden
    """
    norm_query = _normalize_name(query)
    
    # Exakte Übereinstimmung (event_id)
    for i, e in enumerate(events):
        if e.get("event_id", "") == query:
            return i
    
    # Exakte Übereinstimmung (event_name)
    for i, e in enumerate(events):
        if e.get("event_name", "") == query:
            return i
    
    # Case-insensitive (event_id)
    for i, e in enumerate(events):
        if e.get("event_id", "").lower() == query.lower():
            return i
    
    # Case-insensitive (event_name)
    for i, e in enumerate(events):
        if e.get("event_name", "").lower() == query.lower():
            return i
    
    # Normalisiertes Matching (event_id oder event_name)
    for i, e in enumerate(events):
        norm_id = _normalize_name(e.get("event_id", ""))
        norm_name = _normalize_name(e.get("event_name", ""))
        if norm_query == norm_id or norm_query == norm_name:
            return i
    
    # Substring-Match (event_name)
    candidates = []
    for i, e in enumerate(events):
        norm_name = _normalize_name(e.get("event_name", ""))
        if norm_query in norm_name:
            candidates.append((i, e))
    if candidates:
        return candidates[0][0]
    
    # Substring-Match (event_id)
    for i, e in enumerate(events):
        norm_id = _normalize_name(e.get("event_id", ""))
        if norm_query in norm_id:
            return i
    
    return -1


def get_similar_events(event_query: str, top_k: int = 5) -> List[Tuple[str, str, float]]:
    """
    Findet ähnliche Events.
    
    Args:
        event_query: Event-Name oder Event-ID
        top_k: Anzahl der ähnlichsten Events
    
    Returns:
        List of (event_id, event_name, similarity_score)
    """
    vectors, events, index = _load_embeddings()
    
    if vectors.size == 0 or len(events) == 0:
        return []
    
    idx = _find_event_index(events, event_query)
    if idx < 0:
        available = [f"{e.get('event_id')} ({e.get('event_name')})" for e in events]
        raise ValueError(
            f"Event '{event_query}' not found in embeddings.\n"
            f"Available events:\n  - " + "\n  - ".join(available)
        )
    
    query_vec = vectors[idx:idx+1, :]
    sims = _cosine_similarity_matrix(query_vec, vectors).flatten()
    
    order = np.argsort(-sims)
    results: List[Tuple[str, str, float]] = []
    for j in order:
        if j == idx:
            continue
        event = events[j]
        results.append((
            event.get("event_id", "unknown"),
            event.get("event_name", "Unknown Event"),
            float(sims[j])
        ))
        if len(results) >= top_k:
            break
    
    return results


def main() -> None:
    p = argparse.ArgumentParser(description="Find similar events by cosine similarity.")
    p.add_argument("event", type=str, nargs="?", default=None, help="Event name or ID")
    p.add_argument("--top", type=int, default=5, help="Number of similar events to return")
    args = p.parse_args()
    
    if not args.event:
        # Zeige verfügbare Events
        try:
            vectors, events, index = _load_embeddings()
            print("\n🎪 Available Events:")
            print("="*60)
            for e in events:
                print(f"  - {e.get('event_name')} (ID: {e.get('event_id')})")
                print(f"    Artists: {e.get('num_matched')}/{e.get('num_artists')}")
            print("\nUsage: python get_similar_events.py \"<event_name>\" --top 5")
        except Exception as e:
            print(f"Error: {e}")
        return
    
    try:
        sims = get_similar_events(args.event, top_k=args.top)
        print(f"\n🎪 Query Event: {args.event}")
        print("="*60)
        print("Similar Events:")
        print("-"*60)
        for i, (event_id, event_name, score) in enumerate(sims, start=1):
            print(f"{i:2d}. {event_name:<40} | similarity: {score:+.4f}")
            print(f"    ID: {event_id}")
    except Exception as e:
        print(f"Error: {e}")


if __name__ == "__main__":
    main()
