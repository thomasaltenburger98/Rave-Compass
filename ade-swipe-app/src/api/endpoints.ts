import { FeedItem, FeedbackAction, Event, Genre, EventFacet, UserGenreProfile, MusicFacet, MusicGenre } from '@/utils/types';
import { api, API_BASE_URL } from './client';

export async function getAuthMe(): Promise<{ id: string; email?: string; isGuest: boolean; createdAt: string }> {
  const response = await api.get('/auth/me');
  return response.data;
}

export interface HeatmapPoint {
  latitude: number;
  longitude: number;
  weight: number;
  radius?: number;
}


export async function getFeedNext(params?: { skip?: number; take?: number; limit?: number }): Promise<FeedItem[]> {
  try {
    const urlParams = new URLSearchParams();

    // Use provided parameters or defaults
    const rawSkip = params?.skip ?? 0;
    const take = params?.take ?? params?.limit ?? 10;
    // Always align skip to page boundary (multiples of take)
    const skip = Math.floor(rawSkip / take) * take;

    if (skip > 0) urlParams.append('skip', skip.toString());
    urlParams.append('take', take.toString());

    const response = await api.get(`/recommend/feed?${urlParams.toString()}`, { timeout: 15000 });
    return response.data;
  } catch (error) {
    console.error('Failed to fetch feed from backend:', error);
    // Fallback to empty feed on error
    return [];
  }
}

export async function postFeedback(payload: {
  action: FeedbackAction;
  artistId?: string;
}): Promise<{ ok: true }>
{
  try {
    await api.post('/feedback', payload);
    return { ok: true };
  } catch (error) {
    console.error('Failed to post feedback:', error);
    return { ok: true }; // Graceful fallback
  }
}

export async function postArtistFeedback(payload: {
  artistId: string;
  action: FeedbackAction;
  source?: string;
}): Promise<{ ok: true }>
{
  try {
    await api.post('/feedback/artist', payload);
    return { ok: true };
  } catch (error) {
    console.error('Failed to post artist feedback:', error);
    return { ok: true }; // Graceful fallback
  }
}

// Event API endpoints
export async function getGenres(): Promise<Genre[]> {
  try {
    const response = await api.get('/genres');
    return response.data;
  } catch (error) {
    console.error('Failed to fetch genres:', error);
    throw error;
  }
}

export async function getVibes(): Promise<EventFacet[]> {
  try {
    const response = await api.get('/vibes');
    return response.data;
  } catch (error) {
    console.error('Failed to fetch vibes:', error);
    throw error;
  }
}
export async function getAllEvents(skip?: number, take?: number): Promise<Event[]> {
  try {
    const params = new URLSearchParams();
    if (skip !== undefined) params.append('skip', skip.toString());
    if (take !== undefined) params.append('take', take.toString());
    
    const response = await api.get(`/events?${params.toString()}`);
    return response.data;
  } catch (error) {
    console.error('Failed to fetch events:', error);
    throw error;
  }
}

export async function searchEvents(params: {
  q?: string;
  city?: string;
  from?: string;
  to?: string;
  genres?: string[];
  vibes?: string[];
  skip?: number;
  take?: number;
  sortBy?: 'likes' | 'time' | 'distance';
  personalized?: boolean;
  eta?: string;
}): Promise<{ events: Event[]; availableGenres: string[]; availableVibes: string[]; hasMore: boolean }> {
  try {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        if (Array.isArray(value)) {
          if (value.length > 0) searchParams.append(key, value.join(','));
        } else {
          searchParams.append(key, value.toString());
        }
      }
    });

    const response = await api.get(`/events/search?${searchParams.toString()}`);
    return response.data;
  } catch (error) {
    console.error('Failed to search events:', error);
    throw error;
  }
}

export async function getUpcomingEvents(city?: string, limit?: number, skip?: number): Promise<Event[]> {
  try {
    const params = new URLSearchParams();
    if (city) params.append('city', city);
    if (limit !== undefined) params.append('limit', limit.toString());
    if (skip !== undefined) params.append('skip', skip.toString());
    
    const response = await api.get(`/events/upcoming?${params.toString()}`);
    return response.data;
  } catch (error) {
    console.error('Failed to fetch upcoming events:', error);
    throw error;
  }
}

export async function getEventById(id: string): Promise<Event> {
  try {
    const response = await api.get(`/events/${id}`);
    return response.data;
  } catch (error) {
    console.error(`Failed to fetch event ${id}:`, error);
    throw error;
  }
}

export async function likeEvent(id: string, like: boolean): Promise<Event> {
  try {
    const response = await api.post<Event>(`/events/${id}/like`, { like: like });
    return response.data;
  } catch (error) {
    console.error(`Failed to like event ${id}:`, error);
    throw error;
  }
}

// Location API endpoints
export async function updateUserLocation(location: { latitude: number; longitude: number }): Promise<void> {
  try {
    await api.post('/user/location', location);
  } catch (error) {
    console.error('Failed to update user location:', error);
    throw error;
  }
}

// Heatmap API endpoint
export async function getHeatmapPoints(): Promise<HeatmapPoint[]> {
  try {
    const response = await api.get('/heatmap');
    return response.data;
  } catch (error) {
    console.error('Failed to fetch heatmap data:', error);
    return [];
  }
}

// User Genre Profile API endpoint
export async function getUserGenreProfile(): Promise<UserGenreProfile> {
  try {
    const response = await api.get('/user/genre-profile');
    return {
      ...response.data,
      updatedAt: new Date(response.data.updatedAt),
    };
  } catch (error) {
    console.error('Failed to fetch genre profile:', error);
    throw error;
  }
}
export async function getNewUserGenreProfile(): Promise<UserGenreProfile> {
  try {
    const response = await api.get('/user/genre-profile/new');
    return {
      ...response.data,
      updatedAt: new Date(response.data.updatedAt),
    };
  } catch (error) {
    console.error('Failed to fetch genre profile:', error);
    throw error;
  }
}
export async function getUpdateUserGenreProfile(newMusicProfile: {
  genreScores?: Record<string, number>;
  subgenreScores?: Record<string, number>;
  facetScores?: Record<string, number>;
}): Promise<UserGenreProfile> {
  try {
    const response = await api.put('/user/genre-profile', newMusicProfile);
    return {
      ...response.data,
      updatedAt: new Date(response.data.updatedAt),
    };
  } catch (error) {
    console.error('Failed to fetch genre profile:', error);
    throw error;
  }
}

// Music Profile API endpoints
export async function getMusicFacets(): Promise<MusicFacet[]> {
  try {
    const response = await api.get('/facets');
    return response.data;
  } catch (error) {
    console.error('Failed to fetch music facets:', error);
    throw error;
  }
}

export async function getMusicGenres(): Promise<MusicGenre[]> {
  try {
    const response = await api.get('/genres');
    return response.data.map((genre: any) => ({
      id: genre.id,
      label: genre.label
    }));
  } catch (error) {
    console.error('Failed to fetch music genres:', error);
    throw error;
  }
}

// User onboarding API endpoint
export async function submitOnboardingData(onboardingData: {
  spotifyConnected: boolean;
  selectedFestivalId: string | null;
  selectedGenres: string[];
  selectedVibes: string[];
  selectedDays: string[];
  locationPermissionGranted: boolean;
}): Promise<{ success: boolean; message?: string }> {
  try {
    const response = await api.post('/users/onboarding', onboardingData);
    return {
      success: true,
      message: response.data?.message || 'Onboarding data submitted successfully'
    };
  } catch (error) {
    console.error('Failed to submit onboarding data:', error);
    throw error;
  }
}

// Debug API endpoint
export async function testPushNotification(): Promise<{ success: boolean; message?: string; event?: { id: string; name: string; time: string } }> {
  try {
    const response = await api.post('/devices/test-notification');
    return response.data;
  } catch (error) {
    console.error('Failed to send test notification:', error);
    throw error;
  }
}
