// pôvodne: import { Enrollment, ExamRegistration, ExamTerm, Grade, Offering, Term } from './types';
import type { Enrollment, ExamRegistration, ExamTerm, Grade, Offering, Term } from './types';

export const mockTerm: Term = { id: 't1', year: 2025, season: 'Zimný semester', isActive: true };

export function mockOfferings(): Offering[] {
  return [{
    id: 'of1',
    courseId: 'c1',
    termId: 't1',
    capacity: 100,
    groupLabel: 'P1',
    course: { id: 'c1', code: 'FEI-PSI-101', name: 'Pokročilé softvérové inžinierstvo', credits: 6, guarantor: 'KPI' },
    term: mockTerm,
    slots: [{ id: 's1', weekday: 'MON', startsAt: '08:00', endsAt: '09:40', room: 'PK6', slotType: 'LECTURE' }],
    _count: { enrollments: 42 },
  }];
}

export function mockEnrollments(studentId: string): Enrollment[] {
  const [off] = mockOfferings();
  return [{ id: 'en1', offeringId: off.id, studentId, createdAt: new Date().toISOString(), offering: off }];
}

export function mockExamTerms(offeringId?: string): ExamTerm[] {
  const base = { offeringId: offeringId || 'of1' };
  return [
    { id: 'et1', ...base, date: '2025-01-20 09:00', room: 'A-101', capacity: 30, _count: { registrations: 12 } },
    { id: 'et2', ...base, date: '2025-01-27 13:00', room: 'A-202', capacity: 30, _count: { registrations: 5 } },
  ];
}

export function mockExamRegs(studentId: string): ExamRegistration[] {
  const [t1] = mockExamTerms();
  return [{ id: 'er1', examTermId: t1.id, studentId, examTerm: t1 }];
}

export function mockGrades(studentId: string): Grade[] {
  const [off] = mockOfferings();
  return [{ id: 'g1', offeringId: off.id, value: 'A', date: '2025-02-10', offering: off }];
}

// --- Akademické info / profil ---
export function mockMe() {
  return {
    id: 'u-student-1',
    firstName: 'AI',
    lastName: 'Študent',
    role: 'STUDENT',
    program: 'Informatika (Bc.)',
    creditsEarned: 120,
    creditsLimit: 40,
  };
}

// už máš mockTerm, len pripomínam export
// export const mockTerm: Term = { id:'t1', year:2025, season:'ZS', isActive:true };

// --- Ubytovanie ---
export type Dorm = { id: string; name: string; address: string; };
export function mockDorms(): Dorm[] {
  return [
    { id: 'd1', name: 'Jedlíkova 9', address: 'Jedlíkova 9, KE' },
    { id: 'd2', name: 'Boženy Němcovej 1', address: 'Boženy Němcovej 1, KE' },
    { id: 'd3', name: 'Omeinova 1', address: 'Omeinova 1, KE' },
  ];
}
export type HousingApplication = {
  id: string; createdAt: string; preferredDormId: string; status: 'PENDING'|'APPROVED'|'REJECTED';
};
export function mockHousingHistory(): HousingApplication[] {
  return [
    { id: 'ha1', createdAt: '2023-06-15', preferredDormId: 'd1', status: 'APPROVED' },
    { id: 'ha2', createdAt: '2024-06-12', preferredDormId: 'd2', status: 'REJECTED' },
  ];
}

// --- Zápis na štúdium (len mock vypínač) ---
export function mockStudyEnrollmentState(){
  return {
    isOpen: true, // otvorené obdobie zápisu
    feeDue: 0,    // poplatok
    note: 'Zápis je otvorený do 30.9.2025',
  };
}

// --- Moje predmety (štúdium) ---
export function mockMyCourses(){
  // použijeme mockOfferings a z nich vyrobíme "moje predmety"
  const offs = mockOfferings();
  return offs.slice(0,3).map(o => ({
    code: o.course.code,
    name: o.course.name,
    credits: o.course.credits,
    teachers: ['doc. Príklad', 'Ing. Demo'],
    term: `${o.term.year} ${o.term.season}`,
  }));
}

// --- Záverečná práca ---
export type ThesisTopic = { id:string; title:string; supervisor:string; capacity:number; taken:number; };
export function mockThesisTopics(): ThesisTopic[] {
  return [
    { id:'th1', title:'Analýza výkonu AIS mini', supervisor:'doc. Príklad', capacity:1, taken:0 },
    { id:'th2', title:'Frontend pre rozvrh s optimalizáciou', supervisor:'Ing. UI', capacity:2, taken:1 },
    { id:'th3', title:'Návrh DB pre skúšky', supervisor:'Mgr. DB', capacity:1, taken:1 },
  ];
}

// --- Tlačové zostavy ---
export function mockReports(){
  return [
    { id:'r1', name:'Potvrdenie o návšteve školy', format:'PDF' },
    { id:'r2', name:'Výpis hodnotení', format:'PDF' },
    { id:'r3', name:'Potvrdenie o ubytovaní', format:'PDF' },
  ];
}
