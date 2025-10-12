import { Module } from '@nestjs/common';
import { RecommendService } from './recommend.service';
import { RecommendController } from './recommend.controller';
import { FeedbackModule } from '../feedback/feedback.module';
import { MlModule } from '../ml/ml.module';

@Module({
  imports: [FeedbackModule, MlModule],
  controllers: [RecommendController],
  providers: [RecommendService],
  exports: [RecommendService],
})
export class RecommendModule {}
