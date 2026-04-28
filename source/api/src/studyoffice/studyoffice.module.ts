import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { StudyOfficeService } from './studyoffice.service';
import { StudyOfficeController } from './studyoffice.controller';

@Module({
  imports: [PrismaModule],
  providers: [StudyOfficeService],
  controllers: [StudyOfficeController],
})
export class StudyOfficeModule {}

