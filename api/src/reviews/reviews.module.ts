import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { Company } from '../companies/entities/company.entity';
import { Job } from '../jobs/entities/job.entity';
import { ProfileReviewService } from './profile-review.service';

/** Revisión automática de perfiles con IA. Global: cualquier módulo puede encolar una revisión sin importar nada. */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([JuniorProfile, Company, Job])],
  providers: [ProfileReviewService],
  exports: [ProfileReviewService],
})
export class ReviewsModule {}
