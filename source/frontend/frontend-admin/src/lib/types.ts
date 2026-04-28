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
  course: Course;
  term: Term;
  slots: Slot[];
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
