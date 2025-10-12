import { Module } from '@nestjs/common';
import { FeedbackService } from './feedback.service';
import { FeedbackController } from './feedback.controller';
import { ArtistsModule } from '../artists/artists.module';
import { UserModule } from '../user/user.module';
import { MlModule } from '../ml/ml.module';

@Module({
  imports: [ArtistsModule, UserModule, MlModule],
  controllers: [FeedbackController],
  providers: [FeedbackService],
  exports: [FeedbackService],
})
export class FeedbackModule {}
