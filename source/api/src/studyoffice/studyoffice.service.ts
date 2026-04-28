import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export type RegWindowType = 'SUBJECT_SELECTION' | 'COURSE_ENROLLMENT' | 'STUDY_ENROLLMENT';

@Injectable()
export class StudyOfficeService {
  constructor(private prisma: PrismaService) {}

  async listWindows() {
    return this.prisma.registrationWindow.findMany({ orderBy: [{ type: 'asc' }, { createdAt: 'desc' }], include: { term: true } });
  }

  async upsertWindow(input: { type: RegWindowType; termId?: string | null; startsAt?: Date | null; endsAt?: Date | null; isOpen?: boolean }) {
    if (!input.type) throw new BadRequestException('type required');
    const key = { type: input.type, termId: input.termId ?? null } as any;
    const existing = await this.prisma.registrationWindow.findFirst({ where: key });
    if (existing) {
      return this.prisma.registrationWindow.update({ where: { id: existing.id }, data: {
        startsAt: input.startsAt ?? existing.startsAt,
        endsAt: input.endsAt ?? existing.endsAt,
        isOpen: typeof input.isOpen === 'boolean' ? input.isOpen : existing.isOpen,
      }});
    }
    return this.prisma.registrationWindow.create({ data: {
      type: input.type,
      termId: input.termId ?? null,
      startsAt: input.startsAt ?? null,
      endsAt: input.endsAt ?? null,
      isOpen: !!input.isOpen,
    }});
  }

  async setOpen(type: RegWindowType, isOpen: boolean, termId?: string | null) {
    return this.upsertWindow({ type, termId: termId ?? null, isOpen });
  }

  // Semantics: isOpen is a manual toggle that overrides schedule.
  // If you want automatic scheduling, toggle Open to true for the period and back to false to force close.
  static isWindowCurrentlyOpen(w: { startsAt: Date | null; endsAt: Date | null; isOpen: boolean }) {
    return !!w.isOpen;
  }

  async checkWindow(type: RegWindowType, termId?: string | null) {
    const w = await this.prisma.registrationWindow.findFirst({ where: { type, termId: termId ?? null } });
    return w ? StudyOfficeService.isWindowCurrentlyOpen(w) : false;
  }
}
