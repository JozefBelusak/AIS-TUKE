import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';

@Injectable()
export class AnnouncementService {
  constructor(private prisma: PrismaService) {}

  async listActive() {
    return this.prisma.announcement.findMany({
      where: { active: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listManage() {
    return this.prisma.announcement.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(userId: string, dto: { title: string; message: string; severity?: string }) {
    if (!dto.title?.trim()) throw new BadRequestException('Názov je povinný.');
    if (!dto.message?.trim()) throw new BadRequestException('Text oznámenia je povinný.');
    const severity = dto.severity && ['INFO', 'WARN', 'ALERT'].includes(dto.severity) ? dto.severity : 'INFO';
    return this.prisma.announcement.create({
      data: {
        title: dto.title.trim(),
        message: dto.message.trim(),
        severity,
        createdById: userId,
      },
    });
  }

  async updateStatus(id: string, payload: { active?: boolean }) {
    const existing = await this.prisma.announcement.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Announcement not found');
    return this.prisma.announcement.update({
      where: { id },
      data: {
        active: typeof payload.active === 'boolean' ? payload.active : existing.active,
      },
    });
  }
}
