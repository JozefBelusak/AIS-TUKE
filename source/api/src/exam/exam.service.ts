import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ExamService {
  constructor(private prisma: PrismaService) {}

  // ---------- PUBLIC / STUDENT ----------
  listByOffering(offeringId: string) {
    return this.prisma.examTerm.findMany({
      where: { offeringId },
      include: { _count: { select: { registrations: true } } },
      orderBy: { date: 'asc' },
    });
  }

  async myRegistrations(studentUserId: string) {
    return this.prisma.examRegistration.findMany({
      where: { studentId: studentUserId },
      include: {
        term: {
          include: {
            offering: { include: { course: true, term: true } },
            _count: { select: { registrations: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async register(studentUserId: string, examTermId: string) {
    const term = await this.prisma.examTerm.findUnique({
      where: { id: examTermId },
      include: { _count: { select: { registrations: true } } },
    });
    if (!term) throw new NotFoundException('Exam term not found');

    if (term._count.registrations >= term.capacity) {
      throw new BadRequestException('Capacity full');
    }

    // unikátny index (examTermId, studentId) to istí; tu ešte “pekne” skontrolujeme
    const existing = await this.prisma.examRegistration.findUnique({
      where: { examTermId_studentId: { examTermId, studentId: studentUserId } },
    });
    if (existing) throw new BadRequestException('Already registered for this term');

    return this.prisma.examRegistration.create({
      data: { examTermId, studentId: studentUserId },
    });
  }

  async unregister(studentUserId: string, registrationId: string) {
    const reg = await this.prisma.examRegistration.findUnique({ where: { id: registrationId } });
    if (!reg) throw new NotFoundException('Registration not found');
    if (reg.studentId !== studentUserId) throw new ForbiddenException();
    await this.prisma.examRegistration.delete({ where: { id: registrationId } });
    return { ok: true };
  }

  // ---------- TEACHER ----------
  async createForTeacher(teacherUserId: string, dto: { offeringId: string; date: string; room?: string; capacity: number }) {
    // učiteľ musí učiť daný offering
    const teaches = await this.prisma.offeringTeacher.findFirst({
      where: { offeringId: dto.offeringId, teacherId: teacherUserId },
    });
    if (!teaches) throw new ForbiddenException('You are not a teacher for this offering');

    const created = await this.prisma.examTerm.create({
      data: {
        offeringId: dto.offeringId,
        date: new Date(dto.date),
        room: dto.room ?? null,
        capacity: dto.capacity,
      },
    });

    return this.prisma.examTerm.findUnique({
      where: { id: created.id },
      include: {
        offering: { include: { course: true, term: true } },
        _count: { select: { registrations: true } },
      },
    });
  }

  async myExamTerms(teacherUserId: string) {
    // aktívny semester
    const active = await this.prisma.term.findFirst({ where: { isActive: true } });
    if (!active) return [];

    return this.prisma.examTerm.findMany({
      where: {
        offering: {
          termId: active.id,
          teachers: { some: { teacherId: teacherUserId } },
        },
      },
      include: {
        offering: { include: { course: true, term: true } },
        _count: { select: { registrations: true } },
      },
      orderBy: { date: 'asc' },
    });
  }

  async registrationsForTerm(teacherUserId: string, examTermId: string) {
    // autorizácia – musí to byť termín jeho offeringu
    const term = await this.prisma.examTerm.findUnique({
      where: { id: examTermId },
      include: { offering: { include: { teachers: true } } },
    });
    if (!term) throw new NotFoundException('Exam term not found');

    const teaches = term.offering.teachers.some(t => t.teacherId === teacherUserId);
    if (!teaches) throw new ForbiddenException('Not your offering');

    return this.prisma.examRegistration.findMany({
      where: { examTermId },
      include: {
        student: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }
}
