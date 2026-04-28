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
    teachers: [{
      teacherId: 't1',
      teacher: { user: { firstName: 'Ján', lastName: 'Učiteľ' } },
    }],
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

// --- Admin: Používatelia ---
export type AdminUser = {
  id: string; email: string; firstName?: string; lastName?: string;
  role: 'STUDENT'|'TEACHER'|'ADMIN'; status: 'ACTIVE'|'BLOCKED'; twoFAEnabled?: boolean;
  createdAt: string; lastLoginAt?: string;
};
export function mockAdminUsers(): AdminUser[] {
  return [
    { id:'u1', email:'student@ais.tuke.sk', firstName:'AI', lastName:'Študent', role:'STUDENT', status:'ACTIVE', twoFAEnabled:false, createdAt:'2024-09-01T10:00:00Z', lastLoginAt:new Date().toISOString() },
    { id:'u2', email:'teacher1@ais.tuke.sk', firstName:'Ján', lastName:'Učiteľ', role:'TEACHER', status:'ACTIVE', twoFAEnabled:true, createdAt:'2023-09-01T10:00:00Z', lastLoginAt:'2025-01-10T08:10:00Z' },
    { id:'u3', email:'admin@ais.tuke.sk', firstName:'Správca', lastName:'Systému', role:'ADMIN', status:'ACTIVE', twoFAEnabled:true, createdAt:'2022-01-01T00:00:00Z', lastLoginAt:'2025-01-20T12:00:00Z' },
    { id:'u4', email:'blocked@ais.tuke.sk', firstName:'Blokovaný', lastName:'User', role:'STUDENT', status:'BLOCKED', twoFAEnabled:false, createdAt:'2024-01-15T09:00:00Z' },
  ];
}

// --- Admin: Audit ---
export type AuditEvent = {
  id:string; timestamp:string; userId:string; userEmail:string;
  role:'STUDENT'|'TEACHER'|'STUDYOFFICE'|'ADMIN'|'SYSTEM'; action:string; entity:string; entityId:string; diff?: string;
};
export function mockAuditEvents(): AuditEvent[] {
  const now = Date.now();
  return [
    { id:'a1', timestamp: new Date(now-1000*60*5).toISOString(), userId:'u3', userEmail:'admin@ais.tuke.sk', role:'ADMIN', action:'USER_CREATE', entity:'User', entityId:'u5', diff: '{"email":"new@ais.tuke.sk","role":"STUDENT"}' },
    { id:'a2', timestamp: new Date(now-1000*60*30).toISOString(), userId:'u2', userEmail:'teacher1@ais.tuke.sk', role:'TEACHER', action:'GRADE_UPDATE', entity:'Grade', entityId:'g123', diff: '{"value":"B"→"A"}' },
    { id:'a3', timestamp: new Date(now-1000*60*60).toISOString(), userId:'u3', userEmail:'admin@ais.tuke.sk', role:'ADMIN', action:'OFFERING_CREATE', entity:'CourseOffering', entityId:'of1', diff: '{"capacity":40}' },
    { id:'a4', timestamp: new Date(now-1000*60*120).toISOString(), userId:'u1', userEmail:'student@ais.tuke.sk', role:'STUDENT', action:'EXAM_REGISTER', entity:'ExamRegistration', entityId:'er1' },
  ];
}
