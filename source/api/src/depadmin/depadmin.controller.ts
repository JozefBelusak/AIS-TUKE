import { Body, Controller, Get, Post, Query, Req, UseGuards, ForbiddenException, BadRequestException } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { DepAdminService } from './depadmin.service';

@ApiTags('depadmin')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('depadmin')
export class DepAdminController {
  constructor(private svc: DepAdminService) {}

  private async resolveDepartmentId(req: any, explicit?: string): Promise<string> {
    const role = req.user?.role;
    if (role === 'DEPT_ADMIN') {
      const d = await this.svc.getDeptForUser(req.user.userId);
      return d.id;
    }
    if (role === 'ADMIN') {
      if (!explicit) throw new BadRequestException('departmentId required for ADMIN');
      return explicit;
    }
    throw new ForbiddenException('Only DeptAdmin/Admin');
  }

  @Get('taxonomy')
  @ApiOperation({ summary: 'Katedrová taxonómia (len vlastná katedra)' })
  @ApiQuery({ name: 'departmentId', required: false })
  async taxonomy(@Req() req: any, @Query('departmentId') departmentId?: string) {
    const deptId = await this.resolveDepartmentId(req, departmentId);
    return this.svc.taxonomyByDeptId(deptId);
  }

  @Get('teachers')
  @ApiOperation({ summary: 'Učitelia katedry (len vlastná katedra)' })
  @ApiQuery({ name: 'departmentId', required: false })
  async teachers(@Req() req: any, @Query('departmentId') departmentId?: string) {
    const deptId = await this.resolveDepartmentId(req, departmentId);
    return this.svc.listTeachersByDepartment(deptId);
  }

  @Post('teachers')
  @ApiOperation({ summary: 'Vytvoriť učiteľa v katedre' })
  async createTeacher(@Req() req: any, @Body() body: { email: string; firstName?: string; lastName?: string }) {
    const deptId = await this.resolveDepartmentId(req);
    return this.svc.createTeacherInDepartment(deptId, body);
  }

  @Get('students')
  @ApiOperation({ summary: 'Študenti programov v katedre' })
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'departmentId', required: false })
  async students(@Req() req: any, @Query('q') q?: string, @Query('departmentId') departmentId?: string) {
    const deptId = await this.resolveDepartmentId(req, departmentId);
    return this.svc.listStudentsByDepartment(deptId, q);
  }

  @Post('students')
  @ApiOperation({ summary: 'Vytvoriť študenta v programe katedry' })
  async createStudent(@Req() req: any, @Body() body: { email: string; firstName: string; lastName: string; year: number; programId: string }) {
    const deptId = await this.resolveDepartmentId(req);
    return this.svc.createStudentInDepartment(deptId, body);
  }
}

