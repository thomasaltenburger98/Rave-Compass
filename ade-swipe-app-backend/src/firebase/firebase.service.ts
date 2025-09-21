import { Injectable, Logger } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { ConfigService } from '@nestjs/config';

export interface PushNotificationPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
  imageUrl?: string;
}

@Injectable()
export class FirebaseService {
  private readonly logger = new Logger(FirebaseService.name);
  private app: admin.app.App | null = null;

  constructor(private configService: ConfigService) {
    this.initializeFirebase();
  }

  private initializeFirebase() {
    try {
      const serviceAccountKey = this.configService.get(
        'FIREBASE_SERVICE_ACCOUNT_KEY',
      );

      if (!serviceAccountKey) {
        this.logger.warn('Firebase service account key not configured');
        return;
      }

      const serviceAccount = JSON.parse(
        serviceAccountKey,
      ) as admin.ServiceAccount;

      this.app = admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });

      this.logger.log('Firebase Admin SDK initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize Firebase Admin SDK:', error);
    }
  }

  async sendPushNotification(
    tokens: string[],
    payload: PushNotificationPayload,
  ): Promise<admin.messaging.BatchResponse | null> {
    if (!this.app) {
      this.logger.warn('Firebase not initialized, cannot send notification');
      return null;
    }

    try {
      const message: admin.messaging.MulticastMessage = {
        tokens,
        notification: {
          title: payload.title,
          body: payload.body,
          imageUrl: payload.imageUrl,
        },
        data: payload.data || {},
        android: {
          notification: {
            icon: 'notification_icon',
            color: '#ffffff',
            sound: 'notification_sound',
          },
        },
        apns: {
          payload: {
            aps: {
              badge: 1,
              sound: 'notification_sound.wav',
            },
          },
        },
      };

      const response = await admin.messaging().sendEachForMulticast(message);

      this.logger.log(
        `Sent ${response.successCount}/${tokens.length} notifications successfully`,
      );

      if (response.failureCount > 0) {
        response.responses.forEach((resp, idx) => {
          if (!resp.success) {
            this.logger.warn(
              `Failed to send to token ${tokens[idx]}:`,
              resp.error,
            );
          }
        });
      }

      return response;
    } catch (error) {
      this.logger.error('Error sending push notification:', error);
      return null;
    }
  }

  async sendToSingleDevice(
    token: string,
    payload: PushNotificationPayload,
  ): Promise<string | null> {
    const response = await this.sendPushNotification([token], payload);

    if (response && response.successCount > 0) {
      return response.responses[0].messageId || null;
    }

    return null;
  }
}
