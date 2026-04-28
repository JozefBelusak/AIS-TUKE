import { Controller, Get, Post, Query, Body, Req, ForbiddenException, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { AttendanceService } from './attendance.service';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller()
export class AttendanceController {
  constructor(private service: AttendanceService) {}

  private ensureTeacher(req: any) {
    const user = req.user;
    if (!user || user.role !== 'TEACHER') {
      throw new ForbiddenException('Only teachers');
    }
    return user.userId as string;
  }

  @Get('teacher/attendance/roster')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  async roster(
    @Req() req: any,
    @Query('offeringId') offeringId: string,
    @Query('slotId') slotId: string,
    @Query('date') date: string,
  ) {
    const teacherId = this.ensureTeacher(req);
    return this.service.roster(teacherId, { offeringId, slotId, date });
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @Post('teacher/attendance/mark')
  async mark(@Req() req: any, @Body() body: any) {
    const teacherId = this.ensureTeacher(req);
    await this.service.mark(teacherId, body);
    return { ok: true };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @Get('teacher/attendance/export')
  async exportCsv(
    @Req() req: any,
    @Res() res: Response,
    @Query('offeringId') offeringId: string,
    @Query('slotId') slotId: string,
    @Query('date') date: string,
  ) {
    const teacherId = this.ensureTeacher(req);
    const csv = await this.service.exportCsv(teacherId, { offeringId, slotId, date });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=\"attendance.csv\"');
    res.send(csv);
  }
}
