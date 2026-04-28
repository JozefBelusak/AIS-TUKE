import { Body, Controller, Get, Post, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { HousingService, HousingInput } from './housing.service';

@ApiTags('housing')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('housing')
export class HousingController {
  constructor(private svc: HousingService) {}

  private ensureStudent(req: any) {
    if (req.user?.role !== 'STUDENT') throw new ForbiddenException('Only students');
  }

  @Get('my-applications')
  @ApiOperation({ summary: 'Moje žiadosti o ubytovanie' })
  async mine(@Req() req: any) {
    this.ensureStudent(req);
    return this.svc.listMine(req.user.userId);
  }

  @Post('applications')
  @ApiOperation({ summary: 'Podanie žiadosti o ubytovanie' })
  async create(@Req() req: any, @Body() body: HousingInput) {
    this.ensureStudent(req);
    return this.svc.submit(req.user.userId, body);
  }

  @Get('dorms')
  @ApiOperation({ summary: 'Číselník internátov (dorms)' })
  async dorms() {
    // public list
    return this.svc.listDorms();
  }
}
