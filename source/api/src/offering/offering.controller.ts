// src/offering/offering.controller.ts
import { Controller, Get, Post, Body, Req, UseGuards, ForbiddenException, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { OfferingService } from './offering.service';
import { CreateOfferingDto } from './dto/create-offering.dto';

@ApiTags('offerings')
@Controller('offerings')
export class OfferingController {
  constructor(private readonly service: OfferingService) {}

  @Get()
  @ApiOperation({ summary: 'Ponuky predmetov v semestri (default aktívny)' })
  listActive(@Query('termId') termId?: string) {
    return this.service.listActive(termId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @Get('teacher/offerings')
  @ApiOperation({ summary: 'Moje offeringy v aktívnom semestri (TEACHER)' })
  async myOfferings(@Req() req: any) {
    const user = req.user as { userId: string; role: string };
    if (user.role !== 'TEACHER') throw new ForbiddenException('Only teachers');
    return this.service.findMyOfferingsForTeacher(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @Post('teacher/offerings')
  @ApiOperation({ summary: 'Vytvoriť offering + sloty (TEACHER)' })
  async createForTeacher(@Req() req: any, @Body() dto: CreateOfferingDto) {
    const user = req.user as { userId: string; role: string };
    if (user.role !== 'TEACHER') throw new ForbiddenException('Only teachers');
    return this.service.createForTeacher(user.userId, dto);
  }
}
