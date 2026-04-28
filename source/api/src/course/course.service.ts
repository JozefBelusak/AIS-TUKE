import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CourseService {
  constructor(private prisma: PrismaService) {}

  list() {
    return this.prisma.course.findMany({
      orderBy: { code: 'asc' },
      include: { offerings: { include: { term: true, slots: true } } },
    });
  }
}
