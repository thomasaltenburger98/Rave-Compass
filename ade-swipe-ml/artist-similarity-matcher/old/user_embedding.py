import os
import json
from typing import List, Dict, Any
import numpy as np

DOWNLOADS_DIR = os.path.join(os.path.dirname(__file__), "downloads")
SONG_EMB_DIR = os.path.join(DOWNLOADS_DIR, "song_embeddings")
USER_EMB_DIR = os.path.join(DOWNLOADS_DIR, "user_embeddings")


def _safe_load_json(path: str) -> Any:
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def _save_json(path: str, obj: Any) -> None:
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)


def _ensure_dirs() -> None:
    os.makedirs(USER_EMB_DIR, exist_ok=True)


def _find_song_indices(query: str, index: Dict[str, Any]) -> List[int]:
    q = (query or "").strip().lower()
    res: List[int] = []
    for s in index.get("songs", []):
        title = str(s.get("song_name", "")).lower()
        artist = str(s.get("artist", "")).lower()
        path = str(s.get("file", "")).lower()
        if q in title or q in artist or q in path:
            res.append(int(s.get("index", -1)))
    return [i for i in res if i >= 0]


def _load_user_vector(user_id: str, expected_dim: int) -> np.ndarray:
    vec_path = os.path.join(USER_EMB_DIR, f"{user_id}.npy")
    if os.path.exists(vec_path):
        v = np.load(vec_path)
        if v.ndim == 1 and (expected_dim == 0 or v.shape[0] == expected_dim):
            return v.astype(np.float32)
    return np.zeros((expected_dim,), dtype=np.float32)


def _load_user_meta(user_id: str) -> Dict[str, Any]:
    meta_path = os.path.join(USER_EMB_DIR, f"{user_id}.meta.json")
    meta = _safe_load_json(meta_path) or {}
    try:
        count = int(meta.get("count", 0))
    except Exception:
        count = 0
    return {"count": count}


def _save_user_meta(user_id: str, meta: Dict[str, Any]) -> None:
    meta_path = os.path.join(USER_EMB_DIR, f"{user_id}.meta.json")
    _save_json(meta_path, {"count": int(meta.get("count", 0))})


def _update_user_vector_incremental_mean(current: np.ndarray,
                                         current_count: int,
                                         new_vectors: np.ndarray) -> (np.ndarray, int):
    """Incremental mean: new_mean = (n * mean + sum(batch)) / (n + k)."""
    if new_vectors.size == 0:
        return current, current_count
    k = int(new_vectors.shape[0])
    sum_new = new_vectors.sum(axis=0)
    new_total = current_count + k
    if current.size == 0 or current_count == 0:
        new_mean = sum_new / max(k, 1)
    else:
        new_mean = (current * float(current_count) + sum_new) / float(new_total)
    return new_mean.astype(np.float32), new_total


def main():
    _ensure_dirs()

    # Load song vectors and index
    song_vec_path = os.path.join(SONG_EMB_DIR, "song_vectors.npy")
    song_index_path = os.path.join(SONG_EMB_DIR, "song_embeddings_index.json")
    if not os.path.exists(song_vec_path) or not os.path.exists(song_index_path):
        print("Song embeddings or index not found. Please run song_embedding.py first.")
        return

    song_vectors: np.ndarray = np.load(song_vec_path)
    index = _safe_load_json(song_index_path) or {}
    vector_dim = int(index.get("vector_dim", song_vectors.shape[1] if song_vectors.ndim == 2 else 0))

    # Interactive input
    liked_song = input("Enter a song (title/artist/filename) you liked: ").strip()
    user_id = input("Enter user id: ").strip()
    if not liked_song or not user_id:
        print("Both song and user id are required.")
        return

    # Match songs
    candidates = _find_song_indices(liked_song, index)
    if not candidates:
        print("No matching songs found in index.")
        return

    # Build/Update user vector (incremental mean)
    new_vecs = song_vectors[candidates]
    user_vec = _load_user_vector(user_id, vector_dim)
    meta = _load_user_meta(user_id)
    updated_vec, updated_count = _update_user_vector_incremental_mean(user_vec, meta.get("count", 0), new_vecs)

    # Persist vector and meta
    np.save(os.path.join(USER_EMB_DIR, f"{user_id}.npy"), updated_vec.astype(np.float32))
    _save_user_meta(user_id, {"count": updated_count})

    # Maintain a simple registry
    registry_path = os.path.join(USER_EMB_DIR, "user_index.json")
    reg = _safe_load_json(registry_path) or {"users": []}
    if user_id not in reg.get("users", []):
        reg["users"].append(user_id)
    _save_json(registry_path, reg)

    print(f"Saved user embedding (incremental mean) for '{user_id}': dim {updated_vec.shape[0]}, total_count {updated_count} (added {len(candidates)}).")


if __name__ == "__main__":
    main()