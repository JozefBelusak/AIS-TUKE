import { Body, Controller, Get, Post, Query, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { GradeService } from './grade.service';
import { UpsertGradeDto } from './dto/upsert-grade.dto';

@ApiTags('grades')
@Controller()
export class GradeController {
  constructor(private readonly service: GradeService) {}

  // TEACHER: roster
  @UseGuards(JwtAuthGuard)
  @Get('teacher/grades/roster')
  @ApiOperation({ summary: 'Zoznam študentov + body/známka pre danú ponuku' })
  @ApiQuery({ name: 'offeringId', required: true })
  async roster(@Req() req: any, @Query('offeringId') offeringId: string) {
    if (req.user.role !== 'TEACHER') throw new ForbiddenException('Only teachers');
    return this.service.rosterForOffering(req.user.userId, offeringId);
  }

  // TEACHER: upsert
  @UseGuards(JwtAuthGuard)
  @Post('teacher/grades')
  @ApiOperation({ summary: 'Uložiť body/známku pre študenta (upsert)' })
  async upsert(@Req() req: any, @Body() dto: UpsertGradeDto) {
    if (req.user.role !== 'TEACHER') throw new ForbiddenException('Only teachers');
    return this.service.upsert(req.user.userId, dto);
  }

  // STUDENT: moje známky
  @UseGuards(JwtAuthGuard)
  @Get('my/grades')
  @ApiOperation({ summary: 'Moje známky (študent)' })
  my(@Req() req: any) {
    return this.service.myGrades(req.user.userId);
  }
}
