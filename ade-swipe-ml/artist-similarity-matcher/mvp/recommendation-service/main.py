from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from pydantic_settings import BaseSettings
from typing import List, Optional, Dict, Any
import logging
from contextlib import asynccontextmanager
from pathlib import Path
import json

from data.database_loader import DatabaseDataLoader
from recommenders.hybrid_matcher import HybridArtistGenreRecommender
from recommenders.genre_matcher import GenreBasedRecommender
from artist_sampler import ClusterBasedSampler

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


# Settings
class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql://user:password@localhost:5432/ade_swipe"
    REDIS_URL: str = "redis://localhost:6379"
    ARTIST_GENRES_PATH: str = "../web-scraper/artists_genres.json"
    EVENT_ARTISTS_PATH: str = "../web-scraper/event_artists.json"
    ALPHA: float = 0.7
    DISLIKE_PENALTY: float = -0.5
    MIN_FEEDBACKS_FOR_RECOMMENDATIONS: int = 3

    class Config:
        env_file = ".env"


settings = Settings()


# Global data loader
data_loader: Optional[DatabaseDataLoader] = None
hybrid_recommender: Optional[HybridArtistGenreRecommender] = None
genre_recommender: Optional[GenreBasedRecommender] = None

# Global onboarding samplers (one per user session)
user_samplers: Dict[str, ClusterBasedSampler] = {}

# Load artist data for sampler initialization
artists_genres_data: Optional[Dict[str, List[str]]] = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler."""
    global data_loader, hybrid_recommender, genre_recommender, artists_genres_data

    # Startup
    logger.info("Starting recommendation service...")
    try:
        data_loader = DatabaseDataLoader(
            db_url=settings.DATABASE_URL,
            artist_genres_path=settings.ARTIST_GENRES_PATH,
            event_artists_path=settings.EVENT_ARTISTS_PATH
        )

        hybrid_recommender = HybridArtistGenreRecommender(
            get_artist_genres_func=data_loader.get_artist_genres,
            alpha=settings.ALPHA,
            dislike_penalty=settings.DISLIKE_PENALTY
        )

        genre_recommender = GenreBasedRecommender(
            get_artist_genres_func=data_loader.get_artist_genres
        )

        # Load artist-genre data for sampler
        artist_genres_path = Path(settings.ARTIST_GENRES_PATH)
        if artist_genres_path.exists():
            with open(artist_genres_path, 'r', encoding='utf-8') as f:
                artists_genres_data = json.load(f)
            logger.info(f"Loaded {len(artists_genres_data)} artists for sampling")
        else:
            logger.warning(f"Artist genres file not found: {artist_genres_path}")
            artists_genres_data = {}

        logger.info("Recommendation service started successfully")
    except Exception as e:
        logger.error(f"Failed to start service: {e}")
        raise

    yield

    # Shutdown
    logger.info("Shutting down recommendation service...")
    if data_loader:
        data_loader.close()


app = FastAPI(
    title="Rave Compass Recommendation API",
    description="Event recommendation service for festival discovery",
    version="1.0.0",
    lifespan=lifespan
)


# Request/Response Models
class RecommendRequest(BaseModel):
    user_id: str = Field(..., description="User ID from database")
    top_k: int = Field(20, ge=1, le=100, description="Number of recommendations")
    festival_id: Optional[str] = Field(None, description="Optional festival filter")
    min_score: float = Field(0.0, ge=0.0, le=1.0, description="Minimum score threshold")
    exclude_event_ids: List[str] = Field(default_factory=list, description="Events to exclude")


class RecommendResponse(BaseModel):
    event_id: str
    score: float
    artist_score: Optional[float] = None
    genre_score: Optional[float] = None
    matched_artists: List[str]
    matched_artists_count: Optional[int] = None
    top_genres: List[str]
    explanation: str


class StatsResponse(BaseModel):
    total_users: int
    total_events: int
    total_artists: int
    avg_feedbacks_per_user: float


# Genre Profile Request/Response Models
class GenreProfileRequest(BaseModel):
    user_id: str = Field(..., description="User identifier")


class GenreProfileResponse(BaseModel):
    genreScores: Dict[str, float] = Field(default_factory=dict, description="Genre scores")
    subgenreScores: Dict[str, float] = Field(default_factory=dict, description="Subgenre scores")
    facetScores: Dict[str, float] = Field(default_factory=dict, description="Facet scores")


# Onboarding Request/Response Models
class OnboardingStartRequest(BaseModel):
    user_id: str = Field(..., description="User identifier")
    n_clusters: int = Field(25, ge=10, le=50, description="Number of clusters")


class OnboardingStartResponse(BaseModel):
    status: str
    user_id: str
    total_artists: int
    total_genres: int
    n_clusters: int
    message: str


class OnboardingNextRequest(BaseModel):
    user_id: str = Field(..., description="User identifier")
    festival_id: Optional[str] = Field(None, description="Festival filter")


class OnboardingNextBatchRequest(BaseModel):
    user_id: str = Field(..., description="User identifier")
    batch_size: int = Field(10, ge=1, le=50, description="Number of artists to return")
    festival_id: Optional[str] = Field(None, description="Festival filter")


class ArtistRecommendation(BaseModel):
    artist: str
    artist_id: Optional[str] = None
    genres: List[str]
    cluster_id: int
    phase: str


class OnboardingNextResponse(BaseModel):
    status: str
    artist: Optional[str] = None
    artist_id: Optional[str] = None
    genres: Optional[List[str]] = None
    cluster_id: Optional[int] = None
    phase: Optional[str] = None
    progress: Optional[Dict[str, Any]] = None
    message: Optional[str] = None
    stats: Optional[Dict[str, Any]] = None


class OnboardingNextBatchResponse(BaseModel):
    status: str
    artists: List[ArtistRecommendation]
    progress: Dict[str, Any]
    message: Optional[str] = None


class OnboardingFeedbackRequest(BaseModel):
    user_id: str = Field(..., description="User identifier")
    artist: str = Field(..., description="Artist name")
    artist_id: Optional[str] = Field(None, description="Artist ID (optional)")
    action: str = Field(..., description="LIKE or DISLIKE")


class OnboardingFeedbackResponse(BaseModel):
    status: str
    feedback_count: int
    phase: str
    message: str


class OnboardingStatsResponse(BaseModel):
    user_id: str
    total_feedbacks: int
    artists_presented: int
    clusters_covered: int
    cluster_coverage_percentage: float
    genres_covered: int
    genre_coverage_percentage: float
    like_rate: float
    current_phase: str
    top_clusters: List[Dict[str, Any]]


# Endpoints
@app.post("/api/v1/recommend", response_model=List[RecommendResponse])
async def recommend_events(request: RecommendRequest):
    """
    Get personalized event recommendations for a user.
    """
    try:
        if not data_loader or not hybrid_recommender or not genre_recommender:
            raise HTTPException(status_code=503, detail="Service not initialized")

        # Get user feedbacks
        feedbacks = data_loader.get_user_feedbacks(request.user_id)

        # Cold start handling
        if len(feedbacks) < settings.MIN_FEEDBACKS_FOR_RECOMMENDATIONS:
            logger.info(f"Cold start for user {request.user_id}: {len(feedbacks)} feedbacks")
            # Could return popular events here, for now return empty
            return []

        # Get events
        events = data_loader.get_events_with_lineups(request.festival_id)

        # Filter excluded events
        events = [e for e in events if e['id'] not in request.exclude_event_ids]

        if not events:
            return []

        # Generate recommendations using hybrid recommender
        recommendations = hybrid_recommender.recommend(
            user_feedbacks=feedbacks,
            events=events,
            top_k=request.top_k
        )

        # Filter by minimum score
        recommendations = [r for r in recommendations if r['score'] >= request.min_score]

        logger.info(f"Generated {len(recommendations)} recommendations for user {request.user_id}")

        return [RecommendResponse(**rec) for rec in recommendations]

    except Exception as e:
        logger.error(f"Error generating recommendations: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/v1/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "version": "1.0.0",
        "service": "recommendation-api"
    }


@app.get("/api/v1/stats", response_model=StatsResponse)
async def get_stats():
    """Get recommendation engine statistics."""
    try:
        if not data_loader:
            raise HTTPException(status_code=503, detail="Service not initialized")

        return StatsResponse(
            total_users=data_loader.count_users(),
            total_events=data_loader.count_events(),
            total_artists=data_loader.count_artists(),
            avg_feedbacks_per_user=data_loader.avg_feedbacks()
        )
    except Exception as e:
        logger.error(f"Error fetching stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== GENRE PROFILE CALCULATION ====================

@app.post("/api/v1/calculate-genre-profile", response_model=GenreProfileResponse)
async def calculate_genre_profile(request: GenreProfileRequest):
    """
    Calculate user's genre/subgenre/facet preference profile based on artist feedbacks.

    Uses Hierarchy-Aware algorithm:
    - LIKE weight: +1.0 (full contribution)
    - DISLIKE weight: -0.3 (light penalty)
    - No multi-genre normalization (full weight for each genre)
    - Normalize by number of LIKES only
    - Clip negative scores to 0
    - Minimum 3 feedbacks required

    Returns all genres/subgenres/facets sorted by score (descending).
    """
    try:
        if not data_loader:
            raise HTTPException(status_code=503, detail="Service not initialized")

        logger.info(f"[GenreProfile] Calculating profile for user {request.user_id}")

        # Step 1: Get user feedbacks from database
        feedbacks = data_loader.get_user_feedbacks(request.user_id)

        # Step 2: Cold start check (minimum 3 feedbacks)
        if len(feedbacks) < 3:
            logger.info(f"[GenreProfile] Cold start for user {request.user_id}: {len(feedbacks)} feedbacks")
            return GenreProfileResponse(
                genreScores={},
                subgenreScores={},
                facetScores={}
            )

        # Step 3: Separate likes and dislikes
        likes = [f for f in feedbacks if f['action'] == 'LIKE']
        dislikes = [f for f in feedbacks if f['action'] == 'DISLIKE']

        logger.info(f"[GenreProfile] User {request.user_id}: {len(likes)} likes, {len(dislikes)} dislikes")

        # Step 4: Initialize score accumulators
        from collections import defaultdict
        genre_scores = defaultdict(float)
        subgenre_scores = defaultdict(float)
        facet_scores = defaultdict(float)

        # Step 5: Process LIKES (full weight +1.0)
        for feedback in likes:
            artist_id = feedback['artist_id']

            # Get artist details from database
            try:
                data_loader.ensure_connection()
                with data_loader.conn.cursor() as cur:
                    # Get genre
                    cur.execute('''
                        SELECT g.id
                        FROM "Artist" a
                        LEFT JOIN "Genre" g ON a."genreId" = g.id
                        WHERE a.id = %s
                    ''', (artist_id,))
                    genre_result = cur.fetchone()
                    if genre_result and genre_result[0]:
                        genre_scores[genre_result[0]] += 1.0

                    # Get subgenres with weights
                    cur.execute('''
                        SELECT s.id
                        FROM "ArtistSubgenre" asg
                        JOIN "SubGenre" s ON asg."subgenreId" = s.id
                        WHERE asg."artistId" = %s
                    ''', (artist_id,))
                    subgenres = cur.fetchall()
                    for (subgenre_id,) in subgenres:
                        subgenre_scores[subgenre_id] += 1.0

                    # Get facets with weights
                    cur.execute('''
                        SELECT f.id
                        FROM "ArtistFacet" af
                        JOIN "Facet" f ON af."facetId" = f.id
                        WHERE af."artistId" = %s
                    ''', (artist_id,))
                    facets = cur.fetchall()
                    for (facet_id,) in facets:
                        facet_scores[facet_id] += 1.0

            except Exception as e:
                logger.warning(f"[GenreProfile] Error fetching artist {artist_id}: {e}")
                continue

        # Step 6: Process DISLIKES (light penalty -0.3)
        for feedback in dislikes:
            artist_id = feedback['artist_id']

            try:
                data_loader.ensure_connection()
                with data_loader.conn.cursor() as cur:
                    # Get genre
                    cur.execute('''
                        SELECT g.id
                        FROM "Artist" a
                        LEFT JOIN "Genre" g ON a."genreId" = g.id
                        WHERE a.id = %s
                    ''', (artist_id,))
                    genre_result = cur.fetchone()
                    if genre_result and genre_result[0]:
                        genre_scores[genre_result[0]] -= 0.3

                    # Get subgenres
                    cur.execute('''
                        SELECT s.id
                        FROM "ArtistSubgenre" asg
                        JOIN "SubGenre" s ON asg."subgenreId" = s.id
                        WHERE asg."artistId" = %s
                    ''', (artist_id,))
                    subgenres = cur.fetchall()
                    for (subgenre_id,) in subgenres:
                        subgenre_scores[subgenre_id] -= 0.3

                    # Get facets
                    cur.execute('''
                        SELECT f.id
                        FROM "ArtistFacet" af
                        JOIN "Facet" f ON af."facetId" = f.id
                        WHERE af."artistId" = %s
                    ''', (artist_id,))
                    facets = cur.fetchall()
                    for (facet_id,) in facets:
                        facet_scores[facet_id] -= 0.3

            except Exception as e:
                logger.warning(f"[GenreProfile] Error fetching artist {artist_id}: {e}")
                continue

        # Step 7: Normalize by number of LIKES
        normalizer = len(likes) if len(likes) > 0 else 1

        genre_scores_normalized = {g: s / normalizer for g, s in genre_scores.items()}
        subgenre_scores_normalized = {s: score / normalizer for s, score in subgenre_scores.items()}
        facet_scores_normalized = {f: score / normalizer for f, score in facet_scores.items()}

        # Step 8: Clip negative scores to 0
        genre_scores_normalized = {g: max(0.0, s) for g, s in genre_scores_normalized.items()}
        subgenre_scores_normalized = {s: max(0.0, score) for s, score in subgenre_scores_normalized.items()}
        facet_scores_normalized = {f: max(0.0, score) for f, score in facet_scores_normalized.items()}

        # Step 9: Sort by value (descending) and return
        genre_scores_sorted = dict(sorted(genre_scores_normalized.items(), key=lambda x: x[1], reverse=True))
        subgenre_scores_sorted = dict(sorted(subgenre_scores_normalized.items(), key=lambda x: x[1], reverse=True))
        facet_scores_sorted = dict(sorted(facet_scores_normalized.items(), key=lambda x: x[1], reverse=True))

        logger.info(f"[GenreProfile] Profile calculated: {len(genre_scores_sorted)} genres, "
                   f"{len(subgenre_scores_sorted)} subgenres, {len(facet_scores_sorted)} facets")

        return GenreProfileResponse(
            genreScores=genre_scores_sorted,
            subgenreScores=subgenre_scores_sorted,
            facetScores=facet_scores_sorted
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[GenreProfile] Error calculating profile: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== ONBOARDING / ARTIST SAMPLING ENDPOINTS ====================

@app.post("/api/v1/onboarding/start", response_model=OnboardingStartResponse)
async def start_onboarding(request: OnboardingStartRequest):
    """
    Initialize artist sampling onboarding for a user.
    Creates a new ClusterBasedSampler instance with K-Means clustering.
    """
    try:
        if not artists_genres_data:
            raise HTTPException(status_code=503, detail="Artist data not loaded")

        logger.info(f"[Onboarding] Starting session for user {request.user_id}")

        # Create new sampler for user
        sampler = ClusterBasedSampler(
            artists_genres_map=artists_genres_data,
            n_clusters=request.n_clusters,
            random_state=42
        )

        # Store in global dictionary
        user_samplers[request.user_id] = sampler

        # Get unique genres count
        all_genres = set()
        for genres in artists_genres_data.values():
            all_genres.update(genres)

        logger.info(f"[Onboarding] Created sampler with {request.n_clusters} clusters for user {request.user_id}")

        return OnboardingStartResponse(
            status="success",
            user_id=request.user_id,
            total_artists=len(artists_genres_data),
            total_genres=len(all_genres),
            n_clusters=request.n_clusters,
            message="Onboarding session initialized"
        )

    except Exception as e:
        logger.error(f"[Onboarding] Error starting session: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/v1/onboarding/ensure-loaded")
async def ensure_onboarding_loaded(request: OnboardingNextRequest):
    """
    Ensure user session is loaded in memory.
    If not in memory, try to load from disk.
    If not on disk, session doesn't exist (return not_found status).
    
    This endpoint provides automatic lazy loading for robustness against ML Service restarts.
    """
    try:
        # Check if session is already in memory
        if request.user_id in user_samplers:
            logger.info(f"[Onboarding] Session already in memory for user {request.user_id}")
            return {
                "status": "loaded",
                "message": "Session already in memory"
            }
        
        # Try to load from disk
        states_dir = Path("states")
        filepath = states_dir / f"user_{request.user_id}.pkl"
        
        if not filepath.exists():
            logger.warning(f"[Onboarding] No saved state found for user {request.user_id}")
            return {
                "status": "not_found",
                "message": "No session found on disk"
            }
        
        # Load state from disk
        logger.info(f"[Onboarding] Loading session from disk for user {request.user_id}")
        sampler = ClusterBasedSampler.load_state(str(filepath))
        user_samplers[request.user_id] = sampler
        
        logger.info(f"[Onboarding] Successfully loaded session for user {request.user_id} (feedbacks: {sampler.feedback_count})")
        
        return {
            "status": "loaded",
            "message": "Session loaded from disk",
            "feedback_count": sampler.feedback_count,
            "phase": sampler.get_phase()
        }
        
    except Exception as e:
        logger.error(f"[Onboarding] Error ensuring session loaded: {e}")
        raise HTTPException(status_code=500, detail=str(e))


def _get_artist_id_from_name(artist_name: str) -> Optional[str]:
    """Get artist ID from database by name."""
    if not data_loader:
        logger.warning(f"[Onboarding] data_loader is None for artist: {artist_name}")
        return None
    try:
        # Ensure connection is alive
        data_loader.ensure_connection()
        
        # Query database for artist ID
        with data_loader.conn.cursor() as cur:
            cur.execute('SELECT id FROM "Artist" WHERE name = %s', (artist_name,))
            result = cur.fetchone()
            artist_id = result[0] if result else None
            
            if not artist_id:
                logger.warning(f"[Onboarding] No database match for artist: {artist_name}")
            else:
                logger.debug(f"[Onboarding] Found artist ID {artist_id} for: {artist_name}")
            
            return artist_id
    except Exception as e:
        logger.warning(f"[Onboarding] Could not fetch artist ID for {artist_name}: {e}")
        return None


def _check_artist_in_festival(artist_id: str, festival_id: str) -> bool:
    """Check if artist is in any lineup for the given festival."""
    if not data_loader or not artist_id:
        return True  # Allow if we can't verify
    try:
        # Ensure connection is alive
        data_loader.ensure_connection()
        
        with data_loader.conn.cursor() as cur:
            cur.execute('''
                SELECT COUNT(*) 
                FROM "Lineup" l
                JOIN "Event" e ON l."eventId" = e.id
                WHERE l."artistId" = %s AND e."festivalId" = %s
            ''', (artist_id, festival_id))
            result = cur.fetchone()
            return result[0] > 0 if result else False
    except Exception as e:
        logger.warning(f"[Onboarding] Error checking festival filter: {e}")
        return True  # Allow on error


@app.post("/api/v1/onboarding/next", response_model=OnboardingNextResponse)
async def get_next_artist(request: OnboardingNextRequest):
    """
    Get next artist for user to rate (single artist).
    Supports optional festival filtering.
    """
    try:
        # Check if user has active session
        if request.user_id not in user_samplers:
            raise HTTPException(
                status_code=404, 
                detail="User onboarding session not found. Please call /onboarding/start first."
            )

        sampler = user_samplers[request.user_id]

        # Remove feedback limit: allow unlimited feedbacks

        # Sample next artist
        max_attempts = 100  # Prevent infinite loop
        for _ in range(max_attempts):
            artist, cluster_id, phase = sampler.sample_next_artist()

            if artist is None:
                return OnboardingNextResponse(
                    status="completed",
                    message="No more artists available",
                    stats=sampler.get_stats()
                )

            # Get artist ID
            artist_id = _get_artist_id_from_name(artist)

            # Apply festival filter if provided
            if request.festival_id and artist_id:
                if not _check_artist_in_festival(artist_id, request.festival_id):
                    logger.debug(f"[Onboarding] Skipping {artist} (not in festival {request.festival_id})")
                    sampler.presented_artists.add(artist)  # Mark as presented to avoid resampling
                    continue

            # Artist passed filter
            genres = sampler.artists_genres_map.get(artist, [])

            return OnboardingNextResponse(
                status="success",
                artist=artist,
                artist_id=artist_id,
                genres=genres,
                cluster_id=cluster_id,
                phase=phase,
                progress={
                    "current": sampler.feedback_count,
                    "total": sampler.feedback_count + 1,
                    "percentage": 100.0 if sampler.feedback_count == 0 else (sampler.feedback_count / (sampler.feedback_count + 1)) * 100
                }
            )

        # Max attempts reached
        logger.warning(f"[Onboarding] Max attempts reached for user {request.user_id}")
        return OnboardingNextResponse(
            status="completed",
            message="No suitable artists found",
            stats=sampler.get_stats()
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[Onboarding] Error getting next artist: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/v1/onboarding/next-batch", response_model=OnboardingNextBatchResponse)
async def get_next_artist_batch(request: OnboardingNextBatchRequest):
    """
    Get batch of artists for user to rate (PHASE 1: Batch Endpoint).
    Significantly reduces HTTP overhead by returning multiple artists in one request.
    Supports optional festival filtering.
    """
    try:
        # Check if user has active session
        if request.user_id not in user_samplers:
            raise HTTPException(
                status_code=404,
                detail="User onboarding session not found. Please call /onboarding/start first."
            )

        sampler = user_samplers[request.user_id]

        # Remove feedback limit: allow unlimited feedbacks

        artists_batch = []
        max_attempts = request.batch_size * 10  # Allow some filtering attempts

        for _ in range(max_attempts):
            if len(artists_batch) >= request.batch_size:
                break

            # Sample next artist
            artist, cluster_id, phase = sampler.sample_next_artist()

            if artist is None:
                break

            # Get artist ID
            artist_id = _get_artist_id_from_name(artist)

            # Apply festival filter if provided
            if request.festival_id and artist_id:
                if not _check_artist_in_festival(artist_id, request.festival_id):
                    logger.debug(f"[Onboarding] Skipping {artist} (not in festival {request.festival_id})")
                    sampler.presented_artists.add(artist)  # Mark as presented
                    continue

            # Artist passed filter
            genres = sampler.artists_genres_map.get(artist, [])

            artists_batch.append(ArtistRecommendation(
                artist=artist,
                artist_id=artist_id,
                genres=genres,
                cluster_id=cluster_id,
                phase=phase
            ))

        logger.info(f"[Onboarding] Returning batch of {len(artists_batch)} artists for user {request.user_id}")

        return OnboardingNextBatchResponse(
            status="success",
            artists=artists_batch,
            progress={
                "current": sampler.feedback_count,
                "total": sampler.feedback_count + 1,
                "percentage": 100.0 if sampler.feedback_count == 0 else (sampler.feedback_count / (sampler.feedback_count + 1)) * 100
            }
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[Onboarding] Error getting artist batch: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/v1/onboarding/feedback", response_model=OnboardingFeedbackResponse)
async def submit_onboarding_feedback(request: OnboardingFeedbackRequest):
    """
    Submit user feedback for an artist.
    Updates cluster preferences and tracking state.
    Automatically saves state to disk every 10 feedbacks for persistence.
    """
    try:
        # Validate action
        if request.action not in ["LIKE", "DISLIKE"]:
            raise HTTPException(
                status_code=400,
                detail="action must be LIKE or DISLIKE"
            )

        # Check if user has active session
        if request.user_id not in user_samplers:
            raise HTTPException(
                status_code=404,
                detail="User onboarding session not found"
            )

        sampler = user_samplers[request.user_id]

        # Update feedback
        sampler.update_feedback(request.artist, request.action)

        logger.info(f"[Onboarding] User {request.user_id} {request.action}d {request.artist} (feedback #{sampler.feedback_count})")

        # Auto-save state every 10 feedbacks for persistence
        if sampler.feedback_count % 10 == 0:
            try:
                states_dir = Path("states")
                states_dir.mkdir(exist_ok=True)
                filepath = states_dir / f"user_{request.user_id}.pkl"
                sampler.save_state(str(filepath))
                logger.info(f"[Onboarding] Auto-saved state for user {request.user_id} at {sampler.feedback_count} feedbacks")
            except Exception as save_error:
                logger.error(f"[Onboarding] Failed to auto-save state: {save_error}")
                # Don't fail the request if save fails

        return OnboardingFeedbackResponse(
            status="success",
            feedback_count=sampler.feedback_count,
            phase=sampler.get_phase(),
            message="Feedback recorded"
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[Onboarding] Error submitting feedback: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/v1/onboarding/stats", response_model=OnboardingStatsResponse)
async def get_onboarding_stats(user_id: str):
    """
    Get comprehensive onboarding statistics for a user.
    """
    try:
        if user_id not in user_samplers:
            raise HTTPException(
                status_code=404,
                detail="User onboarding session not found"
            )

        sampler = user_samplers[user_id]
        stats = sampler.get_stats()

        return OnboardingStatsResponse(**stats, user_id=user_id)

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[Onboarding] Error getting stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/v1/onboarding/save")
async def save_onboarding_state(request: OnboardingNextRequest):
    """
    Save user's onboarding state to persistent storage.
    """
    try:
        if request.user_id not in user_samplers:
            raise HTTPException(
                status_code=404,
                detail="User onboarding session not found"
            )

        sampler = user_samplers[request.user_id]

        # Create states directory if it doesn't exist
        states_dir = Path("states")
        states_dir.mkdir(exist_ok=True)

        # Save state
        filepath = states_dir / f"user_{request.user_id}.pkl"
        sampler.save_state(str(filepath))

        logger.info(f"[Onboarding] Saved state for user {request.user_id}")

        return {
            "status": "success",
            "message": "Onboarding state saved",
            "filepath": str(filepath)
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[Onboarding] Error saving state: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/v1/onboarding/load")
async def load_onboarding_state(request: OnboardingNextRequest):
    """
    Load previously saved onboarding state from storage.
    """
    try:
        states_dir = Path("states")
        filepath = states_dir / f"user_{request.user_id}.pkl"

        if not filepath.exists():
            raise HTTPException(
                status_code=404,
                detail="Onboarding state file not found for user"
            )

        # Load state
        sampler = ClusterBasedSampler.load_state(str(filepath))
        user_samplers[request.user_id] = sampler

        logger.info(f"[Onboarding] Loaded state for user {request.user_id}")

        return {
            "status": "success",
            "message": "Onboarding state loaded",
            "progress": {
                "feedbacks": sampler.feedback_count,
                "phase": sampler.get_phase(),
                "genres_covered": sampler.get_stats()["genres_covered"]
            }
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[Onboarding] Error loading state: {e}")
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
