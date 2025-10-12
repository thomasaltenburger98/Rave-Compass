from typing import List


def generate_explanation(
    matched_artists_count: int,
    disliked_artists_count: int,
    genre_score: float,
    top_genres: List[str]
) -> str:
    """
    Generate human-readable explanation for event recommendation.

    Args:
        matched_artists_count: Number of liked artists in event lineup
        disliked_artists_count: Number of disliked artists in lineup
        genre_score: Genre similarity score (0-1)
        top_genres: Top matching genres

    Returns:
        Explanation string
    """
    if disliked_artists_count > 0:
        return f"Event contains {disliked_artists_count} artist(s) you disliked"

    parts = []

    if matched_artists_count > 0:
        parts.append(f"{matched_artists_count} artist{'s' if matched_artists_count > 1 else ''} you like")

    if genre_score > 0:
        genre_str = ", ".join(top_genres[:3]) if top_genres else "your preferred genres"
        parts.append(f"{int(genre_score * 100)}% genre match ({genre_str})")

    if not parts:
        return "Recommended based on general preferences"

    return " + ".join(parts)
