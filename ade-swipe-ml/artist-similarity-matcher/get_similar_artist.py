#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Get Similar Artists (robust or zscore)
- Lädt aggregierte Artist-Vektoren + Index
- Zwei Modi:
  * robust: gruppenweise L2-Norm (genre/mood/vocal/context/character/numeric),
            Zero-Var-Spalten-Drop, Gruppen-Gewichte, finale L2-Norm, Cosine
  * zscore: dein bisheriger Weg (Z-Score über Artists, optional Zero-Var-Drop, Dim-Gewichte)

Aufruf:
  python3 get_similar_artist.py "Ace Ventura" --top 5 --method robust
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

FACETS = ["genre", "mood", "vocal", "context", "character"]

# Gruppen-Gewichte (robust)
GROUP_WEIGHTS = {
    "numeric": 0.15,
    "genre": 0.35,
    "mood": 0.25,
    "character": 0.15,
    "vocal": 0.05,
    "context": 0.05,
}

# Dim-Gewichte (zscore)
ZSCORE_WEIGHTS = {
    "genre": 1.5,
    "mood": 1.2,
    "vocal": 1.0,
    "context": 0.9,
    "character": 1.2,
    "features": 1.3,  # numeric
}


def _normalize_name(name: str) -> str:
    if name is None:
        return ""
    s = name.strip().lower()
    s = re.sub(r"\s+", " ", s)
    s = re.sub(r"[^a-z0-9&+\-_' ]", "", s)
    return s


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
    x_norm = x / (np.linalg.norm(x, axis=1, keepdims=True) + 1e-12)
    y_norm = y / (np.linalg.norm(y, axis=1, keepdims=True) + 1e-12)
    return np.matmul(x_norm, y_norm.T)


def _find_artist_index(artists: List[str], query: str) -> int:
    norm_query = _normalize_name(query)

    for i, a in enumerate(artists):
        if a == query:
            return i
    for i, a in enumerate(artists):
        if a.lower() == query.lower():
            return i

    norm_map: Dict[str, int] = {_normalize_name(a): i for i, a in enumerate(artists)}
    if norm_query in norm_map:
        return norm_map[norm_query]

    candidates = [(i, a) for i, a in enumerate(artists) if norm_query in _normalize_name(a)]
    if candidates:
        return candidates[0][0]

    candidates = [(i, a) for i, a in enumerate(artists) if _normalize_name(a).startswith(norm_query)]
    if candidates:
        return candidates[0][0]

    return -1


# ---------- Hilfen für Spaltenschnitte aus dem Index ----------

def _slices_from_index(index: Dict[str, object]) -> Dict[str, slice]:
    """
    Rekonstruiert die Spaltenschnitte in der Reihenfolge:
    [genre | mood | vocal | context | character | numeric]
    basierend auf facet_vocabs und numeric_feature_order.
    Diese Reihenfolge MUSS der Vektorbauweise in artist_embedding.py entsprechen.
    """
    facet_vocabs = index.get("facet_vocabs", {})
    numeric_order = index.get("numeric_feature_order", [])

    counts = []
    for facet in FACETS:
        counts.append(len(facet_vocabs.get(facet, [])))
    counts.append(len(numeric_order))  # numeric am Ende

    starts = np.cumsum([0] + counts[:-1]).tolist()
    slices = {}
    names = FACETS + ["numeric"]
    for name, start, cnt in zip(names, starts, counts):
        slices[name] = slice(start, start + cnt)
    return slices


def _group_matrices(X: np.ndarray, index: Dict[str, object]) -> Dict[str, np.ndarray]:
    sl = _slices_from_index(index)
    return {name: X[:, sl[name]] for name in (FACETS + ["numeric"])}


def _drop_zero_var_columns(M: np.ndarray) -> np.ndarray:
    if M.size == 0:
        return M
    var = M.var(axis=0)
    keep = var > 0.0
    if not keep.any():
        return M[:, :0]
    return M[:, keep]


def _l2_normalize_rows(M: np.ndarray) -> np.ndarray:
    if M.size == 0:
        return M
    norms = np.linalg.norm(M, axis=1, keepdims=True)
    norms[norms == 0.0] = 1.0
    return M / norms


# ---------- Robust-Pipeline ----------

def _prepare_matrix_robust(vectors: np.ndarray, index: Dict[str, object],
                           group_weights: Dict[str, float]) -> np.ndarray:
    groups = _group_matrices(vectors, index)

    # pro Gruppe: Zero-Var-Spalten entfernen + L2 pro Artist
    for g in groups:
        G = groups[g]
        G = _drop_zero_var_columns(G)
        G = _l2_normalize_rows(G)
        # Gruppe gewichten
        w = float(group_weights.get(g, 0.0))
        if w != 0.0 and G.size > 0:
            G = G * w
        groups[g] = G

    # konkatenieren in der festen Reihenfolge
    mats = [groups["genre"], groups["mood"], groups["vocal"], groups["context"], groups["character"], groups["numeric"]]
    M = np.concatenate(mats, axis=1) if mats else np.zeros((vectors.shape[0], 0), dtype=np.float32)

    # finale L2-Norm
    M = _l2_normalize_rows(M)
    return M


# ---------- Z-Score-Pipeline (dein bisheriger Weg) ----------

def _build_dim_weights(index: Dict[str, object],
                       w_genre: float = 1.5,
                       w_mood: float = 1.2,
                       w_vocal: float = 1.0,
                       w_context: float = 0.9,
                       w_character: float = 1.2,
                       w_features: float = 1.3) -> np.ndarray:
    facet_vocabs = index.get("facet_vocabs", {})
    numeric_feature_order = index.get("numeric_feature_order", [])

    weights: List[float] = []
    for facet, w in [("genre", w_genre), ("mood", w_mood), ("vocal", w_vocal), ("context", w_context), ("character", w_character)]:
        dim = len(facet_vocabs.get(facet, []))
        weights.extend([w] * dim)
    weights.extend([w_features] * len(numeric_feature_order))
    return np.asarray(weights, dtype=np.float32)


def _prepare_matrix_zscore(vectors: np.ndarray, index: Dict[str, object],
                           drop_zero_var: bool,
                           weights: Optional[np.ndarray]) -> Tuple[np.ndarray, np.ndarray]:
    X = vectors.astype(np.float64, copy=True)
    mean = X.mean(axis=0, keepdims=True)
    std = X.std(axis=0, keepdims=True)

    if drop_zero_var:
        mask = (std > 1e-8).reshape(-1)
        if not np.any(mask):
            mask = np.ones(X.shape[1], dtype=bool)
        X = (X[:, mask] - mean[:, mask]) / (std[:, mask] + 1e-8)
        active_mask = mask
    else:
        X = (X - mean) / (std + 1e-8)
        active_mask = np.ones(X.shape[1], dtype=bool)

    if weights is not None:
        w_eff = weights[active_mask] if active_mask.shape[0] != weights.shape[0] else weights
        X = X * w_eff.reshape(1, -1)

    # keine finale L2-Norm hier: Cosine-Funktion normalisiert ohnehin
    return X.astype(np.float32), active_mask


# ---------- Haupt-API ----------

def get_similar_artists(artist_name: str,
                        top_k: int = 5,
                        method: str = "robust",
                        drop_zero_var: bool = True,
                        facet_weights: Optional[Dict[str, float]] = None) -> List[Tuple[str, float]]:
    vectors, artists, index = _load_embeddings()
    if vectors.size == 0 or len(artists) == 0:
        return []

    idx = _find_artist_index(artists, artist_name)
    if idx < 0:
        raise ValueError(f"Artist '{artist_name}' not found in embeddings. Available: {', '.join(artists)}")

    if method == "robust":
        # gruppenweise L2 + Gruppen-Gewichte
        gw = GROUP_WEIGHTS.copy()
        if facet_weights is not None:
            # facet_weights kann numeric als 'features' oder 'numeric' bringen:
            if "features" in facet_weights and "numeric" not in facet_weights:
                facet_weights = {**facet_weights, "numeric": facet_weights["features"]}
            gw.update({k: float(v) for k, v in facet_weights.items() if k in gw})
        M = _prepare_matrix_robust(vectors, index, gw)

    elif method == "zscore":
        # dein alter Weg – weiterhin verfügbar
        w = _build_dim_weights(
            index,
            w_genre=facet_weights.get("genre", ZSCORE_WEIGHTS["genre"]) if facet_weights else ZSCORE_WEIGHTS["genre"],
            w_mood=facet_weights.get("mood", ZSCORE_WEIGHTS["mood"]) if facet_weights else ZSCORE_WEIGHTS["mood"],
            w_vocal=facet_weights.get("vocal", ZSCORE_WEIGHTS["vocal"]) if facet_weights else ZSCORE_WEIGHTS["vocal"],
            w_context=facet_weights.get("context", ZSCORE_WEIGHTS["context"]) if facet_weights else ZSCORE_WEIGHTS["context"],
            w_character=facet_weights.get("character", ZSCORE_WEIGHTS["character"]) if facet_weights else ZSCORE_WEIGHTS["character"],
            w_features=facet_weights.get("features", ZSCORE_WEIGHTS["features"]) if facet_weights else ZSCORE_WEIGHTS["features"],
        )
        M, _ = _prepare_matrix_zscore(vectors, index, drop_zero_var=drop_zero_var, weights=w)

    else:
        raise ValueError("method must be one of {'robust','zscore'}")

    query_vec = M[idx:idx+1, :]
    sims = _cosine_similarity_matrix(query_vec, M).flatten()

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
    p = argparse.ArgumentParser(description="Find similar artists by cosine similarity over aggregated embeddings.")
    p.add_argument("artist", type=str, nargs="?", default="Vini Vici")
    p.add_argument("--top", type=int, default=5)
    p.add_argument("--method", choices=["robust", "zscore"], default="robust")
    p.add_argument("--no-drop-zero", action="store_true", help="(zscore) Keep zero-variance dimensions")
    # optionale Gewichte überschreiben
    p.add_argument("--w-genre", type=float, default=None)
    p.add_argument("--w-mood", type=float, default=None)
    p.add_argument("--w-vocal", type=float, default=None)
    p.add_argument("--w-context", type=float, default=None)
    p.add_argument("--w-character", type=float, default=None)
    p.add_argument("--w-features", type=float, default=None)  # alias für numeric
    p.add_argument("--w-numeric", type=float, default=None)
    args = p.parse_args()

    # gemeinsame Gewichtsmatrix aus Args
    facet_weights = {}
    if args.w_genre is not None: facet_weights["genre"] = args.w_genre
    if args.w_mood is not None: facet_weights["mood"] = args.w_mood
    if args.w_vocal is not None: facet_weights["vocal"] = args.w_vocal
    if args.w_context is not None: facet_weights["context"] = args.w_context
    if args.w_character is not None: facet_weights["character"] = args.w_character
    if args.w_features is not None: facet_weights["features"] = args.w_features
    if args.w_numeric is not None: facet_weights["numeric"] = args.w_numeric  # bevorzugt

    sims = get_similar_artists(
        args.artist,
        top_k=args.top,
        method=args.method,
        drop_zero_var=not args.no_drop_zero,
        facet_weights=facet_weights if facet_weights else None,
    )
    print(f"\nQuery artist: {args.artist}")
    print("Similar artists:")
    for i, (name, score) in enumerate(sims, start=1):
        print(f"{i:2d}. {name:<30} |  cosine={score:+.4f}")


if __name__ == "__main__":
    main()
