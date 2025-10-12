from typing import List, Dict
from .base import BaseRecommender
from utils.similarity import cosine_similarity
from utils.explanation import generate_explanation


class HybridArtistGenreRecommender(BaseRecommender):
    """
    Hybrid recommender combining direct artist matching with genre-based similarity.
    This is the main MVP algorithm.
    """

    def __init__(
        self,
        get_artist_genres_func,
        alpha: float = 0.7,
        dislike_penalty: float = -0.5
    ):
        """
        Initialize hybrid recommender.

        Args:
            get_artist_genres_func: Function to retrieve genres for an artist ID
            alpha: Weight for artist matching vs genre matching (0-1)
            dislike_penalty: Penalty score for events with disliked artists
        """
        self.get_artist_genres = get_artist_genres_func
        self.alpha = alpha
        self.dislike_penalty = dislike_penalty

    def recommend(
        self,
        user_feedbacks: List[Dict],
        events: List[Dict],
        top_k: int = 20
    ) -> List[Dict]:
        """
        Generate hybrid recommendations.

        Args:
            user_feedbacks: List of user feedbacks
            events: List of events with lineups
            top_k: Number of recommendations to return

        Returns:
            Ranked list of event recommendations
        """
        # Separate liked and disliked artists
        liked_artists = {
            fb['artist_id']
            for fb in user_feedbacks
            if fb['action'] == 'LIKE'
        }
        disliked_artists = {
            fb['artist_id']
            for fb in user_feedbacks
            if fb['action'] == 'DISLIKE'
        }

        # Build user genre profile
        user_genre_profile = self._build_user_genre_profile(
            user_feedbacks,
            self.get_artist_genres
        )

        recommendations = []

        for event in events:
            lineup_set = set(event.get('artist_ids', []))

            # Stage 1: Artist overlap scoring
            liked_count = len(liked_artists & lineup_set)
            disliked_count = len(disliked_artists & lineup_set)

            # Penalize events with disliked artists
            if disliked_count > 0:
                artist_score = self.dislike_penalty
            elif liked_count > 0:
                # Normalize by lineup size
                artist_score = liked_count / max(len(lineup_set), 1)
            else:
                artist_score = 0.0

            # Stage 2: Genre similarity scoring
            event_genre_profile, all_genres = self._build_event_genre_profile(
                event,
                self.get_artist_genres
            )

            if event_genre_profile and user_genre_profile:
                genre_score = cosine_similarity(user_genre_profile, event_genre_profile)
            else:
                genre_score = 0.0

            # Combined score
            final_score = self.alpha * artist_score + (1 - self.alpha) * genre_score

            # Get top genres for explanation
            if event_genre_profile:
                sorted_genres = sorted(
                    event_genre_profile.items(),
                    key=lambda x: x[1],
                    reverse=True
                )
                top_genres = [g for g, _ in sorted_genres[:3]]
            else:
                top_genres = []

            # Get matched artist names (for explanation)
            matched_artist_ids = list(liked_artists & lineup_set)

            recommendations.append({
                'event_id': event['id'],
                'score': float(final_score),
                'artist_score': float(artist_score),
                'genre_score': float(genre_score),
                'matched_artists': matched_artist_ids,
                'matched_artists_count': liked_count,
                'disliked_artists_count': disliked_count,
                'top_genres': top_genres,
                'explanation': generate_explanation(
                    matched_artists_count=liked_count,
                    disliked_artists_count=disliked_count,
                    genre_score=genre_score,
                    top_genres=top_genres
                )
            })

        # Sort by score and return top K
        recommendations.sort(key=lambda x: x['score'], reverse=True)
        return recommendations[:top_k]
