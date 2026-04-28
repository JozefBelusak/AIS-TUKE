import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StudyOfficeService } from '../studyoffice/studyoffice.service';

@Injectable()
export class EnrollmentService {
  constructor(private prisma: PrismaService, private studyOffice: StudyOfficeService) {}

  private timeToMinutes(t: string): number {
    const [h, m] = t.split(':').map(Number);
    return (h ?? 0) * 60 + (m ?? 0);
  }
  private overlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
    const s1 = this.timeToMinutes(aStart), e1 = this.timeToMinutes(aEnd);
    const s2 = this.timeToMinutes(bStart), e2 = this.timeToMinutes(bEnd);
    return s1 < e2 && s2 < e1;
  }

  async create(offeringId: string, studentId: string) {
    const off = await this.prisma.courseOffering.findUnique({
      where: { id: offeringId },
      include: { course: true, term: true, slots: true },
    });
    if (!off) throw new NotFoundException('Ponuka neexistuje');
    const open = await this.studyOffice.checkWindow('COURSE_ENROLLMENT', off.termId);
    if (!open) throw new BadRequestException('Zápis do rozvrhu je momentálne uzavretý.');
    const exists = await this.prisma.enrollment.findUnique({
      where: { offeringId_studentId: { offeringId, studentId } },
      select: { id: true },
    });
    if (exists) throw new BadRequestException('Už zapísaný.');

    // Kapacita
    const taken = await this.prisma.enrollment.count({ where: { offeringId } });
    if (typeof off.capacity === 'number' && taken >= off.capacity) {
      throw new BadRequestException('Kapacita je plná.');
    }

    // Už zapísaný v inej skupine rovnakého predmetu
    const alreadyCourse = await this.prisma.enrollment.findFirst({
      where: { studentId, offering: { termId: off.termId, courseId: off.courseId } },
      select: { id: true },
    });
    if (alreadyCourse) throw new BadRequestException('Už máš zapísanú inú skupinu tohto predmetu.');

    // Kolízia v rozvrhu
    const current = await this.prisma.enrollment.findMany({
      where: { studentId, offering: { termId: off.termId } },
      include: { offering: { include: { slots: true } } },
    });
    for (const s of off.slots) {
      for (const e of current) {
        for (const t of e.offering.slots) {
          if (t.weekday === s.weekday && this.overlap(t.startsAt, t.endsAt, s.startsAt, s.endsAt)) {
            throw new BadRequestException('Kolízia v rozvrhu s iným zapísaným predmetom.');
          }
        }
      }
    }

    // Kreditový limit (default 40)
    const MAX = Number(process.env.MAX_CREDITS_PER_TERM || 40);
    const currentWithCourses = await this.prisma.enrollment.findMany({
      where: { studentId, offering: { termId: off.termId } },
      include: { offering: { include: { course: true } } },
    });
    let credits = currentWithCourses.reduce((sum, e) => sum + (e.offering.course.credits || 0), 0);
    credits += off.course.credits || 0;
    if (credits > MAX) throw new BadRequestException(`Prekročený kreditový limit (${MAX}).`);

    // Prerekvizity
    const prereqs = await this.prisma.coursePrerequisite.findMany({ where: { courseId: off.courseId } });
    if (prereqs.length) {
      const prereqCourseIds = prereqs.map(p => p.prereqCourseId);
      const passing = await this.prisma.grade.findMany({
        where: {
          studentId,
          grade: { in: ['A', 'B', 'C', 'D', 'E'] },
          offering: { courseId: { in: prereqCourseIds } },
        },
        select: { id: true, offering: { select: { courseId: true } } },
      });
      const passed = new Set(passing.map(g => g.offering.courseId));
      const missing = prereqCourseIds.filter(id => !passed.has(id));
      if (missing.length) throw new BadRequestException('Nesplnené prerekvizity.');
    }

    // Kurikulum (program/year/semester) + výber predmetov
    const student = await this.prisma.student.findUnique({ where: { userId: studentId }, select: { programId: true, year: true } });
    if (student?.programId) {
      const allowed = await this.prisma.curriculumEntry.findFirst({ where: { programId: student.programId, courseId: off.courseId, year: student.year, semester: off.term.season } });
      if (!allowed) throw new BadRequestException('Predmet nepatrí do tvojho študijného plánu pre tento ročník a semester.');
    }
    const selection = await this.prisma.subjectSelection.findUnique({
      where: { studentId_termId_courseId: { studentId, termId: off.termId, courseId: off.courseId } },
    });
    if (!selection) throw new BadRequestException('Najprv si tento predmet zapíš v kroku „Zápis predmetov“.');

    return this.prisma.enrollment.create({ data: { offeringId, studentId } });
  }

  async listMine(studentId: string, termId?: string) {
    if (!studentId) return [];
    return this.prisma.enrollment.findMany({
      where: { studentId, offering: termId ? { termId } : undefined },
      include: { offering: { include: { course: true, term: true, slots: true, teachers: { include: { teacher: { include: { user: true } } } } } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async remove(id: string) {
    const found = await this.prisma.enrollment.findUnique({ where: { id }, include: { offering: true } });
    const open = await this.studyOffice.checkWindow('COURSE_ENROLLMENT', found?.offering?.termId ?? null);
    if (!open) throw new BadRequestException('Odhlasovanie z rozvrhu je momentálne uzavreté.');
    if (!found) throw new NotFoundException('Zápis neexistuje');
    return this.prisma.enrollment.delete({ where: { id } });
  }
}
