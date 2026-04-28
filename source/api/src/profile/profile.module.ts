import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { StudentProfileController } from './student.controller';
import { TeacherProfileController } from './teacher.controller';

@Module({
  imports: [PrismaModule],
  controllers: [StudentProfileController, TeacherProfileController],
})
export class ProfileModule {}

