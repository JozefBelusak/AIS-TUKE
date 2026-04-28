import { Body, Controller, Delete, Get, Param, Post, Query, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { ExamService } from './exam.service';
import { CreateExamTermDto } from './dto/create-exam-term.dto';

@ApiTags('exams')
@Controller()
export class ExamController {
  constructor(private readonly service: ExamService) {}

  // -------- PUBLIC / STUDENT: dostupné termíny pre offering --------
  @Get('exam-terms')
  @ApiOperation({ summary: 'Skúškové termíny pre daný offering' })
  @ApiQuery({ name: 'offeringId', required: true })
  listByOffering(@Query('offeringId') offeringId: string) {
    return this.service.listByOffering(offeringId);
  }

  // -------- STUDENT: moje registrácie --------
  @UseGuards(JwtAuthGuard)
  @Get('my/exam-registrations')
  @ApiOperation({ summary: 'Moje prihlášky na skúšky' })
  myRegs(@Req() req: any) {
    return this.service.myRegistrations(req.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('my/exam-registrations')
  @ApiOperation({ summary: 'Prihlásiť sa na skúškový termín' })
  register(@Req() req: any, @Body() body: { examTermId: string }) {
    return this.service.register(req.user.userId, body.examTermId);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('my/exam-registrations/:id')
  @ApiOperation({ summary: 'Odhlásiť sa zo skúšky' })
  unregister(@Req() req: any, @Param('id') id: string) {
    return this.service.unregister(req.user.userId, id);
  }

  // -------- TEACHER: termíny a prihlásení študenti --------
  @UseGuards(JwtAuthGuard)
  @Get('teacher/exam-terms')
  @ApiOperation({ summary: 'Moje skúškové termíny v aktívnom semestri (učiteľ)' })
  myExamTerms(@Req() req: any) {
    if (req.user.role !== 'TEACHER') throw new ForbiddenException('Only teachers');
    return this.service.myExamTerms(req.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('teacher/exam-terms')
  @ApiOperation({ summary: 'Vytvoriť skúškový termín (učiteľ)' })
  create(@Req() req: any, @Body() dto: CreateExamTermDto) {
    if (req.user.role !== 'TEACHER') throw new ForbiddenException('Only teachers');
    return this.service.createForTeacher(req.user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('teacher/exam-terms/:id/registrations')
  @ApiOperation({ summary: 'Zoznam prihlásených na termín (učiteľ)' })
  regsForTerm(@Req() req: any, @Param('id') id: string) {
    if (req.user.role !== 'TEACHER') throw new ForbiddenException('Only teachers');
    return this.service.registrationsForTerm(req.user.userId, id);
  }
}
