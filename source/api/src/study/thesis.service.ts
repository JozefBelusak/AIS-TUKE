import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type TopicInput = {
  title: string;
  description?: string;
  goals?: string;
  department?: string;
  capacity: number;
};

@Injectable()
export class ThesisService {
  constructor(private prisma: PrismaService) {}

  async createTopic(supervisorId: string, dto: TopicInput) {
    if (!dto.title?.trim()) throw new BadRequestException('Názov je povinný');

    const teacher = await this.prisma.teacher.findUnique({ where: { userId: supervisorId } });
    if (!teacher) throw new ForbiddenException('Len učitelia môžu vypísať tému');

    return this.prisma.thesisTopic.create({
      data: {
        title: dto.title.trim(),
        description: dto.description?.trim(),
        goals: dto.goals?.trim(),
        department: dto.department?.trim() || teacher.dept || null,
        capacity: dto.capacity ?? 1,
        supervisorId,
        status: 'PENDING',
      },
    });
  }

  async listTeacherTopics(supervisorId: string) {
    return this.prisma.thesisTopic.findMany({
      where: { supervisorId },
      include: {
        _count: { select: { applications: { where: { status: 'APPROVED' } } } },
        applications: {
          include: {
            student: {
              include: { user: true },
            },
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async listAdminTopics(status?: string) {
    return this.prisma.thesisTopic.findMany({
      where: status ? { status } : undefined,
      include: {
        supervisor: { select: { firstName: true, lastName: true, email: true } },
        _count: { select: { applications: { where: { status: 'APPROVED' } } } },
      },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async adminDecision(topicId: string, status: 'APPROVED' | 'REJECTED', note?: string) {
    if (!['APPROVED', 'REJECTED'].includes(status)) {
      throw new BadRequestException('Neplatné rozhodnutie');
    }
    const topic = await this.prisma.thesisTopic.findUnique({ where: { id: topicId } });
    if (!topic) throw new BadRequestException('Téma neexistuje');
    if (topic.status === status) return topic;

    return this.prisma.thesisTopic.update({
      where: { id: topicId },
      data: {
        status,
        approvedAt: status === 'APPROVED' ? new Date() : null,
        decisionNote: note?.trim() || null,
      },
    });
  }

  async listApprovedTopics() {
    const topics = await this.prisma.thesisTopic.findMany({
      where: { status: 'APPROVED' },
      include: {
        supervisor: { select: { firstName: true, lastName: true, email: true } },
        _count: { select: { applications: { where: { status: 'APPROVED' } } } },
      },
      orderBy: [{ updatedAt: 'desc' }],
    });
    return topics.map((topic) => ({
      ...topic,
      supervisorName: `${topic.supervisor.firstName} ${topic.supervisor.lastName}`.trim(),
    }));
  }

  async apply(studentUserId: string, topicId: string) {
    const student = await this.prisma.student.findUnique({
      where: { userId: studentUserId },
      select: { year: true },
    });
    if (!student) throw new ForbiddenException('Len študent môže podať prihlášku');
    if (student.year < 3) {
      throw new ForbiddenException('Tému si môžu vybrať len študenti koncových ročníkov');
    }

    const topic = await this.prisma.thesisTopic.findUnique({
      where: { id: topicId },
      include: { applications: { where: { status: 'APPROVED' } } },
    });
    if (!topic || topic.status !== 'APPROVED') {
      throw new BadRequestException('Téma nie je dostupná');
    }
    if (topic.applications.length >= topic.capacity) {
      throw new BadRequestException('Kapacita témy je naplnená');
    }

    const existing = await this.prisma.thesisApplication.findFirst({
      where: { studentId: studentUserId, status: { in: ['APPLIED', 'APPROVED'] } },
    });
    if (existing) {
      throw new BadRequestException('Už máš aktívnu prihlášku na tému');
    }

    return this.prisma.thesisApplication.create({
      data: { topicId, studentId: studentUserId },
    });
  }

  async listStudentApplications(studentId: string) {
    return this.prisma.thesisApplication.findMany({
      where: { studentId },
      include: {
        topic: {
          include: {
            supervisor: { select: { firstName: true, lastName: true, email: true } },
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async teacherUpdateApplication(supervisorId: string, applicationId: string, status: 'APPROVED' | 'REJECTED') {
    if (!['APPROVED', 'REJECTED'].includes(status)) {
      throw new BadRequestException('Neplatný stav');
    }
    const application = await this.prisma.thesisApplication.findUnique({
      where: { id: applicationId },
      include: { topic: { include: { applications: { where: { status: 'APPROVED' } } } } },
    });
    if (!application) throw new BadRequestException('Prihláška neexistuje');
    if (application.topic.supervisorId !== supervisorId) throw new ForbiddenException('Nie je tvoja téma');

    if (status === 'APPROVED') {
      const approvedCount = application.topic.applications.length;
      if (approvedCount >= application.topic.capacity) {
        throw new BadRequestException('Kapacita témy je naplnená');
      }
    }

    return this.prisma.thesisApplication.update({
      where: { id: applicationId },
      data: { status },
    });
  }

}
