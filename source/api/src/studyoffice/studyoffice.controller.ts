import { Body, Controller, Get, Post, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { StudyOfficeService, RegWindowType } from './studyoffice.service';

@ApiTags('studyoffice')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('studyoffice')
export class StudyOfficeController {
  constructor(private svc: StudyOfficeService) {}

  private ensureStudyOffice(req: any) {
    const role = req.user?.role;
    if (role !== 'STUDYOFFICE' && role !== 'ADMIN') throw new ForbiddenException('Only StudyOffice/Admin');
  }

  @Get('registration/windows')
  @ApiOperation({ summary: 'Zoznam registračných okien (zápis na predmety/štúdium)' })
  async list(@Req() req: any) {
    this.ensureStudyOffice(req);
    return this.svc.listWindows();
  }

  @Post('registration/window')
  @ApiOperation({ summary: 'Vytvoriť/upraviť registračné okno' })
  async upsert(@Req() req: any, @Body() body: { type: RegWindowType; termId?: string | null; startsAt?: string | null; endsAt?: string | null; isOpen?: boolean }) {
    this.ensureStudyOffice(req);
    return this.svc.upsertWindow({
      type: body.type,
      termId: body.termId ?? null,
      startsAt: body.startsAt ? new Date(body.startsAt) : null,
      endsAt: body.endsAt ? new Date(body.endsAt) : null,
      isOpen: body.isOpen,
    });
  }

  @Post('registration/open')
  @ApiOperation({ summary: 'Otvoriť/zatvoriť okno typom' })
  async setOpen(@Req() req: any, @Body() body: { type: RegWindowType; isOpen: boolean; termId?: string | null }) {
    this.ensureStudyOffice(req);
    return this.svc.setOpen(body.type, body.isOpen, body.termId ?? null);
  }
}

