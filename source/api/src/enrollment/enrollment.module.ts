import { Module } from '@nestjs/common';
import { EnrollmentService } from './enrollment.service';
import { EnrollmentController } from './enrollment.controller';
import { StudyOfficeService } from '../studyoffice/studyoffice.service';

@Module({
  providers: [EnrollmentService, StudyOfficeService],
  controllers: [EnrollmentController]
})
export class EnrollmentModule {}
