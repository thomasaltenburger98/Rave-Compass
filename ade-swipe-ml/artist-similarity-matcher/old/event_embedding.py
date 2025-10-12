#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Event Embedding Builder (MVP - Phase 1)
- Aggregiert Artist-Embeddings zu Event-Vektoren
- Mean Aggregation mit optionaler Headliner-Gewichtung
- Speichert Event-Vektoren und Index

Usage:
    python event_embedding.py
"""

import os
import re
import json
from typing import List, Dict, Any, Optional, Tuple
import numpy as np

ROOT_DIR = os.path.dirname(__file__)
ARTIST_EMB_DIR = os.path.join(ROOT_DIR, "downloads", "artist_embeddings")
EVENT_EMB_DIR = os.path.join(ROOT_DIR, "downloads", "event_embeddings")
EVENTS_INPUT_FILE = os.path.join(ROOT_DIR, "downloads", "events_input.json")

ARTIST_VECTORS_PATH = os.path.join(ARTIST_EMB_DIR, "artist_vectors.npy")
ARTIST_INDEX_PATH = os.path.join(ARTIST_EMB_DIR, "artist_embeddings_index.json")


def _ensure_dirs() -> None:
    """Erstelle Output-Verzeichnis falls nicht vorhanden."""
    os.makedirs(EVENT_EMB_DIR, exist_ok=True)


def _safe_load_json(path: str) -> Any:
    """Lädt JSON-Datei sicher."""
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        print(f"[WARN] Could not load {path}: {e}")
        return None


def _save_json(path: str, obj: Any) -> None:
    """Speichert JSON-Datei."""
    with open(path, "w", encoding="utf-8") as f:
        json.dump(_convert_numpy_types(obj), f, ensure_ascii=False, indent=2)


def _convert_numpy_types(obj: Any) -> Any:
    """Konvertiert NumPy-Typen zu JSON-kompatiblen Python-Typen."""
    if isinstance(obj, dict):
        return {k: _convert_numpy_types(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_convert_numpy_types(v) for v in obj]
    if isinstance(obj, tuple):
        return tuple(_convert_numpy_types(v) for v in obj)
    if isinstance(obj, (np.floating,)):
        return float(obj)
    if isinstance(obj, (np.integer,)):
        return int(obj)
    if isinstance(obj, np.ndarray):
        return obj.tolist()
    return obj


def _normalize_artist_name(name: str) -> str:
    """Normalisiert Artist-Namen für Matching."""
    if name is None:
        return ""
    s = name.strip().lower()
    s = re.sub(r"\s+", " ", s)
    s = re.sub(r"[^a-z0-9&+\-_' ]", "", s)
    return s


def _to_safe_filename(name: str) -> str:
    """Erstellt sicheren Dateinamen."""
    return re.sub(r"[^\w\-\._]", "_", name)


def _load_artist_embeddings() -> Tuple[np.ndarray, List[str], Dict[str, Any]]:
    """
    Lädt Artist-Vektoren und Index.
    Returns: (vectors, artist_list, index)
    """
    if not os.path.exists(ARTIST_VECTORS_PATH) or not os.path.exists(ARTIST_INDEX_PATH):
        raise FileNotFoundError(
            f"Artist embeddings not found. Expected:\n"
            f"  - {ARTIST_VECTORS_PATH}\n"
            f"  - {ARTIST_INDEX_PATH}\n"
            f"Run artist_embedding.py first."
        )
    
    vectors = np.load(ARTIST_VECTORS_PATH)
    index = _safe_load_json(ARTIST_INDEX_PATH) or {}
    artists = index.get("artists", [])
    
    if vectors.ndim != 2 or len(artists) != vectors.shape[0]:
        raise ValueError("Artist vectors/index mismatch.")
    
    return vectors.astype(np.float32), artists, index


def _find_artist_index(artists: List[str], query: str) -> int:
    """
    Findet Artist-Index im Artist-Array.
    Returns: Index oder -1 wenn nicht gefunden
    """
    norm_query = _normalize_artist_name(query)
    
    # Exakte Übereinstimmung
    for i, a in enumerate(artists):
        if a == query:
            return i
    
    # Case-insensitive
    for i, a in enumerate(artists):
        if a.lower() == query.lower():
            return i
    
    # Normalisiertes Matching
    norm_map: Dict[str, int] = {_normalize_artist_name(a): i for i, a in enumerate(artists)}
    if norm_query in norm_map:
        return norm_map[norm_query]
    
    # Substring-Match
    candidates = [(i, a) for i, a in enumerate(artists) if norm_query in _normalize_artist_name(a)]
    if candidates:
        return candidates[0][0]
    
    # Prefix-Match
    candidates = [(i, a) for i, a in enumerate(artists) if _normalize_artist_name(a).startswith(norm_query)]
    if candidates:
        return candidates[0][0]
    
    return -1


def _aggregate_event_vector(
    artist_vectors: np.ndarray,
    event_artists: List[str],
    all_artists: List[str],
    weights: Optional[Dict[str, float]] = None
) -> Tuple[np.ndarray, List[str], List[str]]:
    """
    Aggregiert Artist-Vektoren zu einem Event-Vektor.
    
    Args:
        artist_vectors: Alle Artist-Vektoren (N × D)
        event_artists: Liste der Artists im Event
        all_artists: Liste aller Artist-Namen (Index zu artist_vectors)
        weights: Optional - Gewichtung pro Artist (z.B. {"Artist Name": 2.0})
    
    Returns:
        (event_vector, matched_artists, missing_artists)
    """
    matched_indices: List[int] = []
    matched_names: List[str] = []
    missing_names: List[str] = []
    artist_weights: List[float] = []
    
    for artist in event_artists:
        idx = _find_artist_index(all_artists, artist)
        if idx >= 0:
            matched_indices.append(idx)
            matched_names.append(all_artists[idx])
            # Gewicht für diesen Artist
            weight = weights.get(artist, 1.0) if weights else 1.0
            artist_weights.append(weight)
        else:
            missing_names.append(artist)
            print(f"[WARN] Artist '{artist}' not found in embeddings")
    
    if not matched_indices:
        # Kein Artist gefunden - Null-Vektor zurückgeben
        vector_dim = artist_vectors.shape[1]
        return np.zeros(vector_dim, dtype=np.float32), [], missing_names
    
    # Extrahiere Vektoren
    selected_vectors = artist_vectors[matched_indices]  # (K × D)
    
    # Gewichteter Mittelwert
    if weights:
        weights_array = np.array(artist_weights, dtype=np.float32).reshape(-1, 1)
        event_vector = np.sum(selected_vectors * weights_array, axis=0) / np.sum(weights_array)
    else:
        event_vector = np.mean(selected_vectors, axis=0)
    
    return event_vector.astype(np.float32), matched_names, missing_names


def _load_events_from_input() -> List[Dict[str, Any]]:
    """
    Lädt Event-Daten aus events_input.json.
    
    Expected format:
    {
      "events": [
        {
          "event_id": "ade2024_awakenings",
          "event_name": "Awakenings ADE 2024",
          "artists": ["Nina Kraviz", "Adam Beyer", "Amelie Lens"],
          "headliners": ["Nina Kraviz", "Adam Beyer"],  # optional
          "metadata": {...}  # optional
        }
      ]
    }
    """
    if not os.path.exists(EVENTS_INPUT_FILE):
        print(f"[INFO] No events_input.json found at {EVENTS_INPUT_FILE}")
        print("[INFO] Creating example file...")
        _create_example_events_file()
        return []
    
    data = _safe_load_json(EVENTS_INPUT_FILE)
    if not data or "events" not in data:
        print("[WARN] Invalid events_input.json format. Expected {'events': [...]}")
        return []
    
    return data.get("events", [])


def _create_example_events_file() -> None:
    """Erstellt eine Beispiel-Datei für Events."""
    example = {
        "events": [
            {
                "event_id": "example_event_1",
                "event_name": "Example Techno Night",
                "artists": ["Vini Vici", "Astrix", "Ace Ventura"],
                "headliners": ["Vini Vici"],
                "metadata": {
                    "date": "2024-10-15",
                    "venue": "Example Club",
                    "city": "Amsterdam"
                }
            },
            {
                "event_id": "example_event_2",
                "event_name": "Example House Night",
                "artists": ["CamelPhat & Kölsch"],
                "headliners": ["CamelPhat & Kölsch"],
                "metadata": {
                    "date": "2024-10-16",
                    "venue": "Example Arena",
                    "city": "Amsterdam"
                }
            }
        ]
    }
    _save_json(EVENTS_INPUT_FILE, example)
    print(f"[INFO] Created example file: {EVENTS_INPUT_FILE}")
    print("[INFO] Please edit this file with your actual events.")


def _build_event_embeddings(
    events: List[Dict[str, Any]],
    artist_vectors: np.ndarray,
    all_artists: List[str],
    use_headliner_weighting: bool = True
) -> Tuple[np.ndarray, List[Dict[str, Any]]]:
    """
    Baut Event-Vektoren für alle Events.
    
    Returns:
        (event_vectors, event_metadata)
    """
    event_vectors: List[np.ndarray] = []
    event_metadata: List[Dict[str, Any]] = []
    
    for event in events:
        event_id = event.get("event_id", "unknown")
        event_name = event.get("event_name", "Unknown Event")
        artists = event.get("artists", [])
        headliners = event.get("headliners", [])
        metadata = event.get("metadata", {})
        
        # Gewichtung erstellen (Headliner = 2.0, andere = 1.0)
        weights = None
        if use_headliner_weighting and headliners:
            weights = {}
            for artist in artists:
                weights[artist] = 2.0 if artist in headliners else 1.0
        
        # Aggregiere Event-Vektor
        event_vector, matched, missing = _aggregate_event_vector(
            artist_vectors, artists, all_artists, weights
        )
        
        if matched:
            event_vectors.append(event_vector)
            event_metadata.append({
                "event_id": event_id,
                "event_name": event_name,
                "artists": artists,
                "headliners": headliners,
                "matched_artists": matched,
                "missing_artists": missing,
                "num_artists": len(artists),
                "num_matched": len(matched),
                "metadata": metadata
            })
            print(f"✓ Event '{event_name}': {len(matched)}/{len(artists)} artists matched")
        else:
            print(f"✗ Event '{event_name}': No artists matched, skipping")
    
    if not event_vectors:
        return np.zeros((0, artist_vectors.shape[1]), dtype=np.float32), []
    
    return np.stack(event_vectors, axis=0), event_metadata


def main() -> None:
    """Hauptfunktion für Event-Embedding-Generierung."""
    print("="*60)
    print("🎪 EVENT EMBEDDING BUILDER (MVP)")
    print("="*60)
    
    _ensure_dirs()
    
    # 1. Lade Artist-Embeddings
    print("\n[1/4] Loading artist embeddings...")
    try:
        artist_vectors, all_artists, artist_index = _load_artist_embeddings()
        print(f"  ✓ Loaded {len(all_artists)} artists, vector dim: {artist_vectors.shape[1]}")
    except Exception as e:
        print(f"  ✗ Error: {e}")
        return
    
    # 2. Lade Event-Daten
    print("\n[2/4] Loading events...")
    events = _load_events_from_input()
    if not events:
        print("  ✗ No events to process")
        return
    print(f"  ✓ Loaded {len(events)} events")
    
    # 3. Baue Event-Embeddings
    print("\n[3/4] Building event embeddings...")
    event_vectors, event_metadata = _build_event_embeddings(
        events, artist_vectors, all_artists, use_headliner_weighting=True
    )
    
    if event_vectors.shape[0] == 0:
        print("  ✗ No valid event embeddings created")
        return
    
    print(f"  ✓ Created {event_vectors.shape[0]} event embeddings")
    
    # 4. Speichere Outputs
    print("\n[4/4] Saving outputs...")
    
    # Speichere Vektoren
    vectors_path = os.path.join(EVENT_EMB_DIR, "event_vectors.npy")
    np.save(vectors_path, event_vectors)
    print(f"  ✓ Saved: {vectors_path}")
    
    # Speichere Index
    index = {
        "num_events": int(event_vectors.shape[0]),
        "vector_dim": int(event_vectors.shape[1]),
        "events": [
            {
                "index": i,
                "event_id": meta["event_id"],
                "event_name": meta["event_name"],
                "num_artists": meta["num_artists"],
                "num_matched": meta["num_matched"]
            }
            for i, meta in enumerate(event_metadata)
        ]
    }
    index_path = os.path.join(EVENT_EMB_DIR, "event_embeddings_index.json")
    _save_json(index_path, index)
    print(f"  ✓ Saved: {index_path}")
    
    # Speichere per-Event Details
    for i, meta in enumerate(event_metadata):
        event_id = meta["event_id"]
        safe_id = _to_safe_filename(event_id)
        
        detail = {
            "event_id": event_id,
            "event_name": meta["event_name"],
            "artists": meta["artists"],
            "headliners": meta["headliners"],
            "matched_artists": meta["matched_artists"],
            "missing_artists": meta["missing_artists"],
            "num_artists": meta["num_artists"],
            "num_matched": meta["num_matched"],
            "metadata": meta["metadata"],
            "vector_index": i
        }
        
        detail_path = os.path.join(EVENT_EMB_DIR, f"{safe_id}_embedding.json")
        _save_json(detail_path, detail)
        print(f"  ✓ Saved: {safe_id}_embedding.json")
    
    print("\n" + "="*60)
    print("✅ EVENT EMBEDDINGS CREATED SUCCESSFULLY")
    print("="*60)
    print(f"\nOutputs:")
    print(f"  - Event vectors: {vectors_path}")
    print(f"  - Index: {index_path}")
    print(f"  - Details: {EVENT_EMB_DIR}/<event_id>_embedding.json")
    print(f"\nNext steps:")
    print(f"  - Use get_similar_events.py to find similar events")
    print(f"  - Compare user embeddings with event embeddings for recommendations")


if __name__ == "__main__":
    main()
