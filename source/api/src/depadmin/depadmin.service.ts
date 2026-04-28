import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { generateTempPassword, hashPassword } from '../common/password.util';

@Injectable()
export class DepAdminService {
  constructor(private prisma: PrismaService) {}

  async getDeptForUser(userId: string) {
    const link = await this.prisma.departmentAdmin.findUnique({ where: { userId } });
    if (!link) throw new ForbiddenException('No department assigned');
    const dept = await this.prisma.department.findUnique({ where: { id: link.departmentId } });
    if (!dept) throw new BadRequestException('Assigned department not found');
    return dept;
  }

  async taxonomyByDeptId(departmentId: string) {
    const department = await this.prisma.department.findUnique({ where: { id: departmentId } });
    if (!department) throw new BadRequestException('Department not found');
    const programs = await this.prisma.studyProgram.findMany({ where: { departmentId }, orderBy: { code: 'asc' } });
    return { department, programs };
  }

  async listTeachersByDepartment(departmentId: string) {
    const department = await this.prisma.department.findUnique({ where: { id: departmentId } });
    if (!department) throw new BadRequestException('Department not found');
    return this.prisma.teacher.findMany({
      where: {
        OR: [
          { departmentId },
          { dept: department.code },
        ],
      },
      include: { user: { select: { id: true, email: true, firstName: true, lastName: true } } },
      orderBy: [{ user: { lastName: 'asc' } }, { user: { firstName: 'asc' } }],
    });
  }

  private slugifyName(s: string) {
    return (s || '')
      .normalize('NFD')
      .replace(/\p{Diacritic}+/gu, '')
      .replace(/[^a-zA-Z0-9]+/g, '.')
      .replace(/\.+/g, '.')
      .replace(/^\.|\.$/g, '')
      .toLowerCase();
  }
  private async generateEmail(firstName?: string, lastName?: string) {
    const first = this.slugifyName(firstName || '');
    const last = this.slugifyName(lastName || '');
    const baseLocal = [first, last].filter(Boolean).join('.').replace(/\.$/, '');
    const domain = process.env.EMAIL_DOMAIN || 'ais.tuke.sk';
    let local = baseLocal || 'user';
    let candidate = `${local}@${domain}`;
    let i = 2;
    while (await this.prisma.user.findUnique({ where: { email: candidate } })) {
      local = baseLocal ? `${baseLocal}${i}` : `user${i}`;
      candidate = `${local}@${domain}`;
      i++;
      if (i > 10000) break;
    }
    return candidate;
  }

  private rethrowPrisma(e: any, fallback = 'Operation failed') {
    if (e?.code === 'P2002') throw new BadRequestException('Unique constraint failed (email)');
    if (e?.message) throw new BadRequestException(e.message);
    throw new BadRequestException(fallback);
  }

  async createTeacherInDepartment(departmentId: string, p: { email?: string; firstName?: string; lastName?: string }) {
    const dept = await this.prisma.department.findUnique({ where: { id: departmentId } });
    if (!dept) throw new BadRequestException('Department not found');
    try {
      const email = p.email && p.email.trim().length ? p.email : await this.generateEmail(p.firstName, p.lastName);
      const temporaryPassword = generateTempPassword();
      const hashed = await hashPassword(temporaryPassword);
      const u = await this.prisma.user.create({
        data: {
          email,
          passwordHash: hashed,
          mustChangePassword: true,
          role: 'TEACHER',
          firstName: p.firstName || '',
          lastName: p.lastName || '',
          teacher: { create: { dept: dept.code, departmentId: dept.id } },
        },
        select: { id: true, email: true },
      });
      return { user: u, temporaryPassword };
    } catch (e: any) { this.rethrowPrisma(e, 'Failed to create teacher'); }
  }

  async listStudentsByDepartment(departmentId: string, q?: string) {
    // Filter students whose studyProgram belongs to department
    const whereUser: any = { role: 'STUDENT' };
    if (q) {
      whereUser.OR = [
        { firstName: { contains: q } },
        { lastName: { contains: q } },
        { email: { contains: q } },
      ];
    }
    const rows = await this.prisma.user.findMany({
      where: {
        ...whereUser,
        student: { is: { studyProgram: { departmentId } } },
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      select: {
        id: true, email: true, firstName: true, lastName: true,
        student: { include: { studyProgram: { include: { faculty: true, department: true } } } },
      },
    });
    return rows.map(r => ({
      id: r.id,
      email: r.email,
      firstName: r.firstName,
      lastName: r.lastName,
      year: r.student?.year ?? null,
      programId: r.student?.programId ?? null,
      programName: r.student?.studyProgram?.name ?? r.student?.program ?? null,
      faculty: r.student?.studyProgram?.faculty?.name ?? null,
      department: r.student?.studyProgram?.department?.name ?? null,
    }));
  }

  async createStudentInDepartment(departmentId: string, p: { email?: string; firstName: string; lastName: string; year: number; programId: string }) {
    if (!p.programId) throw new BadRequestException('programId required');
    const prog = await this.prisma.studyProgram.findUnique({ where: { id: p.programId } });
    if (!prog || prog.departmentId !== departmentId) throw new BadRequestException('Program not in your department');
    try {
      const email = p.email && p.email.trim().length ? p.email : await this.generateEmail(p.firstName, p.lastName);
      const temporaryPassword = generateTempPassword();
      const hashed = await hashPassword(temporaryPassword);
      const u = await this.prisma.user.create({
        data: {
          email,
          passwordHash: hashed,
          mustChangePassword: true,
          role: 'STUDENT',
          firstName: p.firstName || '',
          lastName: p.lastName || '',
          student: {
            create: { program: prog.name, programId: prog.id, year: p.year },
          },
        },
        select: { id: true, email: true },
      });
      return { user: u, temporaryPassword };
    } catch (e: any) { this.rethrowPrisma(e, 'Failed to create student'); }
  }
}
