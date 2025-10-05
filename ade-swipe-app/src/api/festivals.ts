import { Festival, UserFestivalSelection, FestivalSelectionPayload } from '@/utils/types';
import { api } from './client';

// Festival API endpoints
export async function getFestivals(params?: {
  city?: string;
  country?: string;
  year?: number;
  skip?: number;
  take?: number;
}): Promise<{ festivals: Festival[]; totalCount: number; hasMore: boolean }> {
  try {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString());
        }
      });
    }

    const response = await api.get(`/festivals?${searchParams.toString()}`);
    return response.data;
  } catch (error) {
    console.error('Failed to fetch festivals:', error);
    throw error;
  }
}

export async function getFestival(id: string): Promise<Festival> {
  try {
    const response = await api.get(`/festivals/${id}`);
    return response.data;
  } catch (error) {
    console.error(`Failed to fetch festival ${id}:`, error);
    throw error;
  }
}
/* 
export async function selectFestival(payload: FestivalSelectionPayload): Promise<UserFestivalSelection> {
  try {
    const response = await api.post('/festivals/select', payload);
    return response.data;
  } catch (error) {
    console.error('Failed to select festival:', error);
    throw error;
  }
} */

export async function getUserFestivalSelection(): Promise<UserFestivalSelection | null> {
  try {
    const response = await api.get('/festivals/user/selection');
    return response.data;
  } catch (error) {
    console.error('Failed to get user festival selection:', error);
    // Return null if no selection found
    if ((error as any)?.response?.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function updateUserFestivalSelection(festivalId: string): Promise<UserFestivalSelection> {
  try {
    const response = await api.put('/festivals/user/selection', { festivalId });
    return response.data;
  } catch (error) {
    console.error('Failed to update user festival selection:', error);
    throw error;
  }
}