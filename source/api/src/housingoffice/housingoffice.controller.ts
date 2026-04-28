import { Body, Controller, Get, Param, Post, Query, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { HousingOfficeService } from './housingoffice.service';

@ApiTags('housingoffice')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('housingoffice')
export class HousingOfficeController {
  constructor(private svc: HousingOfficeService) {}

  private ensureHousingOffice(req: any) {
    const role = req.user?.role;
    if (role !== 'HOUSINGOFFICE' && role !== 'ADMIN') throw new ForbiddenException('Only HousingOffice/Admin');
  }

  @Get('housing/applications')
  @ApiOperation({ summary: 'Zoznam žiadostí o ubytovanie podľa statusu' })
  @ApiQuery({ name: 'status', required: false })
  async list(@Req() req: any, @Query('status') status?: string) {
    this.ensureHousingOffice(req);
    return this.svc.listApplications(status || 'PENDING');
  }

  @Post('housing/applications/:id/decision')
  @ApiOperation({ summary: 'Schváliť/Zamietnuť žiadosť o ubytovanie' })
  async decide(@Req() req: any, @Param('id') id: string, @Body() body: { decision: 'APPROVE'|'REJECT'; reason?: string }) {
    this.ensureHousingOffice(req);
    const res = await this.svc.decide(id, body.decision, body.reason);
    await this.svc.audit({
      byUserId: req.user.userId,
      byRole: req.user.role,
      action: 'HOUSING_DECISION',
      entity: 'HousingApplication',
      entityId: id,
      diff: JSON.stringify({ decision: body.decision, reason: body.reason||null }),
    });
    return res;
  }
}

