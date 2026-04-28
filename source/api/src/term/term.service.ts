import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TermService {
  constructor(private prisma: PrismaService) {}
  getActive() {
    return this.prisma.term.findFirst({ where: { isActive: true } });
  }
  listAll() {
    return this.prisma.term.findMany({ orderBy: [{ year: 'asc' }, { season: 'asc' }] });
  }
}
