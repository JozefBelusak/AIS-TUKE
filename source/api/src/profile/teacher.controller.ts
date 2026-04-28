import { Controller, Get, Req, UseGuards, NotFoundException, ForbiddenException } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('teachers')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('teachers')
export class TeacherProfileController {
  constructor(private prisma: PrismaService) {}

  @Get('me')
  @ApiOperation({ summary: 'Profil učiteľa pre topbar (katedra/dept)' })
  async me(@Req() req: any) {
    if (req.user?.role !== 'TEACHER') throw new ForbiddenException('Only teachers');
    const t = await this.prisma.teacher.findUnique({ where: { userId: req.user.userId } });
    if (!t) throw new NotFoundException('Teacher profile not found');
    return { dept: t.dept };
  }
}

