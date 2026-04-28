// src/lib/types.ts
// POZN.: pri importe používaj type-only importy, napr.:
// import type { Offering, Enrollment } from '../lib/types';

export type Weekday  = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';
export type SlotType = 'LECTURE' | 'LAB' | 'SEMINAR';

export type Term = {
  id: string;
  year: number;
  season: string; // "ZS" | "LS"
  isActive: boolean;
};

export type Course = {
  id: string;
  code: string;
  name: string;
  credits: number;
  guarantor: string;
};

export type Slot = {
  id: string;
  weekday: Weekday;   // rozvrh používa tieto skratky
  startsAt: string;   // "HH:mm"
  endsAt: string;     // "HH:mm"
  room: string;
  slotType: SlotType; // LECTURE/LAB/SEMINAR
};

export type Offering = {
  id: string;
  courseId: string;
  termId: string;
  capacity: number;
  // v DB je default "", ale z API/mocks to môže prísť aj ako null/undefined
  groupLabel?: string | null;
  targetYear?: number | null;
  targetGroup?: string | null;
  course: Course;
  term: Term;
  slots: Slot[];
  teachers?: Array<{
    teacherId: string;
    teacher?: {
      dept?: string | null;
      user?: { firstName?: string | null; lastName?: string | null };
    };
  }>;
  _count?: { enrollments: number };
};

export type Enrollment = {
  id: string;
  offeringId: string;
  studentId: string;
  createdAt?: string;       // ISO string
  offering?: Offering;      // backend môže poslať aj bez relation, preto optional
};

export type ExamTerm = {
  id: string;
  offeringId: string;
  date: string;             // ISO string (DateTime v DB)
  room: string | null;      // v schéme je room voliteľná
  capacity: number;
  offering?: Offering;      // <-- pridaj toto
  _count?: { registrations: number };
};

export type ExamRegistration = {
  id: string;
  examTermId: string;
  studentId: string;
  createdAt?: string;       // ISO string
  examTerm: ExamTerm;
};

export type Grade = {
  id: string;
  offeringId: string;
  value: string;            // napr. "A"..."Fx"
  date: string;             // ISO string
  offering?: Offering;
};

export type ThesisTopic = {
  id: string;
  title: string;
  description?: string | null;
  goals?: string | null;
  department?: string | null;
  status: string;
  capacity: number;
  supervisorId: string;
  supervisorName?: string;
  decisionNote?: string | null;
  _count?: { applications: number };
  createdAt?: string;
  updatedAt?: string;
  supervisor?: { firstName?: string; lastName?: string; email?: string };
  applications?: ThesisApplication[];
};

export type ThesisApplication = {
  id: string;
  topicId: string;
  studentId: string;
  status: string;
  note?: string | null;
  createdAt?: string;
  topic?: ThesisTopic;
  student?: { user?: { firstName?: string; lastName?: string; email?: string } };
};

export type StudentProfileDetail = {
  user: { firstName?: string; lastName?: string; email?: string };
  profile: { [key: string]: any };
};

export type SurveyQuestion = {
  id: string;
  prompt: string;
  type: 'rating' | 'yes_no' | 'choice' | 'multi' | 'text';
  required: boolean;
  order?: number;
  config?: {
    min?: number;
    max?: number;
    options?: string[];
  };
};

export type Survey = {
  id: string;
  title: string;
  description?: string | null;
  createdAt: string;
  closesAt?: string | null;
  departmentId?: string | null;
  responseCount?: number;
  submittedAt?: string | null;
  comment?: string | null;
  questions: SurveyQuestion[];
  answers?: Record<string, number | boolean | string | string[]>;
};

export type Announcement = {
  id: string;
  title: string;
  message: string;
  severity: 'INFO' | 'WARN' | 'ALERT';
  active: boolean;
  createdAt: string;
};
