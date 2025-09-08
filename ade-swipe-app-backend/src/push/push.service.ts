import { Injectable } from '@nestjs/common';

@Injectable()
export class PushService {
  notifyLike(toUserId: string, fromUser?: string) {
    const sender = fromUser ?? 'Ein Nutzer';
    console.log(`Push: ${sender} hat Interesse an ${toUserId}`);
  }
}
