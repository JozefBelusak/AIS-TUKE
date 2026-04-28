import { Controller, Get } from '@nestjs/common';
import { CourseService } from './course.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('courses')
@Controller('courses')
export class CourseController {
  constructor(private readonly service: CourseService) {}

  @Get()
  @ApiOperation({ summary: 'Zoznam predmetov (s ponukami v semestroch)' })
  list() {
    return this.service.list();
  }
}
