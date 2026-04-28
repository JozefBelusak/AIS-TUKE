import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards, NotFoundException, ForbiddenException, BadRequestException, UploadedFile, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { PrismaService } from '../prisma/prisma.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { join } from 'path';
import { promises as fs } from 'fs';
import type { Express } from 'express';

@ApiTags('students')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('students')
export class StudentProfileController {
  constructor(private prisma: PrismaService) {}
  private readonly uploadRoot = join(__dirname, '..', '..', 'uploads');
  private readonly photoDir = join(this.uploadRoot, 'profile');
  private resolvePhotoPath(photoUrl?: string | null) {
    if (!photoUrl || !photoUrl.startsWith('/uploads/')) return null;
    const relative = photoUrl.replace('/uploads/', '');
    return join(this.uploadRoot, relative);
  }

  @Get('me')
  @ApiOperation({ summary: 'Profil študenta pre topbar (program, ročník)' })
  async me(@Req() req: any) {
    if (req.user?.role !== 'STUDENT') throw new ForbiddenException('Only students');
    const userId = req.user.userId as string;
    const s = await this.prisma.student.findUnique({ where: { userId } });
    if (!s) throw new NotFoundException('Student profile not found');
    // startDate: earliest of enrollment/studyEnrollment/user.createdAt
    const [firstEn, firstSE, user] = await Promise.all([
      this.prisma.enrollment.findFirst({ where: { studentId: userId }, orderBy: { createdAt: 'asc' }, select: { createdAt: true } }),
      this.prisma.studyEnrollment.findFirst({ where: { studentId: userId }, orderBy: { createdAt: 'asc' }, select: { createdAt: true } }),
      this.prisma.user.findUnique({ where: { id: userId }, select: { createdAt: true } }),
    ]);
    const dates = [firstEn?.createdAt, firstSE?.createdAt, user?.createdAt].filter(Boolean) as Date[];
    const startDate = dates.length ? new Date(Math.min(...dates.map(d=>d.getTime()))) : null;
    const endDate: Date | null = null;

    // weighted GPA (based on existing Grade records)
    const grades = await this.prisma.grade.findMany({
      where: { studentId: userId },
      include: { offering: { include: { course: true } } },
    });
    let sumWeights = 0;
    let sumCredits = 0;
    const map: Record<string, number> = { A: 1.0, B: 1.5, C: 2.0, D: 2.5, E: 3.0, Fx: 4.0, F: 4.0 };
    for (const g of grades) {
      const cr = g.offering?.course?.credits ?? 0;
      const v = map[g.grade as keyof typeof map];
      if (typeof v === 'number' && cr > 0) {
        sumCredits += cr;
        sumWeights += v * cr;
      }
    }
    const weightedGPA = sumCredits > 0 ? Number((sumWeights / sumCredits).toFixed(2)) : null;
    const creditsClosed = sumCredits;

  return {
    program: s.program,
    year: s.year,
    startDate: startDate ? startDate.toISOString() : null,
    endDate: endDate,
    weightedGPA,
    weightedGPAClosed: weightedGPA,
    creditsClosed,
  };
}

  @Get('me/curriculum')
  @ApiOperation({ summary: 'Kurikum pre môj program v zadanom semestri (courseId zoznam)' })
  async myCurriculum(@Req() req: any) {
    if (req.user?.role !== 'STUDENT') throw new ForbiddenException('Only students');
    const userId = req.user.userId as string;
    const termId = (req.query?.termId as string) || null;
    const term = termId ? await this.prisma.term.findUnique({ where: { id: termId } }) : await this.prisma.term.findFirst({ where: { isActive: true } });
    const student = await this.prisma.student.findUnique({ where: { userId }, select: { programId: true, year: true } });
    if (!student?.programId || !term) return { courses: [] as string[] };
    const entries = await this.prisma.curriculumEntry.findMany({ where: { programId: student.programId, year: student.year, semester: term.season } });
    return { courses: entries.map(e => e.courseId) };
  }

  @Get('profile')
  @ApiOperation({ summary: 'Detailný študentský profil' })
  async profile(@Req() req: any) {
    if (req.user?.role !== 'STUDENT') throw new ForbiddenException('Only students');
    const userId = req.user.userId as string;
    const student = await this.prisma.student.findUnique({
      where: { userId },
      include: {
        user: true,
        profile: true,
      },
    });
    if (!student) throw new NotFoundException('Student profile not found');
    return {
      user: {
        firstName: student.user.firstName,
        lastName: student.user.lastName,
        email: student.user.email,
      },
      profile: student.profile ?? {},
    };
  }

  @Patch('profile')
  async updateProfile(@Req() req: any, @Body() body: any) {
    if (req.user?.role !== 'STUDENT') throw new ForbiddenException('Only students');
    const studentId = req.user.userId as string;
    await this.prisma.studentProfile.upsert({
      where: { studentId },
      update: body,
      create: { studentId, ...body },
    });
    return { ok: true };
  }

  @Post('profile/photo')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 500 * 1024 },
      fileFilter: (_req, file, cb) => {
        const allowed = ['image/png', 'image/jpeg'];
        if (allowed.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new BadRequestException('Podporované sú len JPG alebo PNG súbory'), false);
        }
      },
    }),
  )
  async uploadPhoto(@Req() req: any, @UploadedFile() file?: Express.Multer.File) {
    if (req.user?.role !== 'STUDENT') throw new ForbiddenException('Only students');
    if (!file) throw new BadRequestException('Chýba súbor');
    const current = await this.prisma.studentProfile.findUnique({
      where: { studentId: req.user.userId },
      select: { photoUrl: true },
    });
    await fs.mkdir(this.photoDir, { recursive: true });
    const ext = file.mimetype === 'image/png' ? '.png' : '.jpg';
    const fileName = `${req.user.userId}-${Date.now()}${ext}`;
    const target = join(this.photoDir, fileName);
    await fs.writeFile(target, file.buffer);

    const relativeUrl = `/uploads/profile/${fileName}`;
    const profile = await this.prisma.studentProfile.upsert({
      where: { studentId: req.user.userId },
      update: { photoUrl: relativeUrl },
      create: { studentId: req.user.userId, photoUrl: relativeUrl },
      select: { photoUrl: true },
    });
    const prevPath = this.resolvePhotoPath(current?.photoUrl);
    if (prevPath) {
      try {
        await fs.unlink(prevPath);
      } catch (_) {
        // ignored
      }
    }
    return profile;
  }

  @Get('bank-accounts')
  async listBankAccounts(@Req() req: any) {
    if (req.user?.role !== 'STUDENT') throw new ForbiddenException('Only students');
    return this.prisma.studentBankAccount.findMany({
      where: { studentId: req.user.userId },
      orderBy: [{ validFrom: 'desc' }],
    });
  }

  @Post('bank-accounts')
  async createBankAccount(@Req() req: any, @Body() body: any) {
    if (req.user?.role !== 'STUDENT') throw new ForbiddenException('Only students');
    return this.prisma.studentBankAccount.create({
      data: {
        studentId: req.user.userId,
        owner: body.owner,
        bank: body.bank,
        account: body.account,
        validFrom: body.validFrom ? new Date(body.validFrom) : new Date(),
      },
    });
  }

  @Patch('bank-accounts/:id')
  async updateBankAccount(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    if (req.user?.role !== 'STUDENT') throw new ForbiddenException('Only students');
    const existing = await this.prisma.studentBankAccount.findUnique({ where: { id } });
    if (!existing || existing.studentId !== req.user.userId) {
      throw new ForbiddenException('Not found');
    }
    return this.prisma.studentBankAccount.update({
      where: { id },
      data: {
        owner: body.owner ?? existing.owner,
        bank: body.bank ?? existing.bank,
        account: body.account ?? existing.account,
        validFrom: body.validFrom ? new Date(body.validFrom) : existing.validFrom,
      },
    });
  }

  @Delete('bank-accounts/:id')
  async deleteBankAccount(@Req() req: any, @Param('id') id: string) {
    if (req.user?.role !== 'STUDENT') throw new ForbiddenException('Only students');
    const existing = await this.prisma.studentBankAccount.findUnique({ where: { id } });
    if (!existing || existing.studentId !== req.user.userId) {
      throw new ForbiddenException('Not found');
    }
    await this.prisma.studentBankAccount.delete({ where: { id } });
    return { ok: true };
  }
}
