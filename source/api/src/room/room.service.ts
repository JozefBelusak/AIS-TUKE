import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RoomService {
  constructor(private prisma: PrismaService) {}

  list(dept?: string) {
    return this.prisma.room.findMany({ where: dept ? { dept } : undefined, orderBy: [{ dept: 'asc' }, { code: 'asc' }] });
  }
}

