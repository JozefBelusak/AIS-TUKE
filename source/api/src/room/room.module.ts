import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { RoomService } from './room.service';
import { RoomController } from './room.controller';

@Module({
  imports: [PrismaModule],
  providers: [RoomService],
  controllers: [RoomController],
})
export class RoomModule {}

