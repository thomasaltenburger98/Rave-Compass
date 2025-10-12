import numpy as np
from typing import Dict


def cosine_similarity(vec_a: Dict[str, float], vec_b: Dict[str, float]) -> float:
    """
    Compute cosine similarity between two sparse vectors represented as dictionaries.

    Args:
        vec_a: Dictionary mapping keys to values (e.g., genre -> weight)
        vec_b: Dictionary mapping keys to values

    Returns:
        Cosine similarity score between 0 and 1
    """
    if not vec_a or not vec_b:
        return 0.0

    # Get common keys
    common_keys = set(vec_a.keys()) & set(vec_b.keys())

    if not common_keys:
        return 0.0

    # Compute dot product
    dot_product = sum(vec_a[k] * vec_b[k] for k in common_keys)

    # Compute magnitudes
    magnitude_a = np.sqrt(sum(v ** 2 for v in vec_a.values()))
    magnitude_b = np.sqrt(sum(v ** 2 for v in vec_b.values()))

    if magnitude_a == 0 or magnitude_b == 0:
        return 0.0

    return dot_product / (magnitude_a * magnitude_b)
