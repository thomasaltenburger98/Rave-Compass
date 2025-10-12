from abc import ABC, abstractmethod
from typing import List, Dict, Tuple


class BaseRecommender(ABC):
    """Abstract base class for recommender systems."""

    @abstractmethod
    def recommend(
        self,
        user_feedbacks: List[Dict],
        events: List[Dict],
        top_k: int = 20
    ) -> List[Dict]:
        """
        Generate event recommendations for a user.

        Args:
            user_feedbacks: List of user feedbacks [{"artist_id": str, "action": str}]
            events: List of events with lineups
            top_k: Number of recommendations to return

        Returns:
            List of recommendations with scores and explanations
        """
        pass

    def _build_user_genre_profile(
        self,
        user_feedbacks: List[Dict],
        get_artist_genres_func
    ) -> Dict[str, float]:
        """
        Build user genre preference profile from feedbacks.

        Args:
            user_feedbacks: User's artist feedbacks
            get_artist_genres_func: Function to get genres for artist ID

        Returns:
            Dictionary mapping genre -> preference score
        """
        from collections import defaultdict

        genre_scores = defaultdict(float)

        for feedback in user_feedbacks:
            artist_id = feedback['artist_id']
            action = feedback['action']

            # Weight: +1.0 for LIKE, -0.5 for DISLIKE
            score = 1.0 if action == 'LIKE' else -0.5

            genres = get_artist_genres_func(artist_id)
            if not genres:
                continue

            # Normalize by number of genres (multi-genre artists)
            weight = 1.0 / len(genres)

            for genre in genres:
                genre_scores[genre] += score * weight

        # Normalize by total feedback count
        if user_feedbacks:
            total_feedbacks = len(user_feedbacks)
            genre_scores = {g: score / total_feedbacks for g, score in genre_scores.items()}

        return dict(genre_scores)

    def _build_event_genre_profile(
        self,
        event: Dict,
        get_artist_genres_func
    ) -> Tuple[Dict[str, float], List[str]]:
        """
        Build event genre profile from lineup.

        Args:
            event: Event dictionary with artist_ids
            get_artist_genres_func: Function to get genres for artist ID

        Returns:
            Tuple of (genre_profile dict, list of all genres)
        """
        from collections import defaultdict

        genre_counts = defaultdict(float)
        all_genres = []

        lineup = event.get('artist_ids', [])
        if not lineup:
            return {}, []

        for artist_id in lineup:
            genres = get_artist_genres_func(artist_id)
            if not genres:
                continue

            weight = 1.0 / len(genres)
            for genre in genres:
                genre_counts[genre] += weight
                all_genres.append(genre)

        # Normalize by lineup size
        total = sum(genre_counts.values())
        if total > 0:
            genre_profile = {g: count / total for g, count in genre_counts.items()}
        else:
            genre_profile = {}

        return genre_profile, all_genres
