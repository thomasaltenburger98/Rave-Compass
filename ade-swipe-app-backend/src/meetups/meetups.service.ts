import { Injectable } from '@nestjs/common';
import { PushService } from '../push/push.service';

export interface MeetupUser {
  id: string;
  username: string;
  age: number;
  image?: string;
  genres: string[];
  distance: number; // in meters
  match?: number;
  matchText?: string;
  eventHint?: string;
}

@Injectable()
export class MeetupsService {
  constructor(private readonly push: PushService) {}

  // TODO: Replace with database queries and real matching
  private users: MeetupUser[] = [
    {
      id: '1',
      username: 'Anna',
      age: 24,
      image: 'https://placekitten.com/200/200',
      genres: ['Techno', 'Melodic House'],
      distance: 500,
      match: 82,
      eventHint: 'Ihr geht beide zu Event X – trefft euch dort',
    },
    {
      id: '2',
      username: 'Ben',
      age: 28,
      image: 'https://placekitten.com/210/210',
      genres: ['Hardstyle', 'Techno'],
      distance: 1200,
      matchText: 'Ihr beide mögt Techno + Melodic House',
    },
  ];

  findAll(filterTaste?: boolean): MeetupUser[] {
    if (filterTaste) {
      return this.users.filter((u) => u.genres.includes('Techno'));
    }
    return this.users;
  }

  findOne(id: string): MeetupUser | undefined {
    return this.users.find((u) => u.id === id);
  }

  like(userId: string, fromUser?: string) {
    // TODO: persist like and calculate compatibility
    const sender = fromUser ?? 'Ein Nutzer';
    console.log(`${sender} liked ${userId}`);
    this.push.notifyLike(userId, sender);
    return { ok: true };
  }
}
