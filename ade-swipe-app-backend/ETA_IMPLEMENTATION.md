# ETA Implementation Documentation

## Overview

The ETA (Estimated Time of Arrival) service has been implemented with Google Maps Routes API integration to calculate travel times and distances between users and events.

## Features

### 1. Automatic ETA Calculation
- When a user requests an ETA for an event, the system automatically calculates the travel time and distance
- Uses Google Maps Routes API for accurate routing information
- Falls back to straight-line distance calculation if Google Maps API is unavailable
- Supports multiple transport modes: walking, driving, cycling, public transport

### 2. Caching and Validation
- ETAs are cached in the database to avoid unnecessary API calls
- ETAs are considered valid for 24 hours (configurable)
- Automatic refresh when ETA data is stale

### 3. Transport Modes
- **walking**: Pedestrian routes
- **driving**: Car routes with traffic considerations
- **cycling**: Bicycle routes
- **public_transport**: Public transportation routes

## API Endpoints

### Get ETA for Event
```
GET /api/eta/event/:eventId
```
Returns the ETA for the authenticated user to the specified event. If no ETA exists or it's stale, a new one will be calculated.

### Calculate ETA from Location
```
POST /api/eta/calculate
Body: {
  "userLat": 52.3676,
  "userLng": 4.9041,
  "eventId": "event123",
  "transportMode": "walking" // optional, defaults to "walking"
}
```
Calculates ETA from a specific location to an event without storing it in the database.

### Refresh All User ETAs
```
POST /api/eta/refresh
```
Refreshes all ETAs for the authenticated user.

### Create/Update ETA
```
POST /api/eta
PUT /api/eta/event/:eventId
```
Manually create or update ETA records.

## Environment Configuration

Add the following environment variable to your `.env` file:

```env
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

## Google Maps API Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the "Directions API" for your project
4. Create an API key and restrict it to the Directions API
5. Add the API key to your environment variables

## Fallback Behavior

If the Google Maps API is unavailable or returns an error, the system will:

1. Calculate straight-line distance using the Haversine formula
2. Estimate travel time based on average speeds for each transport mode:
   - Walking: 5 km/h
   - Cycling: 15 km/h
   - Driving: 30 km/h (city traffic)
   - Public Transport: 20 km/h (including waiting time)

## Error Handling

The service handles various error scenarios:

- Missing user or event location coordinates
- Google Maps API failures
- Invalid transport modes
- Network timeouts

All errors are logged and appropriate HTTP status codes are returned.

## Database Schema

The ETA table includes:
- `estimatedMinutes`: Travel time in minutes
- `distanceKm`: Distance in kilometers
- `transportMode`: Method of transportation
- `lastUpdated`: Timestamp of last calculation
- `userId` and `eventId`: Foreign keys

## Usage Examples

### Frontend Integration

```typescript
// Get ETA for an event
const eta = await fetch('/api/eta/event/event123');

// Calculate ETA from current location
const eta = await fetch('/api/eta/calculate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    userLat: currentLocation.latitude,
    userLng: currentLocation.longitude,
    eventId: 'event123',
    transportMode: 'driving'
  })
});
```

### Backend Service Usage

```typescript
// Inject the service
constructor(private etaService: ETAService) {}

// Get or calculate ETA
const eta = await this.etaService.findByUserAndEvent(userId, eventId);

// Calculate from specific location
const routeData = await this.etaService.calculateETAFromLocation(
  userLat, userLng, eventId, 'walking'
);
```

## Performance Considerations

- ETAs are cached for 24 hours to minimize API calls
- Google Maps API has rate limits (check your quota)
- Consider implementing request queuing for high-traffic scenarios
- Monitor API usage and costs in Google Cloud Console

## Future Enhancements

- Real-time traffic updates
- Route optimization for multiple events
- Integration with public transport APIs
- Historical travel time analysis
- Push notifications for ETA updates
