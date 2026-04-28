import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { GradeController } from './grade.controller';
import { GradeService } from './grade.service';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';

@Module({
  imports: [PrismaModule],
  controllers: [GradeController, AttendanceController],
  providers: [GradeService, AttendanceService],
})
export class GradeModule {}
