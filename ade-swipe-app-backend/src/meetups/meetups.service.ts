import { Injectable } from '@nestjs/common';
import { PushService } from '../push/push.service';
import { PrismaService } from '../prisma/prisma.service';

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
  constructor(
    private readonly push: PushService,
    private readonly prisma: PrismaService,
  ) {}

  // Real database queries for meetup users
  async findAll(filterTaste?: boolean, currentUserId?: string): Promise<MeetupUser[]> {
    try {
      // Get users with their feedback data to understand their preferences
      const users = await this.prisma.user.findMany({
        where: currentUserId ? {
          id: { not: currentUserId } // Exclude current user from meetup suggestions
        } : undefined,
        include: {
          feedbacks: {
            include: {
              artist: {
                include: {
                  genre: true,
                  subgenres: {
                    include: {
                      subgenre: true,
                    },
                  },
                  facets: {
                    include: {
                      facet: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      const meetupUsers: MeetupUser[] = await Promise.all(
        users.map(async (user) => {
          // Extract genres from user's liked artists
          const likedGenres: string[] = Array.from(
            new Set(
              user.feedbacks
                .filter(f => f.action === 'LIKE')
                .map(f => f.artist.genre?.label || '')
            )
          );

          // Calculate distance from Amsterdam center (mock calculation)
          const distance = this.calculateDistance(
            52.3702, 4.8952, // Amsterdam center
            user.latitude || 52.3702,
            user.longitude || 4.8952
          );

          // Mock username based on email or use demo data
          const username = this.getUsernameFromEmail(user.email || 'unknown@example.com');
          const age = this.getUserAgeFromEmail(user.email || 'unknown@example.com');

          // Calculate match percentage (simplified algorithm)
          const match = Math.floor(Math.random() * 30) + 70; // 70-100% match

          return {
            id: user.id,
            username,
            age,
            image: '',
            genres: likedGenres.length > 0 ? likedGenres : ['Electronic'],
            distance: Math.round(distance),
            match,
            matchText: this.generateMatchText(likedGenres),
            eventHint: this.generateEventHint(),
          };
        })
      );

      // Filter by taste if requested
      if (filterTaste) {
        return meetupUsers.filter((u) => 
          u.genres.some(genre => 
            ['Techno', 'House', 'Trance'].includes(genre)
          )
        );
      }

      return meetupUsers;
    } catch (error) {
      console.error('Error fetching meetup users:', error);
      return [];
    }
  }

  async findOne(id: string): Promise<MeetupUser | undefined> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id },
        include: {
          feedbacks: {
            include: {
              artist: {
                include: {
                  genre: true,
                },
              },
            },
          },
        },
      });

      if (!user) return undefined;

      const likedGenres: string[] = Array.from(
        new Set(
          user.feedbacks
            .filter(f => f.action === 'LIKE')
            .map(f => f.artist.genre?.label || '')
        )
      );

      const distance = this.calculateDistance(
        52.3702, 4.8952,
        user.latitude || 52.3702,
        user.longitude || 4.8952
      );

      return {
        id: user.id,
        username: this.getUsernameFromEmail(user.email || 'unknown@example.com'),
        age: this.getUserAgeFromEmail(user.email || 'unknown@example.com'),
        image: '',
        genres: likedGenres.length > 0 ? likedGenres : ['Electronic'],
        distance: Math.round(distance),
        match: Math.floor(Math.random() * 30) + 70,
        matchText: this.generateMatchText(likedGenres),
        eventHint: this.generateEventHint(),
      };
    } catch (error) {
      console.error('Error fetching meetup user:', error);
      return undefined;
    }
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371000; // Earth's radius in meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private getUsernameFromEmail(email: string): string {
    const usernames: Record<string, string> = {
      'demo@example.com': 'Demo User',
      'techno.lover@example.com': 'Anna',
      'trance.fan@example.com': 'Ben', 
      'dnb.head@example.com': 'Charlie',
      'house.lover@example.com': 'Diana',
      'hard.dance@example.com': 'Erik',
      'progressive.fan@example.com': 'Fiona',
      'minimal.head@example.com': 'Gabriel',
    };
    return usernames[email] || email.split('@')[0];
  }

  private getUserAgeFromEmail(email: string): number {
    const ages: Record<string, number> = {
      'demo@example.com': 25,
      'techno.lover@example.com': 24,
      'trance.fan@example.com': 28,
      'dnb.head@example.com': 26,
      'house.lover@example.com': 23,
      'hard.dance@example.com': 30,
      'progressive.fan@example.com': 27,
      'minimal.head@example.com': 29,
    };
    return ages[email] || Math.floor(Math.random() * 15) + 20; // 20-35 years old
  }

  private generateMatchText(genres: string[]): string {
    if (genres.length === 0) return 'Ihr beide mögt elektronische Musik';
    if (genres.length === 1) return `Ihr beide mögt ${genres[0]}`;
    return `Ihr beide mögt ${genres.slice(0, 2).join(' + ')}`;
  }

  private generateEventHint(): string {
    const hints = [
      'Ihr geht beide zu Awakenings ADE – trefft euch dort',
      'Ihr besucht beide Liquid DnB Sessions – perfect match!',
      'Beide bei Progressive House Journey – see you there!',
      'Ihr seid beide bei Trance Classics – dance together!',
    ];
    return hints[Math.floor(Math.random() * hints.length)];
  }

  like(userId: string, fromUser?: string) {
    // TODO: persist like and calculate compatibility
    const sender = fromUser ?? 'Ein Nutzer';
    console.log(`${sender} liked ${userId}`);
    this.push.notifyLike(userId, sender);
    return { ok: true };
  }
}
