import { Module } from '@nestjs/common';
import { FeedbackService } from './feedback.service';
import { FeedbackController } from './feedback.controller';
import { ArtistsModule } from '../artists/artists.module';
import { UserModule } from '../user/user.module';

@Module({
  imports: [ArtistsModule, UserModule],
  controllers: [FeedbackController],
  providers: [FeedbackService],
  exports: [FeedbackService],
})
export class FeedbackModule {}
