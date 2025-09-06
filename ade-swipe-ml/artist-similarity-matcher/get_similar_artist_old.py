#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Get Similar Artists
- Loads artist embeddings created by artist_embedding.py
- Computes cosine similarity to find nearest artists to a given artist name
- Improves quality by z-scoring across artists, dropping zero-variance dims,
  and applying facet/feature weighting derived from the index

Usage:
  python3 get_similar_artist.py "Vini Vici & Armin van Buuren" --top 5

Outputs top-k similar artists with similarity scores.
"""

import os
import re
import argparse
import json
from typing import List, Tuple, Dict, Optional

import numpy as np

ROOT_DIR = os.path.dirname(__file__)
EMB_DIR = os.path.join(ROOT_DIR, "downloads", "artist_embeddings")
VECTORS_PATH = os.path.join(EMB_DIR, "artist_vectors.npy")
INDEX_PATH = os.path.join(EMB_DIR, "artist_embeddings_index.json")


def _normalize_name(name: str) -> str:
    if name is None:
        return ""
    s = name.strip().lower()
    s = re.sub(r"\s+", " ", s)
    s = re.sub(r"[^a-z0-9&+\-_' ]", "", s)
    return s


FACETS = ["genre", "mood", "vocal", "context", "character"]
def _expected_total_dim(index: Dict[str, object]) -> int:
    facet_vocabs = index.get("facet_vocabs", {})
    numeric_order = index.get("numeric_feature_order", [])
    label_dim = sum(len(facet_vocabs.get(f, [])) for f in FACETS)
    return label_dim + len(numeric_order)


def _assert_index_alignment(vectors: np.ndarray, index: Dict[str, object]) -> None:
    exp = _expected_total_dim(index)
    print("checking dimensions ...")
    if vectors.shape[1] != exp:
        raise ValueError(
            f"Index/Vectors mismatch: vectors dim={vectors.shape[1]} vs expected dim={exp} "
            f"computed from facet_vocabs + numeric_feature_order. Rebuild embeddings.")
    else: 
        print("dimensions match")


def _load_embeddings() -> Tuple[np.ndarray, List[str], Dict[str, object]]:
    if not os.path.exists(VECTORS_PATH) or not os.path.exists(INDEX_PATH):
        raise FileNotFoundError(
            f"Embeddings not found. Expected {VECTORS_PATH} and {INDEX_PATH}. "
            f"Run artist_embedding.py first.")
    vectors = np.load(VECTORS_PATH)
    with open(INDEX_PATH, "r", encoding="utf-8") as f:
        index = json.load(f)
    artists = index.get("artists") or []
    if vectors.ndim != 2 or len(artists) != vectors.shape[0]:
        raise ValueError("Vectors/artist index mismatch.")
    _assert_index_alignment(vectors, index)

    return vectors.astype(np.float32), artists, index


def _cosine_similarity_matrix(x: np.ndarray, y: np.ndarray) -> np.ndarray:
    # x: (N, D), y: (M, D) -> (N, M)
    x_norm = x / (np.linalg.norm(x, axis=1, keepdims=True) + 1e-8)
    y_norm = y / (np.linalg.norm(y, axis=1, keepdims=True) + 1e-8)
    return np.matmul(x_norm, y_norm.T)


def _find_artist_index(artists: List[str], query: str) -> int:
    # Try exact, case-insensitive, and normalized matching; fall back to best substring match
    norm_query = _normalize_name(query)

    # Exact match
    for i, a in enumerate(artists):
        if a == query:
            return i

    # Case-insensitive
    for i, a in enumerate(artists):
        if a.lower() == query.lower():
            return i

    # Normalized
    norm_map: Dict[str, int] = { _normalize_name(a): i for i, a in enumerate(artists) }
    if norm_query in norm_map:
        return norm_map[norm_query]

    # Substring match on normalized names
    candidates = [(i, a) for i, a in enumerate(artists) if norm_query in _normalize_name(a)]
    if candidates:
        return candidates[0][0]

    # Prefix match
    candidates = [(i, a) for i, a in enumerate(artists) if _normalize_name(a).startswith(norm_query)]
    if candidates:
        return candidates[0][0]

    # Not found
    return -1


def _build_dim_weights(index: Dict[str, object],
                       w_genre: float = 1.5,
                       w_mood: float = 1.2,
                       w_vocal: float = 1.0,
                       w_context: float = 0.9,
                       w_character: float = 1.2,
                       w_features: float = 1.3) -> np.ndarray:
    facet_vocabs = index.get("facet_vocabs", {})
    numeric_feature_order = index.get("numeric_feature_order", [])
    order = [
        ("genre", w_genre),
        ("mood", w_mood),
        ("vocal", w_vocal),
        ("context", w_context),
        ("character", w_character),
    ]
    weights: List[float] = []
    for facet, w in order:
        dim = len(facet_vocabs.get(facet, []))
        weights.extend([w] * dim)
    weights.extend([w_features] * len(numeric_feature_order))
    return np.asarray(weights, dtype=np.float32)


def _prepare_matrix(vectors: np.ndarray,
                    index: Dict[str, object],
                    apply_zscore: bool = True,
                    drop_zero_var: bool = True,
                    weights: Optional[np.ndarray] = None) -> Tuple[np.ndarray, np.ndarray]:
    X = vectors.copy()
    # z-score across artists per dimension
    if apply_zscore:
        mean = X.mean(axis=0, keepdims=True)
        std = X.std(axis=0, keepdims=True)
        if drop_zero_var:
            mask = (std > 1e-8).astype(np.bool_).reshape(-1)
            # Avoid all-false
            if not np.any(mask):
                mask = np.ones(X.shape[1], dtype=np.bool_)
            X = (X[:, mask] - mean[:, mask]) / (std[:, mask] + 1e-8)
            active_mask = mask
        else:
            X = (X - mean) / (std + 1e-8)
            active_mask = np.ones(X.shape[1], dtype=np.bool_)
    else:
        active_mask = np.ones(X.shape[1], dtype=np.bool_)

    # Apply weights
    if weights is not None:
        if active_mask.shape[0] != weights.shape[0]:
            # If we dropped dims, reduce weights accordingly
            weights_eff = weights[active_mask]
        else:
            weights_eff = weights
        X = X * weights_eff.reshape(1, -1)

    return X, active_mask


def get_similar_artists(artist_name: str, top_k: int = 5,
                        zscore: bool = True,
                        drop_zero_var: bool = True,
                        facet_weights: Optional[Dict[str, float]] = None) -> List[Tuple[str, float]]:
    vectors, artists, index = _load_embeddings()
    if vectors.size == 0 or len(artists) == 0:
        return []

    idx = _find_artist_index(artists, artist_name)
    if idx < 0:
        raise ValueError(f"Artist '{artist_name}' not found in embeddings. Available: {', '.join(artists)}")

    # Build weights
    weights = None
    if facet_weights is not None:
        weights = _build_dim_weights(
            index,
            w_genre=facet_weights.get("genre", 1.5),
            w_mood=facet_weights.get("mood", 1.2),
            w_vocal=facet_weights.get("vocal", 1.0),
            w_context=facet_weights.get("context", 0.9),
            w_character=facet_weights.get("character", 1.2),
            w_features=facet_weights.get("features", 1.3),
        )
    else:
        weights = _build_dim_weights(index)

    X, _ = _prepare_matrix(vectors, index, apply_zscore=zscore, drop_zero_var=drop_zero_var, weights=weights)

    query_vec = X[idx:idx+1, :]  # (1, D)
    sims = _cosine_similarity_matrix(query_vec, X).flatten()  # (N,)

    # Exclude self
    order = np.argsort(-sims)
    results: List[Tuple[str, float]] = []
    for j in order:
        if j == idx:
            continue
        results.append((artists[j], float(sims[j])))
        if len(results) >= top_k:
            break
    return results


def main() -> None:
    parser = argparse.ArgumentParser(description="Find similar artists by cosine similarity over aggregated embeddings.")
    parser.add_argument("artist", type=str, nargs="?", default="Vini Vici & Armin van Buuren",
                        help="Query artist name (default: 'Vini Vici & Armin van Buuren')")
    parser.add_argument("--top", type=int, default=5, help="Number of similar artists to return")
    parser.add_argument("--no-zscore", action="store_true", help="Disable z-score standardization")
    parser.add_argument("--no-drop-zero", action="store_true", help="Keep zero-variance dimensions")
    parser.add_argument("--w-genre", type=float, default=1.5)
    parser.add_argument("--w-mood", type=float, default=1.2)
    parser.add_argument("--w-vocal", type=float, default=1.0)
    parser.add_argument("--w-context", type=float, default=0.9)
    parser.add_argument("--w-character", type=float, default=1.2)
    parser.add_argument("--w-features", type=float, default=1.3)
    args = parser.parse_args()

    facet_weights = {
        "genre": args["w_genre"] if isinstance(args, dict) and "w_genre" in args else args.w_genre,
        "mood": args["w_mood"] if isinstance(args, dict) and "w_mood" in args else args.w_mood,
        "vocal": args["w_vocal"] if isinstance(args, dict) and "w_vocal" in args else args.w_vocal,
        "context": args["w_context"] if isinstance(args, dict) and "w_context" in args else args.w_context,
        "character": args["w_character"] if isinstance(args, dict) and "w_character" in args else args.w_character,
        "features": args["w_features"] if isinstance(args, dict) and "w_features" in args else args.w_features,
    }

    sims = get_similar_artists(
        args.artist,
        top_k=args.top,
        zscore=not args.no_zscore,
        drop_zero_var=not args.no_drop_zero,
        facet_weights=facet_weights,
    )
    print(f"\nQuery artist: {args.artist}")
    print("Similar artists:")
    for i, (name, score) in enumerate(sims, start=1):
        print(f"{i:2d}. {name}  |  cosine={score:.4f}")


if __name__ == "__main__":
    main()
