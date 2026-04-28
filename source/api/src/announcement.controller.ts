import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from './auth/jwt.guard';
import { AnnouncementService } from './announcement.service';

@ApiTags('announcements')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('announcements')
export class AnnouncementController {
  constructor(private svc: AnnouncementService) {}

  private ensureStudy(req: any) {
    const role = req.user?.role;
    if (role !== 'STUDYOFFICE' && role !== 'ADMIN') throw new ForbiddenException('Len študijné oddelenie alebo admin.');
  }

  @Get('active')
  @ApiOperation({ summary: 'Aktívne oznámenia pre dashboard' })
  async active() {
    return this.svc.listActive();
  }

  @Get('manage')
  @ApiOperation({ summary: 'Správa oznámení (študijné oddelenie)' })
  async manage(@Req() req: any) {
    this.ensureStudy(req);
    return this.svc.listManage();
  }

  @Post()
  @ApiOperation({ summary: 'Vytvoriť oznámenie (študijné oddelenie)' })
  async create(@Req() req: any, @Body() body: { title: string; message: string; severity?: string }) {
    this.ensureStudy(req);
    return this.svc.create(req.user.userId, body);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Aktualizovať stav oznámenia' })
  async update(@Req() req: any, @Param('id') id: string, @Body() body: { active?: boolean }) {
    this.ensureStudy(req);
    return this.svc.updateStatus(id, body);
  }
}
