import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OfferingService {
  constructor(private prisma: PrismaService) {}

  listActive(termId?: string) {
    return this.prisma.courseOffering.findMany({
      where: termId ? { termId } : { term: { isActive: true } },
      include: {
        course: true,
        term: true,
        slots: true,
        teachers: { include: { teacher: { include: { user: true } } } },
        _count: { select: { enrollments: true } }, // 👈 toto pridaj
      },
      orderBy: [{ course: { code: 'asc' } }, { groupLabel: 'asc' }],
    });
  }

    async createForTeacher(userId: string, dto: {
    courseId: string;
    capacity: number;
    groupLabel?: string;
    slots?: { weekday: string; startsAt: string; endsAt: string; room?: string; slotType: string }[];
  }) {
    // aktívny term
    const term = await this.prisma.term.findFirst({ where: { isActive: true } });
    if (!term) throw new Error('No active term');

    // vytvor offering
    const offering = await this.prisma.courseOffering.create({
      data: {
        courseId: dto.courseId,
        termId: term.id,
        capacity: dto.capacity,
        groupLabel: dto.groupLabel ?? '',
      },
    });

    // priraď učiteľa
    await this.prisma.offeringTeacher.create({
      data: { offeringId: offering.id, teacherId: userId },
    });

    // prípadné sloty
    if (dto.slots?.length) {
      await this.prisma.timetableSlot.createMany({
        data: dto.slots.map(s => ({
          offeringId: offering.id,
          weekday: s.weekday,
          startsAt: s.startsAt,
          endsAt: s.endsAt,
          room: s.room ?? '',
          slotType: s.slotType,
        })),
      });
    }

    // vráť s include
    return this.prisma.courseOffering.findUnique({
      where: { id: offering.id },
      include: {
        course: true,
        term: true,
        slots: true,
        _count: { select: { enrollments: true } },
      },
    });
  }

  async findMyOfferingsForTeacher(userId: string) {
    const term = await this.prisma.term.findFirst({ where: { isActive: true } });
    if (!term) return [];
    return this.prisma.courseOffering.findMany({
      where: {
        termId: term.id,
        teachers: { some: { teacherId: userId } },
      },
      include: {
        course: true,
        term: true,
        slots: true,
        _count: { select: { enrollments: true } },
      },
      orderBy: [{ course: { code: 'asc' } }, { groupLabel: 'asc' }],
    });
  }

}
