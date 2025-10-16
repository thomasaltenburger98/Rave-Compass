import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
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
//import { HeatmapModule } from './heatmap/heatmap.module';
import { VibesModule } from './vibes/vibes.module';
import { FestivalsModule } from './festivals/festivals.module';
import { FacetsModule } from './facets/facets.module';
import { DevicesModule } from './devices/devices.module';
import { ReminderModule } from './reminder/reminder.module';
import { FirebaseModule } from './firebase/firebase.module';
import { ApiAccessLogModule } from './api-access-log/api-access-log.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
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
    //HeatmapModule,
    VibesModule,
    FestivalsModule,
    FacetsModule,
    DevicesModule,
    ReminderModule,
    FirebaseModule,
    ApiAccessLogModule,
  ],
})
export class AppModule {}
