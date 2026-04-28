import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { EnrollmentService } from './enrollment.service';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('enrollments')
@Controller('enrollments')
export class EnrollmentController {
  constructor(private readonly service: EnrollmentService) {}

  @Post()
  @ApiOperation({ summary: 'Zapísať študenta do ponuky (MVP)' })
  create(@Body() dto: { offeringId: string; studentId: string }) {
    return this.service.create(dto.offeringId, dto.studentId);
  }

  @Get()
  @ApiOperation({ summary: 'Moje zápisy podľa studentId (dev-only bez auth)' })
  listMine(@Query('studentId') studentId: string, @Query('termId') termId?: string) {
    return this.service.listMine(studentId, termId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Odhlásiť zápis (MVP, bez deadline checku)' })
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
