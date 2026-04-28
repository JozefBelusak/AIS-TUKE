// src/grade/grade.service.ts
import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

function toLetter(total: number): string {
  if (total >= 90) return 'A';
  if (total >= 80) return 'B';
  if (total >= 70) return 'C';
  if (total >= 60) return 'D';
  if (total >= 50) return 'E';
  return 'Fx';
}

// 👇 lokálne typy – aby TS neplakal, kým sa nenačíta @prisma/client d.ts
type GradeRow = {
  id: string;
  offeringId: string;
  studentId: string;
  ph: number;
  zh: number;
  total: number;
  grade: string;
};
type EnrollWithUser = {
  studentId: string;
  createdAt: Date;
  // ...ostatné polia Enrollment nás teraz nezaujímajú
  student: {
    user: { id: string; email: string; firstName: string; lastName: string };
  };
};

@Injectable()
export class GradeService {
  constructor(private prisma: PrismaService) {}

  async rosterForOffering(teacherUserId: string, offeringId: string) {
    const teaches = await this.prisma.offeringTeacher.findFirst({
      where: { offeringId, teacherId: teacherUserId },
      select: { id: true },
    });
    if (!teaches) {
      const assignedCount = await this.prisma.offeringTeacher.count({ where: { offeringId } });
      if (assignedCount > 0) {
        throw new ForbiddenException('Nie si priradený k tejto ponuke');
      }
    }

    const enrolls = await this.prisma.enrollment.findMany({
      where: { offeringId },
      include: {
        student: {
          include: {
            user: { select: { id: true, email: true, firstName: true, lastName: true } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    }) as EnrollWithUser[];

    const grades = await this.prisma.grade.findMany({
      where: { offeringId, studentId: { in: enrolls.map(e => e.studentId) } },
    }) as GradeRow[];

    const byStudent = new Map<string, GradeRow>(grades.map(g => [g.studentId, g]));

    return enrolls.map(e => {
      const u = e.student.user;
      const g = byStudent.get(e.studentId);
      return {
        student: { id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName },
        grade: g ? { ph: g.ph, zh: g.zh, total: g.total, grade: g.grade, id: g.id } : null,
      };
    });
  }

  async upsert(teacherUserId: string, params: { offeringId: string; studentId: string; ph: number; zh: number }) {
    const teaches = await this.prisma.offeringTeacher.findFirst({
      where: { offeringId: params.offeringId, teacherId: teacherUserId },
      select: { id: true },
    });
    if (!teaches) {
      const assignedCount = await this.prisma.offeringTeacher.count({ where: { offeringId: params.offeringId } });
      if (assignedCount > 0) {
        throw new ForbiddenException('Nie si priradený k tejto ponuke');
      }
    }

    const enrolled = await this.prisma.enrollment.findUnique({
      where: { offeringId_studentId: { offeringId: params.offeringId, studentId: params.studentId } },
      select: { studentId: true },
    });
    if (!enrolled) throw new ForbiddenException('Student not enrolled in this offering');

    const total = (params.ph ?? 0) + (params.zh ?? 0);
    const letter = toLetter(total);

    return this.prisma.grade.upsert({
      where: { offeringId_studentId: { offeringId: params.offeringId, studentId: params.studentId } },
      update: { ph: params.ph, zh: params.zh, total, grade: letter },
      create: { offeringId: params.offeringId, studentId: params.studentId, ph: params.ph, zh: params.zh, total, grade: letter },
    });
  }

  async myGrades(studentUserId: string) {
    return this.prisma.grade.findMany({
      where: { studentId: studentUserId },
      include: { offering: { include: { course: true, term: true } } },
      orderBy: [{ createdAt: 'desc' }],
    });
  }
}
