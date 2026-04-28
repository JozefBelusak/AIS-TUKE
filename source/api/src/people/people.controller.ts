import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { PeopleService } from './people.service';

@ApiTags('people')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('people')
export class PeopleController {
  constructor(private svc: PeopleService) {}

  @Get()
  @ApiOperation({ summary: 'Vyhľadávanie osôb (okrem ADMIN)' })
  async search(@Query('q') q?: string) {
    return this.svc.search(q);
  }
}

