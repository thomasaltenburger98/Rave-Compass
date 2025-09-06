import * as Haptics from 'expo-haptics';
import { Event } from '@/utils/types';
import { useLikesStore } from '@/state/useLikesStore';
import { likeEvent } from '@/api/endpoints';

export class LikesService {
  /**
   * Toggle like status for an event
   * @param event - The event to like/unlike
   * @returns Promise<boolean> - New liked state (true if liked, false if unliked)
   */
  static async toggleEventLike(event: Event): Promise<boolean> {
    try {
      // Get the store instance
      const { toggleLike } = useLikesStore.getState();
      
      // Toggle the like state
      const isNowLiked = toggleLike(event);
      
      // Provide haptic feedback
      if (isNowLiked) {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        await likeEvent(event.id, true);
      } else {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        await likeEvent(event.id, false);
      }
      
      // In a real app, you would also sync with the backend here
      // await this.syncLikeWithBackend(event.id, isNowLiked);
      
      return isNowLiked;
    } catch (error) {
      console.error('Error toggling event like:', error);
      throw error;
    }
  }

  /**
   * Check if an event is liked
   * @param eventId - The event ID to check
   * @returns boolean - Whether the event is liked
   */
  static isEventLiked(eventId: string): boolean {
    const { isLiked } = useLikesStore.getState();
    return isLiked(eventId);
  }

  /**
   * Get all liked events
   * @returns Event[] - Array of liked events
   */
  static getLikedEvents(): Event[] {
    const { getLikedEvents } = useLikesStore.getState();
    return getLikedEvents();
  }

  /**
   * Get count of liked events
   * @returns number - Number of liked events
   */
  static getLikedEventsCount(): number {
    const { getLikedEventsCount } = useLikesStore.getState();
    return getLikedEventsCount();
  }

  /**
   * Like an event
   * @param event - The event to like
   */
  static async likeEvent(event: Event): Promise<void> {
    try {
      const { likeEvent } = useLikesStore.getState();
      likeEvent(event);
      
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      // In a real app, sync with backend
      // await this.syncLikeWithBackend(event.id, true);
    } catch (error) {
      console.error('Error liking event:', error);
      throw error;
    }
  }

  /**
   * Unlike an event
   * @param eventId - The event ID to unlike
   */
  static async unlikeEvent(eventId: string): Promise<void> {
    try {
      const { unlikeEvent } = useLikesStore.getState();
      unlikeEvent(eventId);
      
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      
      // In a real app, sync with backend
      // await this.syncLikeWithBackend(eventId, false);
    } catch (error) {
      console.error('Error unliking event:', error);
      throw error;
    }
  }

  // TODO: Implement when backend is ready
  // private static async syncLikeWithBackend(eventId: string, isLiked: boolean): Promise<void> {
  //   // This would make an API call to sync the like state with the backend
  //   // For now, we're using local storage only
  // }
}

