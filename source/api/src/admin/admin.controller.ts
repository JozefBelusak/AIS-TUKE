
import { Body, Controller, Get, Post, Query, UseGuards, Req, ForbiddenException, Patch, Param, Delete } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { AdminService } from './admin.service';

@ApiTags('admin')
@UseGuards(JwtAuthGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly service: AdminService) {}

  private ensureAdmin(req: any) {
    if (req.user?.role !== 'ADMIN') throw new ForbiddenException('Only admins');
  }

  @Get('teachers')
  @ApiOperation({ summary: 'Zoznam učiteľov (voliteľne filter podľa katedry)' })
  @ApiQuery({ name: 'dept', required: false })
  async listTeachers(@Query('dept') dept?: string) {
    return this.service.listTeachers(dept);
  }

  @Post('offerings')
  @ApiOperation({ summary: 'Vytvoriť ponuku a rozvrh (ADMIN) s priradením učiteľov' })
  async createOffering(@Req() req: any, @Body() body: {
    termId?: string | null;
    courseId: string;
    capacity: number;
    groupLabel?: string;
    targetYear?: number | null;
    targetGroup?: string | null;
    teacherIds: string[];
    slots: { weekday: string; startsAt: string; endsAt: string; room?: string; slotType: string }[];
  }) {
    this.ensureAdmin(req);
    return this.service.createOfferingByAdmin(body);
  }

  // ===== Students & Programs =====
  @Get('taxonomy')
  @ApiOperation({ summary: 'Číselníky: fakulty, katedry, študijné programy' })
  async taxonomy(@Req() req: any) { this.ensureAdmin(req); return this.service.taxonomy(); }

  @Get('students')
  @ApiOperation({ summary: 'Zoznam študentov s filtrami' })
  async listStudents(
    @Req() req: any,
    @Query('facultyId') facultyId?: string,
    @Query('departmentId') departmentId?: string,
    @Query('programId') programId?: string,
    @Query('q') q?: string,
  ) {
    this.ensureAdmin(req);
    return this.service.listStudents({ facultyId, departmentId, programId, q });
  }

  @Get('curriculum/courses')
  @ApiOperation({ summary: 'Kurzy z kurikula podľa ročníka a semestra (termId)' })
  async curriculumCourses(@Req() req: any, @Query('year') year?: string, @Query('termId') termId?: string) {
    this.ensureAdmin(req);
    const y = Number(year || '');
    if (!y || y < 1) return [];
    return this.service.listCurriculumCourses({ year: y, termId: termId || null });
  }

  @Post('students')
  @ApiOperation({ summary: 'Vytvoriť študenta s programom' })
  async createStudent(@Req() req: any, @Body() body: { email: string; firstName: string; lastName: string; year: number; programId?: string | null }) {
    this.ensureAdmin(req);
    return this.service.createStudentDetailed(body);
  }

  @Patch('students/:userId')
  @ApiOperation({ summary: 'Upraviť študenta (rok/program)' })
  async updateStudent(@Req() req: any, @Param('userId') userId: string, @Body() patch: { year?: number; programId?: string | null }) {
    this.ensureAdmin(req);
    return this.service.updateStudent(userId, patch);
  }

  @Post('teachers/:userId/department')
  @ApiOperation({ summary: 'Nastaviť katedru učiteľovi' })
  async setTeacherDept(@Req() req: any, @Param('userId') userId: string, @Body() body: { departmentId: string }) {
    this.ensureAdmin(req);
    return this.service.setTeacherDepartment(userId, body.departmentId);
  }

  // ==== Users management ====
  @Get('users')
  @ApiOperation({ summary: 'Zoznam používateľov (Admin)' })
  async listUsers(@Req() req: any, @Query('role') role?: string, @Query('needsReset') needsReset?: string) {
    this.ensureAdmin(req);
    return this.service.listUsers({ role, needsReset: needsReset === 'true' });
  }

  @Post('users')
  @ApiOperation({ summary: 'Vytvoriť používateľa (Admin)' })
  async createUser(@Req() req: any, @Body() body: { email?: string; firstName?: string; lastName?: string; role: 'STUDENT'|'TEACHER'|'ADMIN' }) {
    this.ensureAdmin(req);
    const { user, temporaryPassword } = await this.service.createUser(body);
    await this.service.audit({
      byUserId: req.user.userId,
      byRole: 'ADMIN',
      action: 'USER_CREATE',
      entity: 'User',
      entityId: user.id,
      diff: JSON.stringify({ email: user.email, role: user.role }),
    });
    return { user, temporaryPassword };
  }

  @Patch('users/:id')
  @ApiOperation({ summary: 'Upraviť používateľa (role/status, Admin)' })
  async updateUser(@Req() req: any, @Param('id') id: string, @Body() patch: { role?: 'STUDENT'|'TEACHER'|'ADMIN'; status?: 'ACTIVE'|'BLOCKED' }) {
    this.ensureAdmin(req);
    const updated = await this.service.updateUser(id, patch);
    await this.service.audit({
      byUserId: req.user.userId,
      byRole: 'ADMIN',
      action: 'USER_UPDATE',
      entity: 'User',
      entityId: id,
      diff: JSON.stringify(patch),
    });
    return updated;
  }

  @Post('users/:id/reset-2fa')
  @ApiOperation({ summary: 'Reset 2FA (Admin)' })
  async reset2FA(@Req() req: any, @Param('id') id: string) {
    this.ensureAdmin(req);
    const updated = await this.service.reset2FA(id);
    await this.service.audit({
      byUserId: req.user.userId,
      byRole: 'ADMIN',
      action: 'USER_RESET_2FA',
      entity: 'User',
      entityId: id,
    });
    return updated;
  }

  @Post('users/:id/reset-password')
  @ApiOperation({ summary: 'Resetovať heslo (Admin)' })
  async resetPassword(@Req() req: any, @Param('id') id: string) {
    this.ensureAdmin(req);
    const result = await this.service.resetPassword(id);
    await this.service.audit({
      byUserId: req.user.userId,
      byRole: 'ADMIN',
      action: 'USER_RESET_PASSWORD',
      entity: 'User',
      entityId: id,
    });
    return result;
  }

  @Delete('users/:id')
  @ApiOperation({ summary: 'Dočasne odstrániť používateľa (Admin)' })
  async deleteUser(@Req() req: any, @Param('id') id: string) {
    this.ensureAdmin(req);
    const res = await this.service.deleteUser(id, req.user.userId);
    await this.service.audit({
      byUserId: req.user.userId,
      byRole: 'ADMIN',
      action: 'USER_DELETE',
      entity: 'User',
      entityId: id,
      diff: JSON.stringify({ deleted: true }),
    });
    return res;
  }

  @Delete('offerings/:offeringId/slots/:slotId')
  @ApiOperation({ summary: 'Odstrániť časový slot z ponuky (Admin)' })
  async deleteSlot(
    @Req() req: any,
    @Param('offeringId') offeringId: string,
    @Param('slotId') slotId: string,
  ) {
    this.ensureAdmin(req);
    const res = await this.service.removeOfferingSlot(offeringId, slotId);
    await this.service.audit({
      byUserId: req.user.userId,
      byRole: 'ADMIN',
      action: 'OFFERING_SLOT_DELETE',
      entity: 'TimetableSlot',
      entityId: slotId,
      diff: JSON.stringify({ offeringId, slotId }),
    });
    return res;
  }

  // ==== Audit ====
  @Get('audit')
  @ApiOperation({ summary: 'Audit log – pre ADMIN' })
  async audit(@Req() req: any) {
    this.ensureAdmin(req);
    return this.service.listAudit();
  }

  // ==== Department Admins ====
  @Get('department-admins')
  @ApiOperation({ summary: 'Zoznam katedrových adminov' })
  async listDepAdmins(@Req() req: any) { this.ensureAdmin(req); return this.service.listDepartmentAdmins(); }

  @Post('department-admins')
  @ApiOperation({ summary: 'Vytvoriť Department Admina a priradiť katedru' })
  async createDepAdmin(@Req() req: any, @Body() body: { email?: string; firstName?: string; lastName?: string; departmentId: string }) {
    this.ensureAdmin(req);
    const res = await this.service.createDepartmentAdmin(body);
    await this.service.audit({
      byUserId: req.user.userId,
      byRole: 'ADMIN',
      action: 'DEPT_ADMIN_CREATE',
      entity: 'User',
      entityId: res!.user.id,
      diff: JSON.stringify({ departmentId: body.departmentId })
    });
    return res;
  }

  @Patch('department-admins/:userId')
  @ApiOperation({ summary: 'Zmeniť/Priradiť katedru Department Adminovi' })
  async assignDepAdmin(@Req() req: any, @Param('userId') userId: string, @Body() body: { departmentId: string }) {
    this.ensureAdmin(req);
    const res = await this.service.assignDepartmentToAdmin(userId, body.departmentId);
    await this.service.audit({
      byUserId: req.user.userId,
      byRole: 'ADMIN',
      action: 'DEPT_ADMIN_ASSIGN',
      entity: 'DepartmentAdmin',
      entityId: userId,
      diff: JSON.stringify({ departmentId: body.departmentId }),
    });
    return res;
  }
}
