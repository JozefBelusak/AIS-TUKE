import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';

@Injectable()
export class SurveyService {
  constructor(private prisma: PrismaService) {}

  private async getDeptAdmin(userId: string) {
    const admin = await this.prisma.departmentAdmin.findUnique({ where: { userId } });
    if (!admin) throw new ForbiddenException('Len katedrový admin môže vykonať túto akciu.');
    return admin;
  }

  async createForDeptAdmin(
    userId: string,
    payload: {
      title: string;
      description?: string;
      closesAt?: string | null;
      questions: Array<{
        prompt: string;
        type: string;
        required?: boolean;
        min?: number;
        max?: number;
        options?: string[];
      }>;
    },
  ) {
    if (!payload.title?.trim()) throw new BadRequestException('Názov je povinný.');
    if (!Array.isArray(payload.questions) || payload.questions.length === 0) {
      throw new BadRequestException('Pridaj aspoň jednu otázku.');
    }
    const admin = await this.getDeptAdmin(userId);
    const normalizedQuestions = payload.questions.map((question, index) => this.normalizeQuestion(question, index));
    return this.prisma.$transaction(async (tx) => {
      const survey = await tx.survey.create({
        data: {
          title: payload.title.trim(),
          description: payload.description?.trim() || null,
          closesAt: payload.closesAt ? new Date(payload.closesAt) : null,
          departmentId: admin.departmentId,
          createdById: userId,
        },
      });
      await Promise.all(
        normalizedQuestions.map((q) =>
          tx.surveyQuestion.create({
            data: {
              surveyId: survey.id,
              prompt: q.prompt,
              type: q.type,
              required: q.required,
              order: q.order,
              config: q.config ? JSON.stringify(q.config) : null,
            },
          }),
        ),
      );
      return survey;
    });
  }

  async listManaged(userId: string) {
    const admin = await this.getDeptAdmin(userId);
    return this.prisma.survey.findMany({
      where: { departmentId: admin.departmentId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { submissions: true, questions: true } },
      },
    });
  }

  async listForStudent(studentId: string) {
    const student = await this.prisma.student.findUnique({
      where: { userId: studentId },
      include: { studyProgram: true },
    });
    if (!student) throw new ForbiddenException('Len študenti majú prístup k anketám.');
    const deptFilters = student.studyProgram?.departmentId
      ? [{ departmentId: null }, { departmentId: student.studyProgram.departmentId }]
      : [{ departmentId: null }];
    const now = new Date();
    const surveys = await this.prisma.survey.findMany({
      where: {
        AND: [
          { OR: deptFilters },
          { OR: [{ closesAt: null }, { closesAt: { gt: now } }] },
        ],
      },
      orderBy: { createdAt: 'desc' },
      include: {
        questions: { orderBy: { order: 'asc' } },
        submissions: { where: { studentId }, select: { createdAt: true, comment: true } },
        answers: { where: { studentId }, select: { questionId: true, value: true } },
        _count: { select: { submissions: true } },
      },
    });
    return surveys.map((s) => ({
      id: s.id,
      title: s.title,
      description: s.description,
      createdAt: s.createdAt,
      closesAt: s.closesAt,
      departmentId: s.departmentId,
      responseCount: s._count.submissions,
      submittedAt: s.submissions[0]?.createdAt ?? null,
      comment: s.submissions[0]?.comment ?? null,
      questions: s.questions.map((q) => ({
        id: q.id,
        prompt: q.prompt,
        type: q.type,
        required: q.required,
        order: q.order,
        config: q.config ? this.safeParse(q.config) : undefined,
      })),
      answers: s.answers.reduce<Record<string, any>>((acc, ans) => {
        acc[ans.questionId] = this.safeParse(ans.value);
        return acc;
      }, {}),
    }));
  }

  async respond(
    surveyId: string,
    studentId: string,
    payload: { answers: Array<{ questionId: string; value: any }>; comment?: string },
  ) {
    const survey = await this.prisma.survey.findUnique({
      where: { id: surveyId },
      include: { questions: true },
    });
    if (!survey) throw new NotFoundException('Anketa neexistuje.');
    if (survey.closesAt && survey.closesAt < new Date()) {
      throw new BadRequestException('Anketa je uzavretá.');
    }
    const student = await this.prisma.student.findUnique({
      where: { userId: studentId },
      include: { studyProgram: true },
    });
    if (!student) throw new ForbiddenException('Len študenti môžu odpovedať.');
    const studentDept = student.studyProgram?.departmentId;
    if (survey.departmentId && studentDept && survey.departmentId !== studentDept) {
      throw new ForbiddenException('Táto anketa nepatrí pod tvoju katedru.');
    }
    if (!Array.isArray(payload.answers) || payload.answers.length === 0) {
      throw new BadRequestException('Vyplň odpovede na otázky.');
    }
    const answersMap = new Map(payload.answers.map((a) => [a.questionId, a.value]));
    const toSave: { questionId: string; value: string }[] = [];
    const toDelete: string[] = [];
    for (const question of survey.questions) {
      const raw = answersMap.get(question.id);
      if (raw === undefined || raw === null || raw === '') {
        if (question.required) {
          throw new BadRequestException(`Otázka "${question.prompt}" je povinná.`);
        } else {
          toDelete.push(question.id);
          continue;
        }
      }
      const normalized = this.validateAnswer({ type: question.type, config: question.config ? this.safeParse(question.config) : {} }, raw);
      toSave.push({ questionId: question.id, value: JSON.stringify(normalized) });
    }
    await this.prisma.$transaction([
      ...toSave.map((entry) =>
        this.prisma.surveyAnswer.upsert({
          where: { questionId_studentId: { questionId: entry.questionId, studentId } },
          update: { value: entry.value },
          create: { surveyId, questionId: entry.questionId, studentId, value: entry.value },
        }),
      ),
      this.prisma.surveySubmission.upsert({
        where: { surveyId_studentId: { surveyId, studentId } },
        update: { comment: payload.comment?.trim() || null },
        create: { surveyId, studentId, comment: payload.comment?.trim() || null },
      }),
      ...(toDelete.length
        ? [
            this.prisma.surveyAnswer.deleteMany({
              where: { studentId, questionId: { in: toDelete } },
            }),
          ]
        : []),
    ]);
    return { ok: true };
  }

  private normalizeQuestion(
    question: {
      prompt: string;
      type: string;
      required?: boolean;
      min?: number;
      max?: number;
      options?: string[];
    },
    order: number,
  ) {
    const prompt = question.prompt?.trim();
    if (!prompt) throw new BadRequestException('Otázka musí mať text.');
    const allowed = ['rating', 'yes_no', 'choice', 'multi', 'text'];
    if (!allowed.includes(question.type)) {
      throw new BadRequestException('Neznámy typ otázky.');
    }
    const config: Record<string, any> = {};
    if (question.type === 'rating') {
      const min = Number.isInteger(question.min) ? Number(question.min) : 1;
      const max = Number.isInteger(question.max) ? Number(question.max) : 5;
      if (min >= max) throw new BadRequestException('Rating musí mať min < max.');
      config.min = min;
      config.max = max;
    }
    if (['choice', 'multi'].includes(question.type)) {
      const opts = (question.options ?? []).map((opt) => opt.trim()).filter(Boolean);
      if (opts.length < 2) throw new BadRequestException('Výberová otázka potrebuje aspoň 2 možnosti.');
      config.options = opts;
    }
    return {
      prompt,
      type: question.type,
      required: question.required !== false,
      order,
      config,
    };
  }

  private validateAnswer(question: { type: string; config?: Record<string, any> | null }, raw: any): any {
    const config = question.config || {};
    switch (question.type) {
      case 'rating': {
        const value = Number(raw);
        const min = typeof config.min === 'number' ? config.min : 1;
        const max = typeof config.max === 'number' ? config.max : 5;
        if (!Number.isFinite(value) || value < min || value > max) {
          throw new BadRequestException(`Hodnota musí byť medzi ${min}-${max}.`);
        }
        return value;
      }
      case 'yes_no': {
        if (typeof raw === 'boolean') return raw;
        if (raw === 'true') return true;
        if (raw === 'false') return false;
        throw new BadRequestException('Vyber áno alebo nie.');
      }
      case 'choice': {
        const options: string[] = Array.isArray(config.options) ? config.options : [];
        if (!options.includes(raw)) throw new BadRequestException('Neplatná možnosť.');
        return raw;
      }
      case 'multi': {
        const options: string[] = Array.isArray(config.options) ? config.options : [];
        const arr = Array.isArray(raw) ? raw : [raw];
        const picked = Array.from(new Set(arr)).filter((val) => options.includes(val));
        if (!picked.length) throw new BadRequestException('Vyber aspoň jednu možnosť.');
        return picked;
      }
      case 'text': {
        return (raw ?? '').toString();
      }
      default:
        throw new BadRequestException('Neznámy typ otázky.');
    }
  }

  private safeParse(input: string | null): any {
    if (!input) return undefined;
    try {
      return JSON.parse(input);
    } catch {
      return undefined;
    }
  }

  async responsesForAdmin(userId: string, surveyId: string) {
    const admin = await this.getDeptAdmin(userId);
    const survey = await this.prisma.survey.findFirst({
      where: { id: surveyId, departmentId: admin.departmentId },
      include: {
        questions: { orderBy: { order: 'asc' } },
        submissions: {
          orderBy: { createdAt: 'asc' },
          include: { student: { select: { firstName: true, lastName: true, email: true } } },
        },
        answers: true,
      },
    });
    if (!survey) throw new NotFoundException('Anketa neexistuje alebo nepatrí pod vašu katedru.');
    const answerMap = new Map<string, Record<string, any>>();
    survey.answers.forEach((answer) => {
      const studentAnswers = answerMap.get(answer.studentId) || {};
      studentAnswers[answer.questionId] = this.safeParse(answer.value);
      answerMap.set(answer.studentId, studentAnswers);
    });
    return {
      title: survey.title,
      questions: survey.questions.map((q) => ({
        id: q.id,
        prompt: q.prompt,
        type: q.type,
      })),
      rows: survey.submissions.map((sub) => {
        const name = [sub.student?.firstName, sub.student?.lastName].filter(Boolean).join(' ').trim();
        return {
          studentId: sub.studentId,
          studentName: name || '—',
          email: sub.student?.email ?? '—',
          submittedAt: sub.createdAt,
          comment: sub.comment ?? '',
          answers: answerMap.get(sub.studentId) ?? {},
        };
      }),
    };
  }
}
