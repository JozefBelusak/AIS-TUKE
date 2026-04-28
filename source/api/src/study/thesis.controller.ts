import { Body, Controller, Get, Param, Post, Query, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { ThesisService } from './thesis.service';

@Controller()
export class ThesisController {
  constructor(private service: ThesisService) {}

  @UseGuards(JwtAuthGuard)
  @Post('teacher/thesis/topics')
  async createTopic(@Req() req: any, @Body() body: any) {
    if (req.user.role !== 'TEACHER') throw new ForbiddenException('Len učiteľ');
    return this.service.createTopic(req.user.userId, body);
  }

  @UseGuards(JwtAuthGuard)
  @Get('teacher/thesis/topics')
  async myTopics(@Req() req: any) {
    if (req.user.role !== 'TEACHER') throw new ForbiddenException('Len učiteľ');
    return this.service.listTeacherTopics(req.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('teacher/thesis/applications/:id/decision')
  async decideApplication(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    if (req.user.role !== 'TEACHER') throw new ForbiddenException('Len učiteľ');
    return this.service.teacherUpdateApplication(req.user.userId, id, body?.status);
  }

  @UseGuards(JwtAuthGuard)
  @Get('admin/thesis/topics')
  async adminTopics(@Req() req: any, @Query('status') status?: string) {
    if (req.user.role !== 'ADMIN') throw new ForbiddenException('Len admin');
    return this.service.listAdminTopics(status);
  }

  @UseGuards(JwtAuthGuard)
  @Post('admin/thesis/topics/:id/decision')
  async adminDecision(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    if (req.user.role !== 'ADMIN') throw new ForbiddenException('Len admin');
    return this.service.adminDecision(id, body?.status, body?.note);
  }

  @UseGuards(JwtAuthGuard)
  @Get('thesis/topics')
  async publicTopics(@Req() req: any) {
    if (req.user.role !== 'STUDENT') throw new ForbiddenException('Len študent');
    return this.service.listApprovedTopics();
  }

  @UseGuards(JwtAuthGuard)
  @Get('thesis/applications')
  async myApplications(@Req() req: any) {
    if (req.user.role !== 'STUDENT') throw new ForbiddenException('Len študent');
    return this.service.listStudentApplications(req.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('thesis/applications')
  async apply(@Req() req: any, @Body() body: any) {
    if (req.user.role !== 'STUDENT') throw new ForbiddenException('Len študent');
    return this.service.apply(req.user.userId, body?.topicId);
  }
}
