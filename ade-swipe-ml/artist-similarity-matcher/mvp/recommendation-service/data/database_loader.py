import psycopg2
from psycopg2.extras import RealDictCursor
from typing import List, Dict, Optional
import json
import logging

logger = logging.getLogger(__name__)


class DatabaseDataLoader:
    """Data loader for PostgreSQL database access."""

    def __init__(self, db_url: str, artist_genres_path: str, event_artists_path: str):
        """
        Initialize database connection and load JSON data.

        Args:
            db_url: PostgreSQL connection URL
            artist_genres_path: Path to artists_genres.json
            event_artists_path: Path to event_artists.json
        """
        self.db_url = db_url
        self.conn = None
        self._connect()

        # Load artist genres from JSON
        with open(artist_genres_path, 'r', encoding='utf-8') as f:
            self.artist_genres = json.load(f)

        # Load event artists from JSON
        with open(event_artists_path, 'r', encoding='utf-8') as f:
            event_data = json.load(f)
            self.event_artists = event_data

        logger.info(f"Loaded {len(self.artist_genres)} artists with genres")
        logger.info(f"Loaded {len(self.event_artists)} events")

    def _connect(self):
        """Establish database connection."""
        try:
            self.conn = psycopg2.connect(self.db_url)
            logger.info("Database connection established")
        except Exception as e:
            logger.error(f"Failed to connect to database: {e}")
            raise

    def ensure_connection(self):
        """Ensure database connection is alive, reconnect if needed."""
        try:
            if self.conn is None or self.conn.closed:
                self._connect()
            else:
                # Test if connection is alive
                with self.conn.cursor() as cur:
                    cur.execute('SELECT 1')
        except Exception as e:
            logger.warning(f"Connection test failed, reconnecting: {e}")
            self._connect()

    def get_user_feedbacks(self, user_id: str) -> List[Dict]:
        """
        Get user's artist feedback (likes/dislikes).

        Args:
            user_id: User ID

        Returns:
            List of feedbacks [{"artist_id": str, "action": "LIKE"|"DISLIKE"}]
        """
        try:
            with self.conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute("""
                    SELECT "artistId" as artist_id, action
                    FROM "UserArtistFeedback"
                    WHERE "userId" = %s
                """, (user_id,))
                return [dict(row) for row in cur.fetchall()]
        except Exception as e:
            logger.error(f"Error fetching user feedbacks: {e}")
            return []

    def get_events_with_lineups(self, festival_id: Optional[str] = None) -> List[Dict]:
        """
        Get events with their lineups (artist IDs).

        Args:
            festival_id: Optional filter by festival ID

        Returns:
            List of events with lineup data
        """
        try:
            with self.conn.cursor(cursor_factory=RealDictCursor) as cur:
                query = """
                    SELECT
                        e.id,
                        e.name,
                        e."startAt" as start_at,
                        e.venue,
                        array_agg(l."artistId") FILTER (WHERE l."artistId" IS NOT NULL) as artist_ids
                    FROM "Event" e
                    LEFT JOIN "Lineup" l ON e.id = l."eventId"
                    WHERE e."startAt" > NOW()
                """
                params = []

                if festival_id:
                    query += " AND e.\"festivalId\" = %s"
                    params.append(festival_id)

                query += " GROUP BY e.id ORDER BY e.\"startAt\""

                cur.execute(query, params)
                events = [dict(row) for row in cur.fetchall()]

                # Filter out events without lineup
                events = [e for e in events if e['artist_ids'] and e['artist_ids'][0] is not None]

                return events
        except Exception as e:
            logger.error(f"Error fetching events: {e}")
            return []

    def get_artist_genres(self, artist_id: str) -> List[str]:
        """
        Get genres for an artist from JSON data.

        Args:
            artist_id: Artist ID

        Returns:
            List of genre strings
        """
        # Try to find artist by ID first in the genres mapping
        for artist_name, genres in self.artist_genres.items():
            if artist_id.lower() in artist_name.lower():
                return genres

        # Fallback: get artist name from DB and lookup
        try:
            with self.conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute('SELECT name FROM "Artist" WHERE id = %s', (artist_id,))
                result = cur.fetchone()
                if result:
                    return self.artist_genres.get(result['name'], [])
        except Exception as e:
            logger.error(f"Error getting artist genres: {e}")

        return []

    def count_users(self) -> int:
        """Get total number of users."""
        try:
            with self.conn.cursor() as cur:
                cur.execute('SELECT COUNT(*) FROM "User"')
                return cur.fetchone()[0]
        except:
            return 0

    def count_events(self) -> int:
        """Get total number of upcoming events."""
        try:
            with self.conn.cursor() as cur:
                cur.execute('SELECT COUNT(*) FROM "Event" WHERE "startAt" > NOW()')
                return cur.fetchone()[0]
        except:
            return 0

    def count_artists(self) -> int:
        """Get total number of artists."""
        return len(self.artist_genres)

    def avg_feedbacks(self) -> float:
        """Get average number of feedbacks per user."""
        try:
            with self.conn.cursor() as cur:
                cur.execute("""
                    SELECT AVG(feedback_count)::float
                    FROM (
                        SELECT "userId", COUNT(*) as feedback_count
                        FROM "UserArtistFeedback"
                        GROUP BY "userId"
                    ) subquery
                """)
                result = cur.fetchone()[0]
                return float(result) if result else 0.0
        except:
            return 0.0

    def close(self):
        """Close database connection."""
        if self.conn:
            self.conn.close()
            logger.info("Database connection closed")
