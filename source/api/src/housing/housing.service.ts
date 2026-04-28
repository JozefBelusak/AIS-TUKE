import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export type HousingInput = {
  degreeStage: 'BC'|'ING'|'PHD';
  preferredDormId: string;
  weightedScoreBc?: number | null;
  representation?: boolean;
  asMembership?: boolean;
  studentOrg?: boolean;
  studentCouncil?: boolean;
  studentPolice?: boolean;
  writtenPraise?: boolean;
  disciplinaryPunish?: boolean;
  orphanStatus?: 'NONE'|'HALF'|'FULL';
  previousStudyIssue?: boolean;
  distanceKm?: number;
};

@Injectable()
export class HousingService {
  constructor(private prisma: PrismaService) {}

  computeScore(app: HousingInput): number {
    let score = 0;
    if ((app.degreeStage || 'BC').toUpperCase() === 'BC') score += 70;
    if (typeof app.weightedScoreBc === 'number') {
      score += Math.max(0, Math.min(100, Math.floor(app.weightedScoreBc)));
    }
    if (app.representation) score += 30;
    if (app.asMembership) score += 50;
    if (app.studentOrg) score += 20;
    if (app.studentCouncil) score += 50;
    if (app.studentPolice) score += 50;
    if (app.writtenPraise) score += 50;
    if (app.disciplinaryPunish) score -= 50;
    const orphan = (app.orphanStatus || 'NONE').toUpperCase();
    if (orphan === 'FULL' || orphan === 'HALF') score += 999;
    if (app.previousStudyIssue) score -= 999;
    const dist = Math.max(0, Math.min(100, Math.floor(app.distanceKm || 0)));
    score += dist;
    return score;
  }

  async submit(userId: string, input: HousingInput) {
    // Basic guard: only students may submit (check role in controller too)
    const u = await this.prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    if (!u || u.role !== 'STUDENT') throw new ForbiddenException('Only students');

    const existing = await this.prisma.housingApplication.findFirst({
      where: { studentId: userId, status: { in: ['PENDING', 'APPROVED'] } },
      orderBy: { createdAt: 'desc' },
    });
    if (existing?.status === 'APPROVED') {
      throw new ForbiddenException('Žiadosť už bola schválená. Novú nie je možné podať.');
    }
    if (existing?.status === 'PENDING') {
      throw new ForbiddenException('Jedna žiadosť je už v posudzovaní. Počkaj na rozhodnutie.');
    }

    // Validate dorm exists
    const dorm = await this.prisma.dorm.findUnique({ where: { id: input.preferredDormId } });
    if (!dorm) throw new ForbiddenException('Invalid dorm');

    const computedScore = this.computeScore(input);
    return this.prisma.housingApplication.create({
      data: {
        studentId: userId,
        status: 'PENDING',
        preferredDormId: input.preferredDormId,
        degreeStage: input.degreeStage,
        weightedScoreBc: input.weightedScoreBc ?? null,
        representation: !!input.representation,
        asMembership: !!input.asMembership,
        studentOrg: !!input.studentOrg,
        studentCouncil: !!input.studentCouncil,
        studentPolice: !!input.studentPolice,
        writtenPraise: !!input.writtenPraise,
        disciplinaryPunish: !!input.disciplinaryPunish,
        orphanStatus: input.orphanStatus || 'NONE',
        previousStudyIssue: !!input.previousStudyIssue,
        distanceKm: Math.max(0, Math.min(100, Math.floor(input.distanceKm || 0))),
        computedScore,
      },
    });
  }

  async listMine(userId: string) {
    return this.prisma.housingApplication.findMany({
      where: { studentId: userId },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async listDorms() {
    return this.prisma.dorm.findMany({ orderBy: [{ name: 'asc' }] });
  }
}
