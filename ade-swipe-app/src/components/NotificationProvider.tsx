import { useEffect } from 'react';
import { registerForPushNotifications, setupNotificationListeners } from '@/services/pushNotifications';
import { useOnboardingStore } from '@/state/useOnboardingStore';

interface NotificationProviderProps {
  children: React.ReactNode;
}

export function NotificationProvider({ children }: NotificationProviderProps) {
  const { userId } = useOnboardingStore();

  useEffect(() => {
    let cleanup: (() => void) | undefined;

    const setupNotifications = async () => {
      if (userId) {
        // Register for push notifications
        const token = await registerForPushNotifications(userId);
        if (token) {
          console.log('Push notifications registered successfully');
        }
      }

      // Setup notification listeners
      cleanup = setupNotificationListeners();
    };

    setupNotifications();

    return () => {
      cleanup?.();
    };
  }, [userId]);

  return <>{children}</>;
}