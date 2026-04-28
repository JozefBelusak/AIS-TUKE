import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StudyOfficeService } from '../studyoffice/studyoffice.service';

@Injectable()
export class StudyService {
  constructor(private prisma: PrismaService, private studyOffice: StudyOfficeService) {}

  private async resolveTerm(termId?: string | null) {
    if (termId) {
      const existing = await this.prisma.term.findUnique({ where: { id: termId } });
      if (!existing) throw new NotFoundException('Term not found');
      return existing;
    }
    const active = await this.prisma.term.findFirst({ where: { isActive: true } });
    if (!active) throw new NotFoundException('Aktívny semester nie je definovaný.');
    return active;
  }

  async overview(studentId: string, termId?: string | null) {
    const term = await this.resolveTerm(termId ?? null);
    const [subjectOpen, courseOpen, studyOpen] = await Promise.all([
      this.studyOffice.checkWindow('SUBJECT_SELECTION', term.id),
      this.studyOffice.checkWindow('COURSE_ENROLLMENT', term.id),
      this.studyOffice.checkWindow('STUDY_ENROLLMENT', term.id),
    ]);

    const academicTerms = await this.prisma.term.findMany({
      where: { year: term.year },
      select: { id: true, season: true },
    });
    const termIds = academicTerms.map(t => t.id);
    const seasonByTerm = new Map(academicTerms.map(t => [t.id, t.season]));

    const [selections, enrolls] = await Promise.all([
      this.prisma.subjectSelection.findMany({
        where: { studentId, termId: { in: termIds } },
        include: { course: true, term: true },
      }),
      this.prisma.enrollment.findMany({
        where: { studentId, offering: { termId: { in: termIds } } },
        include: { offering: { include: { course: true, term: true } } },
      }),
    ]);
    const enrollByCourse = new Map<string, typeof enrolls[number]>();
    for (const entry of enrolls) {
      enrollByCourse.set(entry.offering.courseId, entry);
    }
    type Summary = {
      id: string;
      courseId: string;
      code: string;
      name: string;
      credits: number;
      season: string;
      inTimetable: boolean;
    };
    const summaries: Summary[] = [];
    const processed = new Set<string>();
    for (const sel of selections) {
      const enrolled = enrollByCourse.get(sel.courseId);
      processed.add(sel.courseId);
      const season =
        enrolled?.offering.term.season ??
        sel.term?.season ??
        seasonByTerm.get(sel.termId) ??
        term.season;
      summaries.push({
        id: enrolled?.id ?? 'sel-' + sel.id,
        courseId: sel.courseId,
        code: sel.course.code,
        name: sel.course.name,
        credits: sel.course.credits,
        season,
        inTimetable: !!enrolled,
      });
    }
    for (const enrollment of enrolls) {
      if (processed.has(enrollment.offering.courseId)) continue;
      summaries.push({
        id: enrollment.id,
        courseId: enrollment.offering.courseId,
        code: enrollment.offering.course.code,
        name: enrollment.offering.course.name,
        credits: enrollment.offering.course.credits,
        season: enrollment.offering.term.season,
        inTimetable: true,
      });
    }
    const creditsYear = summaries.reduce((sum, entry) => sum + (entry.credits || 0), 0);
    const zsCredits = summaries
      .filter(entry => entry.season === 'ZS')
      .reduce((sum, entry) => sum + (entry.credits || 0), 0);
    const lsCredits = summaries
      .filter(entry => entry.season === 'LS')
      .reduce((sum, entry) => sum + (entry.credits || 0), 0);

    // fee decisions (generated after submit only)
    const decisions = await this.prisma.feeDecision.findMany({
      where: { studentId, termId: term.id },
      orderBy: { decisionDate: 'desc' },
    });

    return {
      windows: {
        subjectSelectionOpen: subjectOpen,
        courseEnrollmentOpen: courseOpen,
        studyEnrollmentOpen: studyOpen,
      },
      selectionsCount: selections.length,
      credits: { year: creditsYear, zs: zsCredits, ls: lsCredits },
      decisions,
      enrollments: summaries,
    };
  }

  async submit(studentId: string) {
    const term = await this.resolveTerm(null);
    const studyOpen = await this.studyOffice.checkWindow('STUDY_ENROLLMENT', term.id);
    if (!studyOpen) throw new BadRequestException('Online zápis na štúdium nie je otvorený.');
    // block double submit in this term
    const already = await this.prisma.studyEnrollment.findUnique({ where: { studentId_termId: { studentId, termId: term.id } } });
    if (already) throw new BadRequestException('Zápis na štúdium už bol odoslaný pre tento semester.');

    const selections = await this.prisma.subjectSelection.findMany({ where: { studentId, termId: term.id } });
    if (!selections.length) throw new BadRequestException('Najprv si zapíš predmety pre tento semester.');

    const enrolls = await this.prisma.enrollment.findMany({ where: { studentId, offering: { termId: term.id } }, include: { offering: { include: { course: true } } } });
    if (!enrolls.length) throw new BadRequestException('Nemáš žiadne predmety v rozvrhu pre tento semester.');

    const enrolledCourseIds = new Set(enrolls.map(e => e.offering.courseId));
    const missing = selections.filter(sel => !enrolledCourseIds.has(sel.courseId));
    if (missing.length) throw new BadRequestException('Niektoré zapísané predmety ešte nemáš v rozvrhu.');

    const total = enrolls.reduce((s,e)=> s + (e.offering.course.credits||0), 0);
    // create study enrollment snapshot
    const se = await this.prisma.studyEnrollment.create({ data: { studentId, termId: term.id, creditsTotal: total } });
    // auto-generate fee decision (demo values)
    await this.prisma.feeDecision.create({ data: {
      studentId,
      termId: term.id,
      decisionDate: new Date(),
      feeType: 'FEI_zápisné',
      dueDate: new Date(Date.now() + 14*24*3600*1000),
      amount: 0, // necháme 0 v demu; real by compute
      accountNumber: '7000151433/8180',
      iban: 'SK8281800000007000151433',
      vs: String(term?.year)+String(new Date().getTime()).slice(-4),
      ss: '26101',
      paidAmount: 0,
      installments: 0,
    }});
    return se;
  }

  async subjects(studentId: string, termId?: string | null) {
    const term = await this.resolveTerm(termId ?? null);
    const [student, windowOpen, selections] = await Promise.all([
      this.prisma.student.findUnique({ where: { userId: studentId }, select: { programId: true, year: true } }),
      this.studyOffice.checkWindow('SUBJECT_SELECTION', term.id),
      this.prisma.subjectSelection.findMany({ where: { studentId, termId: term.id } }),
    ]);
    if (!student?.programId) {
      return { term, windowOpen, entries: [] };
    }
    const entryList = await this.prisma.curriculumEntry.findMany({
      where: { programId: student.programId, year: student.year, semester: term.season },
      include: { course: true },
      orderBy: [{ course: { code: 'asc' } }],
    });
    const selectedIds = new Set(selections.map((s) => s.courseId));
    const entries = entryList.map((entry) => ({
      courseId: entry.courseId,
      code: entry.course.code,
      name: entry.course.name,
      credits: entry.course.credits,
      obligation: entry.obligation,
      selected: selectedIds.has(entry.courseId),
    }));
    return { term, windowOpen, entries, selectedCourseIds: Array.from(selectedIds) };
  }

  async selectSubject(studentId: string, courseId: string, termId?: string | null) {
    const term = await this.resolveTerm(termId ?? null);
    const windowOpen = await this.studyOffice.checkWindow('SUBJECT_SELECTION', term.id);
    if (!windowOpen) throw new BadRequestException('Zápis predmetov je momentálne uzavretý.');
    const student = await this.prisma.student.findUnique({ where: { userId: studentId }, select: { programId: true, year: true } });
    if (!student?.programId) throw new BadRequestException('Nemáš priradený študijný program.');
    const allowed = await this.prisma.curriculumEntry.findFirst({
      where: { programId: student.programId, courseId, year: student.year, semester: term.season },
    });
    if (!allowed) throw new BadRequestException('Predmet nepatrí do tvojho študijného plánu v tomto semestri.');
    await this.prisma.subjectSelection.upsert({
      where: { studentId_termId_courseId: { studentId, termId: term.id, courseId } },
      update: {},
      create: { studentId, termId: term.id, courseId },
    });
    return { ok: true };
  }

  async unselectSubject(studentId: string, courseId: string, termId?: string | null) {
    const term = await this.resolveTerm(termId ?? null);
    const windowOpen = await this.studyOffice.checkWindow('SUBJECT_SELECTION', term.id);
    if (!windowOpen) throw new BadRequestException('Zápis predmetov je momentálne uzavretý.');
    const enrollment = await this.prisma.enrollment.findFirst({
      where: { studentId, offering: { termId: term.id, courseId } },
      select: { id: true },
    });
    if (enrollment) throw new BadRequestException('Pred zrušením výberu najprv odhlás predmet z rozvrhu.');
    await this.prisma.subjectSelection.delete({
      where: { studentId_termId_courseId: { studentId, termId: term.id, courseId } },
    }).catch(() => {});
    return { ok: true };
  }
}
