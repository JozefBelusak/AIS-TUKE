import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { PrismaModule } from './prisma/prisma.module';
import { CourseModule } from './course/course.module';
import { OfferingModule } from './offering/offering.module';
import { EnrollmentModule } from './enrollment/enrollment.module';
import { AuthModule } from './auth/auth.module';
import { TermModule } from './term/term.module';
import { ExamModule } from './exam/exam.module';
import { AdminModule } from './admin/admin.module';
import { GradeModule } from './grade/grade.module';
import { ProfileModule } from './profile/profile.module';
import { RoomModule } from './room/room.module';
import { HousingOfficeModule } from './housingoffice/housingoffice.module';
import { StudyOfficeModule } from './studyoffice/studyoffice.module';
import { StudyModule } from './study/study.module';
import { PeopleModule } from './people/people.module';
import { HousingModule } from './housing/housing.module';
import { DepAdminModule } from './depadmin/depadmin.module';
import { SurveyModule } from './survey.module';
import { AnnouncementModule } from './announcement.module';
@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'),
      serveRoot: '/uploads',
    }),
    AdminModule,
    PrismaModule,
    CourseModule,
    OfferingModule,
    EnrollmentModule,
    AuthModule,
    TermModule,
    ExamModule,
    GradeModule,
    ProfileModule,
    RoomModule,
    HousingOfficeModule,
    StudyOfficeModule,
    HousingModule,
    StudyModule,
    PeopleModule,
    DepAdminModule,
    SurveyModule,
    AnnouncementModule,
  ],
})
export class AppModule {}
