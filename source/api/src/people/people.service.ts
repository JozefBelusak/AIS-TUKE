import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PeopleService {
  constructor(private prisma: PrismaService) {}

  async search(q?: string) {
    const where: any = {
      NOT: { role: 'ADMIN' },
    };
    if (q && q.trim()) {
      const s = q.trim();
      where.OR = [
        { email: { contains: s } },
        { firstName: { contains: s } },
        { lastName: { contains: s } },
      ];
    }
    const users = await this.prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        teacher: { select: { dept: true } },
        student: { select: { program: true, year: true } },
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      take: 200,
    });
    return users.map(u => ({
      id: u.id,
      email: u.email,
      firstName: u.firstName,
      lastName: u.lastName,
      role: u.role,
      dept: u.teacher?.dept ?? null,
      program: u.student?.program ?? null,
      year: u.student?.year ?? null,
    }));
  }
}
