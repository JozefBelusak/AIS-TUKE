import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RoomService } from './room.service';

@ApiTags('rooms')
@Controller('rooms')
export class RoomController {
  constructor(private service: RoomService) {}

  @Get()
  @ApiOperation({ summary: 'Zoznam miestností (voliteľne filter podľa katedry)'} )
  @ApiQuery({ name: 'dept', required: false })
  list(@Query('dept') dept?: string) {
    return this.service.list(dept);
  }
}

