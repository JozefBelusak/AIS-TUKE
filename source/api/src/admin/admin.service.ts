import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { generateTempPassword, hashPassword } from '../common/password.util';

const userSelectFields = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  role: true,
  status: true,
  twoFAEnabled: true,
  createdAt: true,
  lastLoginAt: true,
  mustChangePassword: true,
  passwordResetRequested: true,
} as const;

type UserSummary = Prisma.UserGetPayload<{ select: typeof userSelectFields }>;

function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}
function overlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  const s1 = timeToMinutes(aStart), e1 = timeToMinutes(aEnd);
  const s2 = timeToMinutes(bStart), e2 = timeToMinutes(bEnd);
  return s1 < e2 && s2 < e1;
}

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  private userSelect = userSelectFields;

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
    if (e?.code === 'P2002') {
      // Unique constraint failed
      const target = Array.isArray(e?.meta?.target) ? e.meta.target.join(',') : (e?.meta?.target || 'unique field');
      throw new BadRequestException(`Unique constraint failed on ${target}`);
    }
    if (e?.message) throw new BadRequestException(e.message);
    throw new BadRequestException(fallback);
  }

  private async createUserWithTempPassword<T extends Prisma.UserSelect = typeof userSelectFields>(
    data: Omit<Prisma.UserCreateInput, 'passwordHash'>,
    select?: T,
  ): Promise<{ user: Prisma.UserGetPayload<{ select: T }>; temporaryPassword: string }> {
    const temporaryPassword = generateTempPassword();
    const hashed = await hashPassword(temporaryPassword);
    const user = await this.prisma.user.create({
      data: { ...data, passwordHash: hashed, mustChangePassword: true },
      select: (select || (this.userSelect as unknown as T)),
    });
    return { user, temporaryPassword };
  }

  async listTeachers(dept?: string) {
    return this.prisma.teacher.findMany({
      where: dept ? { dept } : undefined,
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
      orderBy: [{ dept: 'asc' }],
    });
  }

  // ===== Students & Programs =====
  async taxonomy() {
    const [faculties, departments, programs] = await Promise.all([
      this.prisma.faculty.findMany({ orderBy: { code: 'asc' } }),
      this.prisma.department.findMany({ orderBy: { code: 'asc' } }),
      this.prisma.studyProgram.findMany({ orderBy: { code: 'asc' } }),
    ]);
    return { faculties, departments, programs };
  }

  async listCurriculumCourses(params: { year: number; termId?: string | null }) {
    const term = params.termId
      ? await this.prisma.term.findUnique({ where: { id: params.termId } })
      : await this.prisma.term.findFirst({ where: { isActive: true } });
    if (!term) return [];
    const entries = await this.prisma.curriculumEntry.findMany({
      where: { year: params.year, semester: term.season },
      include: { course: true },
    });
    // unique by courseId
    const seen = new Set<string>();
    const courses = [] as { id:string; code:string; name:string; credits:number }[];
    for (const e of entries) {
      if (!seen.has(e.courseId)) {
        seen.add(e.courseId);
        courses.push({ id: e.course.id, code: e.course.code, name: e.course.name, credits: e.course.credits });
      }
    }
    // sort by code
    courses.sort((a,b)=> a.code.localeCompare(b.code));
    return courses;
  }

  async listStudents(filter?: { facultyId?: string; departmentId?: string; programId?: string; q?: string }) {
    const whereUser: any = {
      role: 'STUDENT',
    };
    if (filter?.q) {
      whereUser.OR = [
        { firstName: { contains: filter.q } },
        { lastName: { contains: filter.q } },
        { email: { contains: filter.q } },
      ];
    }
    const whereStudent: any = {};
    if (filter?.programId) whereStudent.programId = filter.programId;

    // Filter via StudyProgram relations
    const whereProgram: any = {};
    if (filter?.facultyId) whereProgram.facultyId = filter.facultyId;
    if (filter?.departmentId) whereProgram.departmentId = filter.departmentId;

    const rows = await this.prisma.user.findMany({
      where: whereUser,
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      select: {
        id: true, email: true, firstName: true, lastName: true,
        student: {
          where: whereStudent,
          include: {
            studyProgram: { include: { faculty: true, department: true } },
          }
        },
      },
    });

    // If faculty/department filters are set without programId, filter now using program relation
    const filtered = rows.filter(r => {
      const s = r.student;
      if (!s) return false;
      if (filter?.facultyId && s.studyProgram?.facultyId !== filter.facultyId) return false;
      if (filter?.departmentId && s.studyProgram?.departmentId !== filter.departmentId) return false;
      return true;
    });

    return filtered.map(r => ({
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

  async createStudentDetailed(dto: { email: string; firstName: string; lastName: string; year: number; programId?: string | null }): Promise<{ user: Pick<UserSummary, 'id' | 'email' | 'firstName' | 'lastName' | 'role' | 'mustChangePassword'>; temporaryPassword: string }> {
    if (!dto.email) throw new BadRequestException('email required');
    if (!dto.year) throw new BadRequestException('year required');
    const prog = dto.programId ? await this.prisma.studyProgram.findUnique({ where: { id: dto.programId } }) : null;
    const { user, temporaryPassword } = await this.createUserWithTempPassword({
      email: dto.email,
      role: 'STUDENT',
      firstName: dto.firstName || '',
      lastName: dto.lastName || '',
      student: {
        create: {
          program: prog?.name ?? 'Informatika',
          year: dto.year,
          programId: dto.programId ?? null,
        },
      },
    }, { id: true, email: true, firstName: true, lastName: true, role: true, mustChangePassword: true });
    return { user, temporaryPassword };
  }

  async updateStudent(userId: string, patch: { year?: number; programId?: string | null }) {
    const data: any = {};
    if (typeof patch.year === 'number') data.year = patch.year;
    if (patch.programId !== undefined) data.programId = patch.programId;
    if (patch.programId) {
      const prog = await this.prisma.studyProgram.findUnique({ where: { id: patch.programId } });
      if (prog) data.program = prog.name;
    }
    return this.prisma.student.update({ where: { userId }, data });
  }

  async setTeacherDepartment(userId: string, departmentId: string) {
    const dept = await this.prisma.department.findUnique({ where: { id: departmentId } });
    if (!dept) throw new BadRequestException('Department not found');
    return this.prisma.teacher.update({ where: { userId }, data: { departmentId, dept: dept.code } });
  }

  async createOfferingByAdmin(dto: {
    termId?: string | null;
    courseId: string;
    capacity: number;
    groupLabel?: string;
    targetYear?: number | null;
    targetGroup?: string | null;
    teacherIds: string[];
    slots: { weekday: string; startsAt: string; endsAt: string; room?: string; slotType: string }[];
  }) {
    const term = dto.termId
      ? await this.prisma.term.findUnique({ where: { id: dto.termId } })
      : await this.prisma.term.findFirst({ where: { isActive: true } });
    if (!term) throw new BadRequestException('No active term');

    if (!dto.slots?.length) throw new BadRequestException('At least one timetable slot is required');
    if (dto.slots.length !== 1) throw new BadRequestException('Only one slot can be created at a time');

    const rawSlot = dto.slots[0];
    const slotType = (rawSlot.slotType || '').toUpperCase();
    if (!['LECTURE', 'LAB', 'SEMINAR'].includes(slotType)) {
      throw new BadRequestException('Unknown slot type');
    }
    if (!rawSlot.weekday) throw new BadRequestException('Weekday is required for each slot');
    if (!rawSlot.startsAt || !rawSlot.endsAt) throw new BadRequestException('Slot must include start and end time');
    if (rawSlot.startsAt >= rawSlot.endsAt) {
      throw new BadRequestException('Slot end time must be after start time');
    }
    const roomCode = (rawSlot.room ?? '').trim();
    if (!roomCode) throw new BadRequestException('Room is required for each slot');

    const slot = {
      weekday: rawSlot.weekday,
      startsAt: rawSlot.startsAt,
      endsAt: rawSlot.endsAt,
      room: roomCode,
      slotType,
    };

    const teacherIds = Array.from(new Set(dto.teacherIds ?? []));
    if (!teacherIds.length) throw new BadRequestException('Select at least one teacher');
    if (teacherIds.length !== 1) throw new BadRequestException('Each slot must have exactly one teacher');

    const teacherRecords = await this.prisma.teacher.findMany({
      where: { userId: { in: teacherIds } },
      select: { userId: true, dept: true },
    });
    if (teacherRecords.length !== teacherIds.length) {
      throw new BadRequestException('Unknown teacher selected');
    }
    const allowedDepts = new Set(teacherRecords.map((t) => t.dept).filter(Boolean));

    const existingOfferings = await this.prisma.courseOffering.findMany({
      where: { termId: term.id, courseId: dto.courseId },
      include: { slots: true, teachers: true },
    });
    const existingLabels = new Set<string>();
    const normalizedLabels = new Set<string>();
    for (const off of existingOfferings) {
      const label = (off.groupLabel ?? '').trim();
      if (label) {
        existingLabels.add(label);
        normalizedLabels.add(label.toUpperCase());
      }
    }
    const lectureOffering = existingOfferings.find((off) =>
      off.slots.some((s) => s.slotType === 'LECTURE'),
    );
    const hasLecture = !!lectureOffering;

    if (slotType === 'LECTURE') {
      if (hasLecture) throw new BadRequestException('Lecture already exists for this course');
    } else if (!hasLecture) {
      throw new BadRequestException('Create the lecture slot first');
    }

    let groupLabel = (dto.groupLabel ?? '').trim();
    if (!groupLabel) {
      if (slotType === 'LECTURE') {
        groupLabel = lectureOffering?.groupLabel?.trim() || 'LEC';
      } else {
        const prefix = 'A';
        let idx = 1;
        while (normalizedLabels.has(`${prefix}${idx}`)) {
          idx += 1;
        }
        groupLabel = `${prefix}${idx}`;
      }
    }
    if (existingLabels.has(groupLabel)) {
      throw new BadRequestException('Group label already used for this course in this term');
    }

    const effectiveTargetYear =
      typeof dto.targetYear === 'number' ? dto.targetYear : lectureOffering?.targetYear ?? null;
    const effectiveTargetGroup =
      dto.targetGroup !== undefined ? (dto.targetGroup?.trim() || null) : lectureOffering?.targetGroup ?? null;

    for (const teacherId of teacherIds) {
      const teacherSlots = await this.prisma.timetableSlot.findMany({
        where: {
          offering: {
            termId: term.id,
            teachers: { some: { teacherId } },
          },
          weekday: slot.weekday,
        },
      });
      const hasConflict = teacherSlots.some((ts) => overlap(ts.startsAt, ts.endsAt, slot.startsAt, slot.endsAt));
      if (hasConflict) {
        throw new BadRequestException(
          `Teacher ${teacherId} already has an activity on ${slot.weekday} ${slot.startsAt}-${slot.endsAt}`,
        );
      }
    }

    const conflictWhere: Prisma.CourseOfferingWhereInput[] = [];
    if (typeof effectiveTargetYear === 'number') conflictWhere.push({ targetYear: effectiveTargetYear });
    if (effectiveTargetGroup) conflictWhere.push({ targetGroup: effectiveTargetGroup });

    if (conflictWhere.length) {
      const groupSlots = await this.prisma.timetableSlot.findMany({
        where: {
          offering: {
            termId: term.id,
            OR: conflictWhere,
          },
          weekday: slot.weekday,
        },
      });
      const hasConflict = groupSlots.some((ts) => overlap(ts.startsAt, ts.endsAt, slot.startsAt, slot.endsAt));
      if (hasConflict) {
        throw new BadRequestException(
          `Group/year collision on ${slot.weekday} ${slot.startsAt}-${slot.endsAt}`,
        );
      }
    }

    const room = await this.prisma.room.findUnique({ where: { code: slot.room } });
    if (!room) throw new BadRequestException(`Unknown room: ${slot.room}`);
    if (allowedDepts.size && room.dept && !allowedDepts.has(room.dept)) {
      throw new BadRequestException(`Room ${slot.room} not permitted for selected teachers' departments`);
    }
    const roomSlots = await this.prisma.timetableSlot.findMany({
      where: {
        room: slot.room,
        offering: { termId: term.id },
        weekday: slot.weekday,
      },
    });
    const roomCollision = roomSlots.some((ts) => overlap(ts.startsAt, ts.endsAt, slot.startsAt, slot.endsAt));
    if (roomCollision) {
      throw new BadRequestException(
        `Room ${slot.room} collision on ${slot.weekday} ${slot.startsAt}-${slot.endsAt}`,
      );
    }

    const capacity =
      slotType === 'LECTURE'
        ? dto.capacity
        : dto.capacity && dto.capacity > 0
        ? dto.capacity
        : lectureOffering?.capacity ?? 0;
    if (!capacity || capacity <= 0) throw new BadRequestException('Capacity must be positive');

    const offering = await this.prisma.courseOffering.create({
      data: {
        courseId: dto.courseId,
        termId: term.id,
        capacity,
        groupLabel,
        targetYear: effectiveTargetYear,
        targetGroup: effectiveTargetGroup,
      },
    });

    await this.prisma.offeringTeacher.createMany({
      data: teacherIds.map((teacherId) => ({ offeringId: offering.id, teacherId })),
    });

    await this.prisma.timetableSlot.create({
      data: {
        offeringId: offering.id,
        weekday: slot.weekday,
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
        room: slot.room,
        slotType: slot.slotType,
      },
    });

    const include: Prisma.CourseOfferingInclude = {
      course: true,
      term: true,
      slots: true,
      teachers: {
        include: {
          teacher: {
            include: { user: true },
          },
        },
      },
      _count: { select: { enrollments: true } },
    };

    return this.prisma.courseOffering.findUnique({
      where: { id: offering.id },
      include,
    });
  }

  async removeOfferingSlot(offeringId: string, slotId: string) {
    const slot = await this.prisma.timetableSlot.findUnique({
      where: { id: slotId },
      select: { id: true, offeringId: true },
    });
    if (!slot || slot.offeringId !== offeringId) {
      throw new BadRequestException('Slot not found for given offering');
    }
    await this.prisma.timetableSlot.delete({ where: { id: slotId } });
    return { id: slotId };
  }

  // ==== Users management ====
  async listUsers(filter?: { role?: string; needsReset?: boolean }) {
    return this.prisma.user.findMany({
      where: {
        ...(filter?.role ? { role: filter.role } : {}),
        ...(filter?.needsReset ? { passwordResetRequested: true } : {}),
      },
      select: this.userSelect,
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async createUser(dto: { email?: string; firstName?: string; lastName?: string; role: 'STUDENT'|'TEACHER'|'ADMIN' }): Promise<{ user: UserSummary; temporaryPassword: string }> {
    const email = dto.email && dto.email.trim().length ? dto.email : await this.generateEmail(dto.firstName, dto.lastName);
    if (!dto.role) throw new BadRequestException('role required');
    try {
      const { user: u, temporaryPassword } = await this.createUserWithTempPassword({
        email,
        role: dto.role,
        firstName: dto.firstName || '',
        lastName: dto.lastName || '',
        status: 'ACTIVE',
      });
      // auto-provision role-specific rows (optional)
      if (dto.role === 'TEACHER') {
        await this.prisma.teacher.upsert({ where: { userId: u.id }, update: {}, create: { userId: u.id, dept: 'KPI' } });
      } else if (dto.role === 'STUDENT') {
        await this.prisma.student.upsert({ where: { userId: u.id }, update: {}, create: { userId: u.id, program: 'Informatika', year: 1 } });
      }
      return { user: u, temporaryPassword };
    } catch (e: any) {
      this.rethrowPrisma(e, 'Failed to create user');
    }
    throw new BadRequestException('Failed to create user');
  }

  async updateUser(id: string, patch: { role?: 'STUDENT'|'TEACHER'|'ADMIN'; status?: 'ACTIVE'|'BLOCKED' }) {
    const u = await this.prisma.user.update({
      where: { id },
      data: {
        role: patch.role ?? undefined,
        status: patch.status ?? undefined,
      },
      select: this.userSelect,
    });
    // ensure role artifacts
    if (patch.role === 'TEACHER') {
      await this.prisma.teacher.upsert({ where: { userId: id }, update: {}, create: { userId: id, dept: 'KPI' } });
    } else if (patch.role === 'STUDENT') {
      await this.prisma.student.upsert({ where: { userId: id }, update: {}, create: { userId: id, program: 'Informatika', year: 1 } });
    }
    return u;
  }

  async reset2FA(id: string) {
    return this.prisma.user.update({ where: { id }, data: { twoFAEnabled: false } ,
      select: { id: true, email: true, role: true, status: true, twoFAEnabled: true }
    });
  }

  async resetPassword(id: string) {
    const exists = await this.prisma.user.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw new BadRequestException('User not found');
    const temporaryPassword = generateTempPassword();
    const hashed = await hashPassword(temporaryPassword);
    const user = await this.prisma.user.update({
      where: { id },
      data: { passwordHash: hashed, mustChangePassword: true, passwordResetRequested: false },
      select: this.userSelect,
    });
    return { user, temporaryPassword };
  }

  async deleteUser(id: string, currentUserId: string) {
    if (id === currentUserId) throw new BadRequestException('NemĂ´ĹľeĹˇ zmazaĹĄ sĂˇm seba');
    try {
      await this.prisma.user.delete({ where: { id } });
      return { id };
    } catch (e: any) {
      if (e?.code === 'P2025') throw new BadRequestException('PouĹľĂ­vateÄľ neexistuje');
      this.rethrowPrisma(e, 'Failed to delete user');
    }
  }

  // ==== Department Admins ====
  async listDepartmentAdmins() {
    const rows = await this.prisma.departmentAdmin.findMany({
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true, role: true } },
        department: { select: { id: true, code: true, name: true } },
      },
      orderBy: [{ department: { code: 'asc' } }]
    });
    return rows.map(r => ({
      user: r.user,
      department: r.department,
    }));
  }

  async createDepartmentAdmin(dto: { email?: string; firstName?: string; lastName?: string; departmentId: string }) {
    const dept = await this.prisma.department.findUnique({ where: { id: dto.departmentId } });
    if (!dept) throw new BadRequestException('Department not found');
    try {
      const email = dto.email && dto.email.trim().length ? dto.email : await this.generateEmail(dto.firstName, dto.lastName);
      const { user: u, temporaryPassword } = await this.createUserWithTempPassword({
        email,
        role: 'DEPT_ADMIN',
        firstName: dto.firstName || '',
        lastName: dto.lastName || '',
      }, { id: true, email: true, firstName: true, lastName: true, role: true, mustChangePassword: true });
      await this.prisma.departmentAdmin.upsert({
        where: { userId: u.id },
        update: { departmentId: dept.id },
        create: { userId: u.id, departmentId: dept.id },
      });
      return { user: u, department: { id: dept.id, code: dept.code, name: dept.name }, temporaryPassword };
    } catch (e: any) {
      this.rethrowPrisma(e, 'Failed to create dept admin');
    }
  }

  async assignDepartmentToAdmin(userId: string, departmentId: string) {
    const u = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!u) throw new BadRequestException('User not found');
    const dept = await this.prisma.department.findUnique({ where: { id: departmentId } });
    if (!dept) throw new BadRequestException('Department not found');
    // Ensure role is DEPT_ADMIN
    if (u.role !== 'DEPT_ADMIN') {
      await this.prisma.user.update({ where: { id: userId }, data: { role: 'DEPT_ADMIN' } });
    }
    await this.prisma.departmentAdmin.upsert({ where: { userId }, update: { departmentId }, create: { userId, departmentId } });
    return { userId, departmentId };
  }

  // ==== Audit ====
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

  async listAudit() {
    return this.prisma.auditLog.findMany({
      orderBy: [{ timestamp: 'desc' }],
      take: 500,
      select: { id: true, timestamp: true, userId: true, role: true, action: true, entity: true, entityId: true, diff: true,
        user: { select: { email: true } },
      }
    }).then(rows => rows.map(r => ({
      id: r.id,
      timestamp: r.timestamp,
      userId: r.userId,
      userEmail: r.user?.email ?? 'unknown',
      role: r.role,
      action: r.action,
      entity: r.entity,
      entityId: r.entityId,
      diff: r.diff ?? undefined,
    })));
  }
}
