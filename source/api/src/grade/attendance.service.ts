import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type MarkInput = {
  offeringId: string;
  slotId: string;
  date: string; // YYYY-MM-DD
  records: { studentId: string; status: 'PRESENT' | 'ABSENT'; note?: string | null }[];
};

@Injectable()
export class AttendanceService {
  constructor(private prisma: PrismaService) {}

  private async ensureTeacherAccess(teacherUserId: string, offeringId: string) {
    const teaches = await this.prisma.offeringTeacher.findFirst({
      where: { offeringId, teacherId: teacherUserId },
    });
    if (!teaches) {
      throw new ForbiddenException('Nie si priradený k tejto ponuke.');
    }
  }

  private parseDate(date: string) {
    if (!date) throw new BadRequestException('Chýba dátum');
    const [y, m, d] = date.split('-').map(Number);
    if (!y || !m || !d) throw new BadRequestException('Neplatný dátum');
    const sessionDate = new Date(Date.UTC(y, m - 1, d));
    const next = new Date(sessionDate);
    next.setUTCDate(next.getUTCDate() + 1);
    return { sessionDate, next };
  }

  async roster(teacherId: string, params: { offeringId: string; slotId: string; date: string }) {
    const { offeringId, slotId, date } = params;
    if (!offeringId || !slotId) throw new BadRequestException('Vyber ponuku aj cvičenie');
    await this.ensureTeacherAccess(teacherId, offeringId);

    const slot = await this.prisma.timetableSlot.findFirst({
      where: { id: slotId, offeringId },
    });
    if (!slot) throw new BadRequestException('Slot nepatrí k ponuke');
    if (slot.slotType === 'LECTURE') {
      throw new BadRequestException('Dochádzka sa sleduje len na cvičeniach/seminároch');
    }

    const { sessionDate, next } = this.parseDate(date);

    const enrollments = await this.prisma.enrollment.findMany({
      where: { offeringId },
      include: { student: { include: { user: true } } },
    });
    enrollments.sort((a, b) => {
      const nameA = `${a.student.user.lastName} ${a.student.user.firstName}`.trim();
      const nameB = `${b.student.user.lastName} ${b.student.user.firstName}`.trim();
      return nameA.localeCompare(nameB, 'sk');
    });

    const records = await this.prisma.attendanceRecord.findMany({
      where: {
        slotId,
        sessionDate: { gte: sessionDate, lt: next },
      },
    });
    const recordMap = new Map(records.map((r) => [r.studentId, r]));

    const attendees = enrollments.map((enr) => {
      const rec = recordMap.get(enr.studentId);
      const student = enr.student.user;
      return {
        studentId: enr.studentId,
        fullName: `${student.lastName} ${student.firstName}`.trim(),
        email: student.email,
        status: (rec?.status as 'PRESENT' | 'ABSENT') || 'UNMARKED',
        note: rec?.note || '',
      };
    });

    const present = attendees.filter((a) => a.status === 'PRESENT').length;

    return {
      slot,
      date,
      attendees,
      totals: {
        present,
        total: attendees.length,
      },
    };
  }

  async mark(teacherId: string, payload: MarkInput) {
    if (!payload.records?.length) {
      throw new BadRequestException('Pridaj aspoň jeden záznam');
    }
    await this.ensureTeacherAccess(teacherId, payload.offeringId);

    const slot = await this.prisma.timetableSlot.findFirst({
      where: { id: payload.slotId, offeringId: payload.offeringId },
    });
    if (!slot) throw new BadRequestException('Slot nepatrí k ponuke');
    if (slot.slotType === 'LECTURE') {
      throw new BadRequestException('Dochádzka sa sleduje len na cvičeniach/seminároch');
    }

    const { sessionDate } = this.parseDate(payload.date);

    const validStudentIds = new Set(
      (
        await this.prisma.enrollment.findMany({
          where: { offeringId: payload.offeringId },
          select: { studentId: true },
        })
      ).map((e) => e.studentId),
    );

    const sanitized = payload.records
      .filter((r) => validStudentIds.has(r.studentId))
      .map((r) => ({
        studentId: r.studentId,
        status: r.status === 'ABSENT' ? 'ABSENT' : 'PRESENT',
        note: r.note?.trim() || null,
      }));

    if (!sanitized.length) {
      throw new BadRequestException('Žiadny zo študentov nie je zapísaný na toto cvičenie');
    }

    await this.prisma.$transaction(
      sanitized.map((rec) =>
        this.prisma.attendanceRecord.upsert({
          where: {
            studentId_slotId_sessionDate: {
              studentId: rec.studentId,
              slotId: payload.slotId,
              sessionDate,
            },
          },
          update: {
            status: rec.status,
            note: rec.note,
            recordedById: teacherId,
          },
          create: {
            offeringId: payload.offeringId,
            slotId: payload.slotId,
            studentId: rec.studentId,
            sessionDate,
            status: rec.status,
            note: rec.note,
            recordedById: teacherId,
          },
        }),
      ),
    );
  }

  async exportCsv(teacherId: string, params: { offeringId: string; slotId: string; date: string }) {
    const roster = await this.roster(teacherId, params);
    const header = ['Meno', 'Email', 'Status'];
    const rows = roster.attendees.map((a) => [
      `"${a.fullName.replace(/"/g, '""')}"`,
      a.email,
      a.status,
    ]);
    const lines = [header.join(','), ...rows.map((r) => r.join(','))];
    return lines.join('\n');
  }
}
