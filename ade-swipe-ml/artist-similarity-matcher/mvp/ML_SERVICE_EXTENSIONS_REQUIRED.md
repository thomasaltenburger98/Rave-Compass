# ML Service Extensions Required for Backend Integration

**Status:** Backend integration implemented, awaiting ML Service changes  
**Date:** 12. Oktober 2025  
**Backend PR:** ML Service Integration for Artist Feed

---

## Overview

The NestJS backend has been refactored to use the ML Service for personalized artist recommendations. The following extensions are required in the Python FastAPI ML Service to enable full functionality.

---

## ✅ Backend Implementation Complete

### 1. ML Service Client (`ml.service.ts`)
- ✅ `startOnboarding()` - Initialize onboarding session
- ✅ `getNextArtist()` - Get single artist recommendation
- ✅ `getNextArtistBatch()` - Get batch of artists (with fallback)
- ✅ `submitOnboardingFeedback()` - Submit user feedback
- ✅ `checkOnboardingStatus()` - Check if session exists

### 2. Feed Service (`recommend.service.ts`)
- ✅ `getFeed()` - Hybrid ML + fallback implementation
- ✅ `getFeedFallback()` - Legacy database-only feed
- ✅ `calculateMLPhaseScore()` - Score calculation based on ML phase
- ✅ Cold-start detection (< 3 feedbacks)
- ✅ ML Service availability check
- ✅ Festival filtering support

### 3. Feedback Service (`feedback.service.ts`)
- ✅ `syncFeedbackWithMLService()` - Automatic sync on feedback
- ✅ Non-blocking error handling
- ✅ Artist name resolution (ML Service uses names)

---

## 🔧 Required ML Service Extensions

### Extension 1: Batch Endpoint (HIGH PRIORITY)

**Endpoint:** `POST /api/v1/onboarding/next-batch`

**Purpose:** Reduce HTTP overhead by returning multiple artists in one request.

**Request:**
```json
{
  "user_id": "cmgce1d7d0000lw2xy0trk3ka",
  "batch_size": 10,
  "festival_id": "ade2025"
}
```

**Response:**
```json
{
  "status": "success",
  "artists": [
    {
      "artist": "Amelie Lens",
      "artist_id": "cmg2cdt2e000f307nbhh6p15z",
      "genres": ["techno", "hard techno"],
      "cluster_id": 12,
      "phase": "exploration"
    },
    {
      "artist": "Charlotte de Witte",
      "artist_id": "cmg2cdt2e000g307nbhh6p16a",
      "genres": ["techno", "peak time techno"],
      "cluster_id": 12,
      "phase": "exploration"
    }
  ],
  "progress": {
    "current": 15,
    "total": 100,
    "percentage": 15.0
  }
}
```

**Implementation Notes:**
- Call internal `get_next_artist()` multiple times
- Mark all returned artists as "presented" in session state
- Maintain consistent phase and progress tracking
- Return early if onboarding completed

**Backend Fallback:**
If this endpoint is not available, backend falls back to sequential calls to `/onboarding/next`, but this is **10x slower** (10 HTTP requests vs 1).

---

### Extension 2: Festival Filter (MEDIUM PRIORITY)

**Endpoints to extend:**
- `POST /api/v1/onboarding/next`
- `POST /api/v1/onboarding/next-batch`

**New Parameter:**
```json
{
  "user_id": "...",
  "festival_id": "ade2025"  // NEW: Filter artists by festival
}
```

**Implementation:**
```python
def get_next_artist(user_id: str, festival_id: Optional[str] = None):
    # Get artist from sampling logic
    artist = self._sample_next_artist(user_id)
    
    # If festival filter is provided, check if artist is in lineup
    if festival_id:
        artist_in_festival = self._check_artist_in_festival(artist.id, festival_id)
        if not artist_in_festival:
            # Skip this artist and try next
            return self.get_next_artist(user_id, festival_id)
    
    return artist

def _check_artist_in_festival(artist_id: str, festival_id: str) -> bool:
    """Check if artist is in any lineup for the given festival"""
    query = """
        SELECT COUNT(*) 
        FROM lineup l
        JOIN event e ON l.event_id = e.id
        WHERE l.artist_id = %s AND e.festival_id = %s
    """
    # Execute query and return True if count > 0
```

**Alternative (Simpler):**
Pre-filter artist pool to only include artists with lineup entries for the selected festival at session start.

**Why Important:**
- Users select a specific festival in the app
- Recommendations should only include artists playing at that festival
- Without this, users see irrelevant artists

---

### Extension 3: Artist ID Support (LOW PRIORITY, NICE-TO-HAVE)

**Current Problem:**
- ML Service uses `artist` (name string) in requests/responses
- Backend uses `artist_id` (UUID) as primary key
- Name-based matching is error-prone (typos, aliases, encoding issues)

**Solution 1: Add artist_id to responses (RECOMMENDED)**

Extend existing endpoints to include `artist_id`:

```python
# Current response
{
  "artist": "Amelie Lens",
  "genres": ["techno"]
}

# Extended response
{
  "artist": "Amelie Lens",
  "artist_id": "cmg2cdt2e000f307nbhh6p15z",  # NEW
  "genres": ["techno"]
}
```

**Implementation:**
```python
# Load artist data with IDs at initialization
self.artists_df = pd.read_sql("""
    SELECT id as artist_id, name, genres
    FROM artist
""", db_connection)

# Include artist_id in responses
def get_next_artist(user_id: str):
    artist_name = self._sample_next_artist_name(user_id)
    artist_row = self.artists_df[self.artists_df['name'] == artist_name].iloc[0]
    
    return {
        "artist": artist_name,
        "artist_id": artist_row['artist_id'],  # NEW
        "genres": artist_row['genres']
    }
```

**Solution 2: Accept artist_id in feedback (BONUS)**

```json
{
  "user_id": "...",
  "artist": "Amelie Lens",
  "artist_id": "cmg2cdt2e000f307nbhh6p15z",  // NEW (optional)
  "action": "LIKE"
}
```

**Algorithm Note:**
You mentioned algorithm logic should NOT change. This is purely an **additional field** in the response/request. The sampling logic remains unchanged:
- Still uses artist names internally
- Still tracks presented artists by name
- artist_id is just "metadata" for backend convenience

---

## 🎯 Priority Implementation Order

### Phase 1 (Critical for Performance)
1. **Batch Endpoint** (`/onboarding/next-batch`)
   - Without this: 10x slower feed loading
   - Estimated effort: 2-3 hours
   - Impact: HIGH

### Phase 2 (Critical for Correctness)
2. **Festival Filter** (parameter in existing endpoints)
   - Without this: Users see wrong artists
   - Estimated effort: 3-4 hours (with DB queries)
   - Impact: HIGH

### Phase 3 (Quality of Life)
3. **Artist ID Support** (additional response field)
   - Without this: Name matching issues (edge cases)
   - Estimated effort: 1-2 hours
   - Impact: MEDIUM

---

## 🧪 Testing Recommendations

### Test Scenario 1: Batch Endpoint
```bash
# Start onboarding
curl -X POST "http://localhost:8000/api/v1/onboarding/start" \
  -H "Content-Type: application/json" \
  -d '{"user_id": "test_user_1", "n_clusters": 25}'

# Get batch of 10 artists
curl -X POST "http://localhost:8000/api/v1/onboarding/next-batch" \
  -H "Content-Type: application/json" \
  -d '{"user_id": "test_user_1", "batch_size": 10}'

# Verify:
# - Returns exactly 10 artists (or less if onboarding complete)
# - All artists have unique IDs
# - Progress percentage increases correctly
# - Phase transitions work (exploration → refinement → precision)
```

### Test Scenario 2: Festival Filter
```bash
# Get artists for specific festival
curl -X POST "http://localhost:8000/api/v1/onboarding/next-batch" \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "test_user_1",
    "batch_size": 10,
    "festival_id": "ade2025"
  }'

# Verify:
# - All returned artists have lineup entries for ADE 2025
# - Query DB: SELECT * FROM lineup l JOIN event e ON l.event_id = e.id 
#             WHERE l.artist_id IN (...) AND e.festival_id = 'ade2025'
```

### Test Scenario 3: Artist ID
```bash
# Get next artist with ID
curl -X POST "http://localhost:8000/api/v1/onboarding/next" \
  -H "Content-Type: application/json" \
  -d '{"user_id": "test_user_1"}' | jq .

# Verify response includes artist_id:
# {
#   "artist": "Amelie Lens",
#   "artist_id": "cmg2cdt2e000f307nbhh6p15z",
#   ...
# }
```

---

## 📊 Expected Performance Impact

| Metric | Before | After (with extensions) | Improvement |
|--------|--------|------------------------|-------------|
| **Feed Load Time** | ~300ms (10 sequential calls) | ~30ms (1 batch call) | **10x faster** |
| **Accuracy** | ~95% (name matching errors) | ~100% (ID-based) | **+5%** |
| **User Satisfaction** | Artists from wrong festival | Artists from selected festival | **Correct** |

---

## 🔄 Backend Compatibility

The backend implementation includes **graceful fallbacks**:

1. **No ML Service available** → Use legacy database-only feed
2. **No batch endpoint** → Use sequential single-artist calls (slower)
3. **No festival filter** → Backend filters after receiving results (less efficient)
4. **No artist_id** → Use name-based matching (slightly error-prone)

**This means:** The system works WITHOUT these extensions, but with reduced performance and accuracy.

---

## 📝 Backend Environment Variable

Add to `.env`:
```env
ML_SERVICE_URL=http://localhost:8000
```

**Production:** Update to ML Service production URL (e.g., Railway deployment)

---

## 🤝 Integration Checklist

**Before ML Service Extensions:**
- [x] Backend can start without ML Service
- [x] Backend detects ML Service availability
- [x] Backend falls back to legacy feed if ML unavailable
- [x] Feedback sync is non-blocking

**After ML Service Extensions (Phase 1):**
- [ ] Deploy batch endpoint to ML Service
- [ ] Test batch endpoint with backend
- [ ] Monitor performance improvement (logs show "Received X artists from ML Service")
- [ ] Verify onboarding progress tracking

**After ML Service Extensions (Phase 2):**
- [ ] Deploy festival filter to ML Service
- [ ] Test with different festivals (ADE 2025, Tomorrowland, etc.)
- [ ] Verify all recommended artists are in correct festival lineup

**After ML Service Extensions (Phase 3):**
- [ ] Deploy artist_id support to ML Service
- [ ] Update backend to use artist_id for feedback sync
- [ ] Monitor for name matching errors (should drop to 0%)

---

## 🐛 Known Issues & Workarounds

### Issue 1: Sequential Fallback is Slow
**Symptom:** Feed loading takes 200-300ms  
**Workaround:** Reduce `batch_size` to 5-7 artists  
**Fix:** Implement batch endpoint (Extension 1)

### Issue 2: Wrong Festival Artists
**Symptom:** User sees artists not playing at their selected festival  
**Workaround:** Backend filters after receiving (some API waste)  
**Fix:** Implement festival filter (Extension 2)

### Issue 3: "Artist not found" errors in logs
**Symptom:** `[syncFeedback] Artist not found: xyz`  
**Cause:** Name mismatch between ML Service and Database  
**Workaround:** ML Service uses exact DB names  
**Fix:** Implement artist_id support (Extension 3)

---

## 📚 Additional Resources

- **ML Service API Docs:** `/docs` (Swagger UI)
- **Backend Logs:** Check `[getFeed]` and `[syncFeedback]` prefixes
- **Database Schema:** `prisma/schema.prisma`
- **Artist Data:** Query `SELECT id, name FROM artist` to see ID-name mapping

---

## ✉️ Questions?

For implementation questions or clarification:
1. Check existing ML Service code in `mvp/recommendation-service/`
2. Review API documentation in `ML_SERVICE_API.md`
3. Test with Swagger UI at `http://localhost:8000/docs`

---

**Last Updated:** 12. Oktober 2025  
**Author:** AI Assistant + Thomas  
**Version:** 1.0.0
