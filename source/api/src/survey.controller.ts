import { Body, Controller, Get, Param, Post, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from './auth/jwt.guard';
import { SurveyService } from './survey.service';

@ApiTags('surveys')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('surveys')
export class SurveyController {
  constructor(private svc: SurveyService) {}

  private ensureStudent(req: any) {
    if (req.user?.role !== 'STUDENT') throw new ForbiddenException('Len pre študentov.');
  }

  private ensureDeptAdmin(req: any) {
    if (req.user?.role !== 'DEPT_ADMIN') throw new ForbiddenException('Len katedrový admin.');
  }

  @Get()
  @ApiOperation({ summary: 'Zoznam aktívnych anket pre študenta' })
  async list(@Req() req: any) {
    this.ensureStudent(req);
    return this.svc.listForStudent(req.user.userId);
  }

  @Post(':id/respond')
  @ApiOperation({ summary: 'Odoslať odpoveď na anketu (študent)' })
  async respond(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { answers: Array<{ questionId: string; value: any }>; comment?: string },
  ) {
    this.ensureStudent(req);
    return this.svc.respond(id, req.user.userId, body);
  }

  @Get('manage')
  @ApiOperation({ summary: 'Moje ankety (katedrový admin)' })
  async manage(@Req() req: any) {
    this.ensureDeptAdmin(req);
    return this.svc.listManaged(req.user.userId);
  }

  @Post()
  @ApiOperation({ summary: 'Vytvoriť novú anketu (katedrový admin)' })
  async create(
    @Req() req: any,
    @Body()
    body: {
      title: string;
      description?: string;
      closesAt?: string | null;
      questions: Array<{ prompt: string; type: string; required?: boolean; min?: number; max?: number; options?: string[] }>;
    },
  ) {
    this.ensureDeptAdmin(req);
    return this.svc.createForDeptAdmin(req.user.userId, body);
  }

  @Get(':id/responses')
  @ApiOperation({ summary: 'Export odpovedí na anketu (katedrový admin)' })
  async responses(@Req() req: any, @Param('id') id: string) {
    this.ensureDeptAdmin(req);
    return this.svc.responsesForAdmin(req.user.userId, id);
  }
}
