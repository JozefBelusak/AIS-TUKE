import { Body, Controller, Delete, Get, Param, Post, Query, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { StudyService } from './study.service';

@ApiTags('study')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('study')
export class StudyController {
  constructor(private svc: StudyService) {}

  private ensureStudent(req: any) {
    if (req.user?.role !== 'STUDENT') throw new ForbiddenException('Only students');
  }

  @Get('enrollment/overview')
  @ApiOperation({ summary: 'Prehľad pre online zápis na štúdium (okná, kredity, rozhodnutia, zápisy)' })
  async overview(@Req() req: any, @Query('termId') termId?: string) {
    this.ensureStudent(req);
    return this.svc.overview(req.user.userId, termId ?? null);
  }

  @Post('enrollment/submit')
  @ApiOperation({ summary: 'Odoslať online zápis na štúdium' })
  async submit(@Req() req: any) {
    this.ensureStudent(req);
    return this.svc.submit(req.user.userId);
  }

  @Get('subjects')
  @ApiOperation({ summary: 'Zoznam predmetov z kurikula a stav výberu pre aktuálny semester' })
  async subjects(@Req() req: any, @Query('termId') termId?: string) {
    this.ensureStudent(req);
    return this.svc.subjects(req.user.userId, termId ?? null);
  }

  @Post('subjects/select')
  @ApiOperation({ summary: 'Pridať predmet do výberu pre zápis do rozvrhu' })
  async select(@Req() req: any, @Body() body: { courseId: string; termId?: string }) {
    this.ensureStudent(req);
    return this.svc.selectSubject(req.user.userId, body.courseId, body.termId ?? null);
  }

  @Delete('subjects/:courseId')
  @ApiOperation({ summary: 'Odstrániť predmet z výberu' })
  async unselect(@Req() req: any, @Param('courseId') courseId: string, @Query('termId') termId?: string) {
    this.ensureStudent(req);
    return this.svc.unselectSubject(req.user.userId, courseId, termId ?? null);
  }
}
