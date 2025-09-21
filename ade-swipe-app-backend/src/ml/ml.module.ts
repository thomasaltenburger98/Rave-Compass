import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { MlService } from './ml.service';
import { GenresModule } from 'src/genres/genres.module';
import { FacetsModule } from 'src/facets/facets.module';

@Module({
  imports: [HttpModule, ConfigModule, GenresModule, FacetsModule],
  providers: [MlService],
  exports: [MlService],
})
export class MlModule {}
