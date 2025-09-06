#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Artist Embedding Builder
- Reads song-level analyses from ./downloads/*_analysis.json or ./downloads/*_summary.json
- Aggregates labels (with scores) and audio features per artist
- Builds consistent artist vectors (concatenated facet label means + numeric features)
- Writes:
  - ./downloads/artist_embeddings/artist_vectors.npy (N_artists x D)
  - ./downloads/artist_embeddings/artist_embeddings_index.json (vocab + feature order + artists)
  - ./downloads/artist_embeddings/<ARTIST>_embedding.json (per-artist breakdown)
"""

import os
import re
import json
import glob
from collections import defaultdict
from typing import Dict, List, Tuple, Any

import numpy as np


DOWNLOADS_DIR = os.path.join(os.path.dirname(__file__), "downloads")
OUT_DIR = os.path.join(DOWNLOADS_DIR, "artist_embeddings")
FACETS = ["genre", "mood", "vocal", "context", "character"]


def _safe_mkdir(path: str) -> None:
    os.makedirs(path, exist_ok=True)


def _safe_load_json(path: str) -> Any:
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def _to_safe_filename(name: str) -> str:
    return re.sub(r"[^\w\-\._]", "_", name)


def _is_number(x: Any) -> bool:
    return isinstance(x, (int, float, np.integer, np.floating))


def _collect_song_analyses() -> List[Dict[str, Any]]:
    """Collect song-level analyses across downloads.
    Returns a list of song dicts with at least keys: artist, audio_features, labels.
    """
    songs: List[Dict[str, Any]] = []

    summary_files = glob.glob(os.path.join(DOWNLOADS_DIR, "*_summary.json"))
    analysis_files = glob.glob(os.path.join(DOWNLOADS_DIR, "*_analysis.json"))

    # Prefer summaries if present; they already group songs by artist
    if summary_files:
        for p in summary_files:
            data = _safe_load_json(p)
            if not data:
                continue
            items = data.get("songs") or []
            for s in items:
                artist = s.get("artist") or data.get("artist") or "Unknown Artist"
                labels = s.get("labels") or {}
                audio_features = s.get("audio_features") or {}
                songs.append({
                    "artist": artist,
                    "labels": labels,
                    "audio_features": audio_features,
                })
    elif analysis_files:
        for p in analysis_files:
            s = _safe_load_json(p)
            if not s:
                continue
            artist = s.get("artist") or "Unknown Artist"
            labels = s.get("labels") or {}
            audio_features = s.get("audio_features") or {}
            songs.append({
                "artist": artist,
                "labels": labels,
                "audio_features": audio_features,
            })
    return songs


def _build_global_vocabs(songs: List[Dict[str, Any]]) -> Dict[str, List[str]]:
    """Build a global label vocabulary per facet observed across all songs."""
    facet_to_labels: Dict[str, set] = {facet: set() for facet in FACETS}
    for s in songs:
        labels = s.get("labels") or {}
        for facet in FACETS:
            entries = labels.get(facet) or []
            # entries can be [[label, score], ...] or [{label: score}, ...] or list of tuples
            for e in entries:
                if isinstance(e, (list, tuple)) and len(e) >= 1:
                    facet_to_labels[facet].add(str(e[0]))
                elif isinstance(e, dict):
                    for k in e.keys():
                        facet_to_labels[facet].add(str(k))
                elif isinstance(e, str):
                    facet_to_labels[facet].add(e)
    # Sort labels for consistency
    return {facet: sorted(list(v)) for facet, v in facet_to_labels.items()}


def _collect_numeric_feature_names(songs: List[Dict[str, Any]]) -> List[str]:
    names: set = set()
    for s in songs:
        feats = s.get("audio_features") or {}
        for k, v in feats.items():
            if _is_number(v):
                names.add(k)
    return sorted(list(names))


def _aggregate_per_artist(songs: List[Dict[str, Any]],
                          global_vocabs: Dict[str, List[str]],
                          numeric_feature_names: List[str]) -> Tuple[Dict[str, Dict[str, Any]], List[str]]:
    """Aggregate song data per artist.

    Returns:
      - artist_data: mapping artist -> { counts, features_mean, features_std, label_means, label_max, label_counts }
      - artist_list: stable ordering of artists
    """
    # Accumulators
    feature_values: Dict[str, Dict[str, List[float]]] = defaultdict(lambda: defaultdict(list))
    facet_label_scores: Dict[str, Dict[str, Dict[str, List[float]]]] = defaultdict(lambda: {facet: defaultdict(list) for facet in FACETS})

    for s in songs:
        artist = s.get("artist") or "Unknown Artist"
        feats = s.get("audio_features") or {}
        labels = s.get("labels") or {}

        # Numeric features
        for fname in numeric_feature_names:
            val = feats.get(fname)
            if _is_number(val):
                feature_values[artist][fname].append(float(val))

        # Labels: record scores for each (label, score)
        for facet in FACETS:
            entries = labels.get(facet) or []
            for e in entries:
                if isinstance(e, (list, tuple)) and len(e) >= 2 and _is_number(e[1]):
                    label_name = str(e[0])
                    score_val = float(e[1])
                    facet_label_scores[artist][facet][label_name].append(score_val)
                elif isinstance(e, dict):
                    for k, v in e.items():
                        if _is_number(v):
                            facet_label_scores[artist][facet][str(k)].append(float(v))
                elif isinstance(e, str):
                    # If score is not provided, count as 1.0 presence
                    facet_label_scores[artist][facet][e].append(1.0)

    # Build aggregated statistics
    artist_data: Dict[str, Dict[str, Any]] = {}
    for artist in sorted(set(list(feature_values.keys()) + list(facet_label_scores.keys()))):
        # Features
        f_means: Dict[str, float] = {}
        f_stds: Dict[str, float] = {}
        song_counts: Dict[str, int] = {}
        for fname in numeric_feature_names:
            vals = feature_values[artist].get(fname, [])
            if vals:
                f_means[fname] = float(np.mean(vals))
                f_stds[fname] = float(np.std(vals))
                song_counts[fname] = len(vals)
            else:
                f_means[fname] = 0.0
                f_stds[fname] = 0.0
                song_counts[fname] = 0

        # Labels per facet
        label_means: Dict[str, Dict[str, float]] = {facet: {} for facet in FACETS}
        label_max: Dict[str, Dict[str, float]] = {facet: {} for facet in FACETS}
        label_counts: Dict[str, Dict[str, int]] = {facet: {} for facet in FACETS}
        for facet in FACETS:
            for label in global_vocabs.get(facet, []):
                scores = facet_label_scores[artist][facet].get(label, [])
                if scores:
                    label_means[facet][label] = float(np.mean(scores))
                    label_max[facet][label] = float(np.max(scores))
                    label_counts[facet][label] = int(len(scores))
                else:
                    label_means[facet][label] = 0.0
                    label_max[facet][label] = 0.0
                    label_counts[facet][label] = 0

        artist_data[artist] = {
            "features_mean": f_means,
            "features_std": f_stds,
            "features_count": song_counts,
            "label_means": label_means,
            "label_max": label_max,
            "label_counts": label_counts,
            "num_songs": max(song_counts.values()) if song_counts else 0,
        }

    return artist_data, sorted(list(artist_data.keys()))


def _build_artist_vectors(artist_data: Dict[str, Dict[str, Any]],
                          artist_list: List[str],
                          global_vocabs: Dict[str, List[str]],
                          numeric_feature_names: List[str]) -> np.ndarray:
    """Concatenate facet label means (by global vocab) and numeric feature means into a vector per artist."""
    # Stable orders
    facet_order = FACETS
    label_orders = {facet: global_vocabs.get(facet, []) for facet in facet_order}
    feature_order = numeric_feature_names

    vectors: List[np.ndarray] = []
    for artist in artist_list:
        a = artist_data[artist]
        parts: List[np.ndarray] = []
        # Facet label means
        for facet in facet_order:
            labels = label_orders[facet]
            vals = [a["label_means"][facet].get(lbl, 0.0) for lbl in labels]
            parts.append(np.asarray(vals, dtype=np.float32))
        # Numeric features (means)
        feat_vals = [a["features_mean"].get(fname, 0.0) for fname in feature_order]
        parts.append(np.asarray(feat_vals, dtype=np.float32))
        vector = np.concatenate(parts, axis=0) if parts else np.zeros((0,), dtype=np.float32)
        vectors.append(vector)

    if not vectors:
        return np.zeros((0, 0), dtype=np.float32)

    # Stack into (N, D)
    lengths = [v.shape[0] for v in vectors]
    if len(set(lengths)) != 1:
        # Should not happen, but guard by padding to max length
        max_len = max(lengths)
        padded = []
        for v in vectors:
            if v.shape[0] < max_len:
                pad = np.zeros((max_len - v.shape[0],), dtype=np.float32)
                v = np.concatenate([v, pad], axis=0)
            padded.append(v)
        return np.stack(padded, axis=0)

    return np.stack(vectors, axis=0)


def _convert_numpy_types(obj: Any) -> Any:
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


def main() -> None:
    print("Building artist embeddings from song analyses ...")
    _safe_mkdir(OUT_DIR)

    songs = _collect_song_analyses()
    if not songs:
        print("No analyses found. Expected files in ./downloads/*_analysis.json or *_summary.json")
        return

    # Global vocabs and feature list
    global_vocabs = _build_global_vocabs(songs)
    numeric_feature_names = _collect_numeric_feature_names(songs)

    # Aggregation
    artist_data, artist_list = _aggregate_per_artist(songs, global_vocabs, numeric_feature_names)

    # Vectors
    vectors = _build_artist_vectors(artist_data, artist_list, global_vocabs, numeric_feature_names)

    # Write consolidated outputs
    vec_path = os.path.join(OUT_DIR, "artist_vectors.npy")
    np.save(vec_path, vectors)

    index = {
        "artists": artist_list,
        "facet_vocabs": global_vocabs,
        "numeric_feature_order": numeric_feature_names,
        "num_artists": len(artist_list),
        "vector_dim": int(vectors.shape[1] if vectors.ndim == 2 else 0),
    }
    with open(os.path.join(OUT_DIR, "artist_embeddings_index.json"), "w", encoding="utf-8") as f:
        json.dump(_convert_numpy_types(index), f, ensure_ascii=False, indent=2)

    # Per-artist breakdowns
    for artist in artist_list:
        data = {
            "artist": artist,
            "numeric_features": {
                "mean": artist_data[artist]["features_mean"],
                "std": artist_data[artist]["features_std"],
                "count": artist_data[artist]["features_count"],
            },
            "labels": {
                facet: {
                    "mean": artist_data[artist]["label_means"][facet],
                    "max": artist_data[artist]["label_max"][facet],
                    "count": artist_data[artist]["label_counts"][facet],
                } for facet in FACETS
            },
            "num_songs": artist_data[artist]["num_songs"],
        }
        safe_artist = _to_safe_filename(artist)
        out_path = os.path.join(OUT_DIR, f"{safe_artist}_embedding.json")
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(_convert_numpy_types(data), f, ensure_ascii=False, indent=2)

    print(f"Saved vectors: {vec_path}")
    print(f"Saved index: {os.path.join(OUT_DIR, 'artist_embeddings_index.json')}")
    print(f"Saved per-artist files in: {OUT_DIR}")


if __name__ == "__main__":
    main()
