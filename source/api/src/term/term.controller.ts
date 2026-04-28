import { Controller, Get } from '@nestjs/common';
import { TermService } from './term.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('terms')
@Controller('terms')
export class TermController {
  constructor(private service: TermService) {}
  @Get('active')
  @ApiOperation({ summary: 'Aktívny semester' })
  active() { return this.service.getActive(); }
  @Get()
  @ApiOperation({ summary: 'Zoznam semestrov' })
  list() { return this.service.listAll(); }
}
