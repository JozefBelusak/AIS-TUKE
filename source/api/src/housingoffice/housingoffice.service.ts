import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class HousingOfficeService {
  constructor(private prisma: PrismaService) {}

  computeScore(app: {
    degreeStage: string;
    weightedScoreBc?: number | null;
    representation?: boolean;
    asMembership?: boolean;
    studentOrg?: boolean;
    studentCouncil?: boolean;
    studentPolice?: boolean;
    writtenPraise?: boolean;
    disciplinaryPunish?: boolean;
    orphanStatus?: string;
    previousStudyIssue?: boolean;
    distanceKm?: number;
  }): number {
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

  async listApplications(status: string = 'PENDING') {
    const items = await this.prisma.housingApplication.findMany({
      where: { status },
      orderBy: [{ createdAt: 'asc' }],
      include: {
        student: { select: { id: true, email: true, firstName: true, lastName: true } },
        dorm: { select: { id: true, name: true, address: true } },
      },
    });
    return items.map(it => ({
      id: it.id,
      createdAt: it.createdAt,
      status: it.status,
      student: it.student,
      dorm: it.dorm ?? undefined,
      inputs: {
        degreeStage: it.degreeStage,
        weightedScoreBc: it.weightedScoreBc ?? undefined,
        representation: it.representation,
        asMembership: it.asMembership,
        studentOrg: it.studentOrg,
        studentCouncil: it.studentCouncil,
        studentPolice: it.studentPolice,
        writtenPraise: it.writtenPraise,
        disciplinaryPunish: it.disciplinaryPunish,
        orphanStatus: it.orphanStatus,
        previousStudyIssue: it.previousStudyIssue,
        distanceKm: it.distanceKm,
      },
      computedScore: this.computeScore(it),
      decisionReason: it.decisionReason || undefined,
    }));
  }

  async decide(appId: string, decision: 'APPROVE'|'REJECT', reason?: string) {
    if (!['APPROVE', 'REJECT'].includes(decision)) throw new BadRequestException('Invalid decision');
    return this.prisma.housingApplication.update({
      where: { id: appId },
      data: { status: decision === 'APPROVE' ? 'APPROVED' : 'REJECTED', decisionReason: reason || null },
    });
  }

  async audit(ev: { byUserId: string; byRole: string; action: string; entity: string; entityId: string; diff?: string }) {
    await this.prisma.auditLog.create({ data: {
      userId: ev.byUserId,
      role: ev.byRole,
      action: ev.action,
      entity: ev.entity,
      entityId: ev.entityId,
      diff: ev.diff,
    }});
  }
}

