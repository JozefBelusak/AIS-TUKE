import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { StudyService } from './study.service';
import { StudyController } from './study.controller';
import { ThesisService } from './thesis.service';
import { ThesisController } from './thesis.controller';
import { StudyOfficeService } from '../studyoffice/studyoffice.service';

@Module({
  imports: [PrismaModule],
  providers: [StudyService, StudyOfficeService, ThesisService],
  controllers: [StudyController, ThesisController],
})
export class StudyModule {}
