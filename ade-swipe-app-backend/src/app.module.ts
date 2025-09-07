import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { GenresModule } from './genres/genres.module';
import { ArtistsModule } from './artists/artists.module';
import { EventsModule } from './events/events.module';
import { FeedbackModule } from './feedback/feedback.module';
import { RecommendModule } from './recommend/recommend.module';
import { IngestionModule } from './ingestion/ingestion.module';
import { HealthModule } from './health/health.module';
import { ETAModule } from './eta/eta.module';
import { UserModule } from './user/user.module';
import { HeatmapModule } from './heatmap/heatmap.module';
import { MeetupsModule } from './meetups/meetups.module';
import { ChatModule } from './chat/chat.module';

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    AuthModule,
    GenresModule,
    ArtistsModule,
    EventsModule,
    FeedbackModule,
    RecommendModule,
    IngestionModule,
    HealthModule,
    ETAModule,
    UserModule,
    HeatmapModule,
    MeetupsModule,
    ChatModule,
  ],
})
export class AppModule {}

