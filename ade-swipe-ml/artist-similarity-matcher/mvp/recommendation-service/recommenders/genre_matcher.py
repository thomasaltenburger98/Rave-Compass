from typing import List, Dict
from .base import BaseRecommender
from utils.similarity import cosine_similarity
from utils.explanation import generate_explanation


class GenreBasedRecommender(BaseRecommender):
    """
    Genre-based content filtering recommender.
    Used as fallback for cold-start users.
    """

    def __init__(self, get_artist_genres_func):
        """
        Initialize genre-based recommender.

        Args:
            get_artist_genres_func: Function to retrieve genres for an artist ID
        """
        self.get_artist_genres = get_artist_genres_func

    def recommend(
        self,
        user_feedbacks: List[Dict],
        events: List[Dict],
        top_k: int = 20
    ) -> List[Dict]:
        """
        Generate recommendations based purely on genre similarity.

        Args:
            user_feedbacks: List of user feedbacks
            events: List of events with lineups
            top_k: Number of recommendations to return

        Returns:
            Ranked list of event recommendations
        """
        # Build user genre profile
        user_genre_profile = self._build_user_genre_profile(
            user_feedbacks,
            self.get_artist_genres
        )

        if not user_genre_profile:
            # No genre preferences available
            return []

        recommendations = []

        for event in events:
            event_genre_profile, all_genres = self._build_event_genre_profile(
                event,
                self.get_artist_genres
            )

            if not event_genre_profile:
                continue

            # Compute genre similarity
            genre_score = cosine_similarity(user_genre_profile, event_genre_profile)

            # Get top genres
            sorted_genres = sorted(
                event_genre_profile.items(),
                key=lambda x: x[1],
                reverse=True
            )
            top_genres = [g for g, _ in sorted_genres[:3]]

            recommendations.append({
                'event_id': event['id'],
                'score': float(genre_score),
                'matched_artists': [],
                'top_genres': top_genres,
                'explanation': generate_explanation(
                    matched_artists_count=0,
                    disliked_artists_count=0,
                    genre_score=genre_score,
                    top_genres=top_genres
                )
            })

        # Sort by score and return top K
        recommendations.sort(key=lambda x: x['score'], reverse=True)
        return recommendations[:top_k]
