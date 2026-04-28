import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { SurveyService } from './survey.service';
import { SurveyController } from './survey.controller';

@Module({
  imports: [PrismaModule],
  providers: [SurveyService],
  controllers: [SurveyController],
})
export class SurveyModule {}
