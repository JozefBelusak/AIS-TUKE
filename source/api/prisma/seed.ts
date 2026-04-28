import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/common/password.util';
const prisma = new PrismaClient();

async function main() {
  const devHash = await hashPassword('dev-only');
  // Clean offerings/courses if present (demo reset)
  await prisma.examRegistration.deleteMany().catch(()=>{});
  await prisma.examTerm.deleteMany().catch(()=>{});
  await prisma.grade.deleteMany().catch(()=>{});
  await prisma.enrollment.deleteMany().catch(()=>{});
  await prisma.subjectSelection.deleteMany().catch(()=>{});
  await prisma.timetableSlot.deleteMany().catch(()=>{});
  await prisma.offeringTeacher.deleteMany().catch(()=>{});
  await prisma.courseOffering.deleteMany().catch(()=>{});
  await prisma.coursePrerequisite.deleteMany().catch(()=>{});
  await prisma.course.deleteMany().catch(()=>{});
  // --- Termy (ZS aktívny, LS neaktívny) ---
  const termZS = await prisma.term.upsert({
    where: { year_season: { year: 2025, season: 'ZS' } },
    update: { isActive: true },
    create: { year: 2025, season: 'ZS', isActive: true },
  });

  const termLS = await prisma.term.upsert({
    where: { year_season: { year: 2026, season: 'LS' } },
    update: { isActive: false },
    create: { year: 2026, season: 'LS', isActive: false },
  });

  // --- Kurzy INF Bc (bez offerings) ---
  const makeCode = (name:string, idx:number)=> 'INF-' + (name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'').slice(0,6).toUpperCase()) + '-' + String(100+idx);
  const coursesRaw: Array<[string, number]> = [
    // 1. rok ZS
    ['FEI – Jazyk 1',6], ['Repetitórium z matematiky',6], ['Základy algoritmizácie a programovania',6], ['Základy inžinierstva materiálov',5], ['Úvod do inžinierstva',4], ['Telesná výchova I.',2], ['Základy elektrotechnického inžinierstva',5], ['Matematika I',6], ['Úvod do fyziky',4],
    // 1. rok LS
    ['Princípy počítačového inžinierstva',6], ['Telesná výchova II.',2], ['Základy softvérového inžinierstva',6], ['Matematika II',6], ['Programovanie',6], ['FEI – Jazyk 2',6], ['Fyzika I.',4],
    // 2. rok ZS
    ['Údajové štruktúry a algoritmy',6], ['Architektúry počítačových systémov',6], ['Objektovo orientované programovanie',6], ['Diskrétna matematika',6], ['Operačné systémy',6],
    // 2. rok LS
    ['Počítačové siete',6], ['Formálne jazyky',6], ['Numerická mat., pravdepodobnosť a štatistika',6], ['Databázové systémy',6], ['Programovanie v prostredí .NET',5], ['Komponentové programovanie',5], ['Fyzika II.',4],
    // 3. rok ZS
    ['Bakalársky projekt',6], ['Inteligentné systémy v informatike',6], ['UX – Používateľské rozhrania a používateľský zážitok',5], ['Manažment softvérových projektov',5], ['Aplikácie počítačových sietí',5], ['SAP ABAP',5], ['Internet vecí a chytré zariadenia',5],
    // 3. rok LS
    ['Spoločenské vedy a technika',4], ['Bezpečnosť v počítačových systémoch',6], ['Dizajn a vývoj počítačových hier',5], ['Asembler',5], ['Základy Internetu vecí',5],
  ];
  const courses = coursesRaw.map((r, idx)=> ({ code: makeCode(r[0], idx), name: r[0], credits: r[1], guarantor: 'KPI' }));

  const courseMap: Record<string, { id: string }> = {};
  for (const c of courses) {
    const up = await prisma.course.upsert({
      where: { code: c.code },
      update: { name: c.name, credits: c.credits, guarantor: c.guarantor },
      create: c,
    });
    courseMap[c.code] = { id: up.id };
  }

  // --- Učitelia (users) ---
  const teacherEmails = [
    'teacher1@ais.tuke.sk',
    'teacher2@ais.tuke.sk',
    'teacher3@ais.tuke.sk',
  ];

  const teachers: string[] = [];
  for (const [idx, email] of teacherEmails.entries()) {
    const u = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        passwordHash: devHash,
        mustChangePassword: false,
        role: 'TEACHER',
        firstName: 'AI',
        lastName: `Učiteľ${idx + 1}`,
        teacher: { create: { dept: 'KPI' } },
      },
    });
    teachers.push(u.id);
  }

  // --- Študenti (users) ---
  const studentEmails = [
    'student@ais.tuke.sk',
    'student2@ais.tuke.sk',
    'student3@ais.tuke.sk',
    'student4@ais.tuke.sk',
  ];

  const students: string[] = [];
  for (const [idx, email] of studentEmails.entries()) {
    const u = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        passwordHash: devHash,
        mustChangePassword: false,
        role: 'STUDENT',
        firstName: 'AI',
        lastName: `Študent${idx + 1}`,
        student: { create: { program: 'Informatika', year: 3 } },
      },
    });
    students.push(u.id);
    await prisma.studentProfile.upsert({
      where: { studentId: u.id },
      update: {},
      create: {
        studentId: u.id,
        chipCard: `36161546980${idx}`,
        studentNumber: `S24221126${idx}`,
        studyNumber: `S24221126${idx}-2625T02`,
        birthDate: new Date(Date.UTC(2002, 11, 27)),
        birthPlace: 'Michalovce',
        personalId: '021227/7296',
        citizenship: 'Slovenská republika',
        maritalStatus: 'Neuvedený',
        medicalFitness: 'zdravotne spôsobilý',
        permanentAddress: 'Kusín 74, 07232 Kusín',
        mailingAddress: 'Kusín 74, 07232 Kusín',
        phone: '+421 944 587 618',
        emailPersonal: 'jozefbelusak27@gmail.com',
        bankAccount: 'SK8911000000002933308778',
      },
    });
  }

  // Helpery
  const addTeacherToOffering = async (offeringId: string, teacherId: string) =>
    prisma.offeringTeacher.upsert({
      where: { offeringId_teacherId: { offeringId, teacherId } },
      update: {},
      create: { offeringId, teacherId },
    });

  const addSlot = async (
    offeringId: string,
    weekday: string,
    startsAt: string,
    endsAt: string,
    room: string,
    slotType: string
  ) => {
    const existing = await prisma.timetableSlot.findFirst({
      where: { offeringId, weekday, startsAt, endsAt, room, slotType },
    });
    if (!existing) {
      await prisma.timetableSlot.create({
        data: { offeringId, weekday, startsAt, endsAt, room, slotType },
      });
    }
  };

  console.log('Seed OK ✔ – kurzy bez ponúk (Admin ich vytvorí)');

  // --- Rooms ---
  const rooms: Array<{ code:string; name:string; dept:string; capacity:number }> = [
    { code:'PK6', name:'PC Lab 6', dept:'KPI', capacity: 36 },
    { code:'PK7', name:'PC Lab 7', dept:'KPI', capacity: 24 },
    { code:'L2',  name:'L2 Cvičebňa', dept:'KPI', capacity: 40 },
    { code:'A-101', name:'Aula 101', dept:'KMTI', capacity: 120 },
    { code:'A-202', name:'Aula 202', dept:'KMTI', capacity: 100 },
    { code:'DB1', name:'Databázové laboratórium', dept:'KPI', capacity: 30 },
    { code:'WEB', name:'Webové technológie lab', dept:'KPI', capacity: 28 },
    { code:'ALG', name:'Algoritmy poslucháreň', dept:'KKUI', capacity: 90 },
    { code:'LAB-OS', name:'OS laboratórium', dept:'KPI', capacity: 24 },
  ];
  for (const r of rooms) {
    await prisma.room.upsert({ where: { code: r.code }, update: { name: r.name, dept: r.dept, capacity: r.capacity }, create: r });
  }
  console.log('Rooms seeded ✔');

  // Admin user
    await prisma.user.upsert({
      where: { email: 'admin@ais.tuke.sk' },
      update: {},
      create: {
        email: 'admin@ais.tuke.sk',
        passwordHash: devHash,
        mustChangePassword: false,
        role: 'ADMIN',
        firstName: 'System',
        lastName: 'Admin',
      },
    });

  // Dorms (internáty)
  const dorms = [
    { name: 'Jedlíkova 9', address: 'Jedlíkova 9, Košice', capacity: 800 },
    { name: 'Boženy Němcovej 1', address: 'Boženy Němcovej 1, Košice', capacity: 600 },
    { name: 'Omeinova 1', address: 'Omeinova 1, Košice', capacity: 500 },
  ];
  for (const d of dorms) {
    await prisma.dorm.upsert({ where: { name: d.name }, update: { address: d.address, capacity: d.capacity }, create: d });
  }
  console.log('Dorms seeded ✔');

  // HousingOffice user
    await prisma.user.upsert({
      where: { email: 'housing@ais.tuke.sk' },
      update: {},
      create: {
        email: 'housing@ais.tuke.sk',
        passwordHash: devHash,
        mustChangePassword: false,
        role: 'HOUSINGOFFICE',
        firstName: 'Ubytovacie',
        lastName: 'Oddelenie',
      },
    });

  // Sample housing applications
  const stUsers = await prisma.user.findMany({ where: { role: 'STUDENT' }, select: { id: true } });
  const dormList = await prisma.dorm.findMany({ select: { id: true, name: true } });
  const d0 = dormList[0]?.id, d1 = dormList[1]?.id, d2 = dormList[2]?.id || dormList[0]?.id;
  const apps: any[] = [
    { studentId: stUsers[0]?.id, preferredDormId: d0, degreeStage:'BC', weightedScoreBc:76.9, representation:true, asMembership:false, studentOrg:true, studentCouncil:false, studentPolice:false, writtenPraise:false, disciplinaryPunish:false, orphanStatus:'NONE', previousStudyIssue:false, distanceKm:81 },
    { studentId: stUsers[1]?.id, preferredDormId: d1, degreeStage:'BC', weightedScoreBc:90,   representation:false, asMembership:true, studentOrg:false, studentCouncil:false, studentPolice:false, writtenPraise:true,  disciplinaryPunish:false, orphanStatus:'HALF', previousStudyIssue:false, distanceKm:100 },
    { studentId: stUsers[2]?.id, preferredDormId: d2, degreeStage:'ING',weightedScoreBc:0,    representation:false, asMembership:false,studentOrg:false, studentCouncil:false, studentPolice:false, writtenPraise:false, disciplinaryPunish:true,  orphanStatus:'NONE', previousStudyIssue:true,  distanceKm:20 },
  ].filter(a => a.studentId && a.preferredDormId);
  for (const a of apps) {
    await prisma.housingApplication.create({ data: a });
  }

  // Thesis topics
  for (const [idx, teacherId] of teachers.entries()) {
    const topic = await prisma.thesisTopic.create({
      data: {
        title: `AI téma ${idx + 1}`,
        description: 'Výskum v oblasti AI',
        goals: 'Implementácia prototypu',
        department: 'KPI',
        capacity: 2,
        supervisorId: teacherId,
        status: idx === 0 ? 'APPROVED' : 'PENDING',
        approvedAt: idx === 0 ? new Date() : null,
      },
    });
    if (idx === 0 && students[0]) {
      await prisma.thesisApplication.create({
        data: { topicId: topic.id, studentId: students[0], status: 'APPLIED' },
      });
    }
  }
  // StudyOffice user (akademické okná)
    await prisma.user.upsert({
      where: { email: 'studyo@ais.tuke.sk' },
      update: {},
      create: {
        email: 'studyo@ais.tuke.sk',
        passwordHash: devHash,
        mustChangePassword: false,
        role: 'STUDYOFFICE',
        firstName: 'Študijné',
        lastName: 'Oddelenie',
      },
    });

  // Faculties, Departments, StudyPrograms (minimal demo)
  const fei = await prisma.faculty.upsert({
    where: { code: 'FEI' },
    update: { name: 'Fakulta elektrotechniky a informatiky' },
    create: { code: 'FEI', name: 'Fakulta elektrotechniky a informatiky' },
  });

  await prisma.department.deleteMany({ where: { code: { in: ['KI'] } } });

  const departmentSeed = [
    { code: 'KEE', name: 'Katedra elektroenergetiky' },
    { code: 'KEMT', name: 'Katedra elektroniky a multimediálnych telekomunikácií' },
    { code: 'KEM', name: 'Katedra elektrotechniky a mechatroniky' },
    { code: 'KF', name: 'Katedra fyziky' },
    { code: 'KKUI', name: 'Katedra kybernetiky a umelej inteligencie' },
    { code: 'KMTI', name: 'Katedra matematiky a teoretickej informatiky' },
    { code: 'KPI', name: 'Katedra počítačov a informatiky' },
    { code: 'KTE', name: 'Katedra technológií v elektronike' },
    { code: 'KTPE', name: 'Katedra teoretickej a priemyselnej elektrotechniky' },
  ] as const;

  const departments: Record<string, { id: string; code: string }> = {};
  for (const dep of departmentSeed) {
    const created = await prisma.department.upsert({
      where: { code: dep.code },
      update: { name: dep.name, facultyId: fei.id },
      create: { code: dep.code, name: dep.name, facultyId: fei.id },
    });
    departments[dep.code] = created;
  }

  const kpi = departments['KPI'];
  const infBc = await prisma.studyProgram.upsert({ where: { code: 'INF-BC' }, update: { name: 'Informatika (Bc.)', facultyId: fei.id, departmentId: kpi.id, degree: 'BC' }, create: { code: 'INF-BC', name: 'Informatika (Bc.)', facultyId: fei.id, departmentId: kpi.id, degree: 'BC', lengthYears: 3, ectsTotal: 180 } });

  // --- Curriculum entries for INF-BC ---
  const dbCourses = await prisma.course.findMany({ select: { id:true, name:true } });
  const byName: Record<string,string> = {};
  for (const c of dbCourses) byName[c.name] = c.id;
  type Row = { name:string; year:number; semester:'ZS'|'LS'; obligation:'P'|'PV'|'V' };
  const curRows: Row[] = [];
  const add = (name:string, year:number, semester:'ZS'|'LS', obligation:'P'|'PV'|'V'='P')=>{ if(byName[name]) curRows.push({ name, year, semester, obligation }); };
  // 1. rok – ZS
  ['FEI – Jazyk 1','Repetitórium z matematiky','Základy algoritmizácie a programovania','Základy inžinierstva materiálov','Úvod do inžinierstva','Telesná výchova I.','Základy elektrotechnického inžinierstva','Matematika I','Úvod do fyziky']
    .forEach(n=> add(n,1,'ZS','P'));
  // 1. rok – LS
  ['Princípy počítačového inžinierstva','Telesná výchova II.','Základy softvérového inžinierstva','Matematika II','Programovanie','FEI – Jazyk 2','Fyzika I.']
    .forEach(n=> add(n,1,'LS','P'));
  // 2. rok – ZS
  ['Údajové štruktúry a algoritmy','Architektúry počítačových systémov','Objektovo orientované programovanie','Diskrétna matematika','Operačné systémy']
    .forEach(n=> add(n,2,'ZS','P'));
  // 2. rok – LS (PV označené)
  add('Počítačové siete',2,'LS','P');
  add('Formálne jazyky',2,'LS','P');
  add('Numerická mat., pravdepodobnosť a štatistika',2,'LS','P');
  add('Databázové systémy',2,'LS','P');
  add('Programovanie v prostredí .NET',2,'LS','PV');
  add('Komponentové programovanie',2,'LS','PV');
  add('Fyzika II.',2,'LS','PV');
  // 3. rok – ZS (posledné tri PV)
  add('Bakalársky projekt',3,'ZS','P');
  add('Inteligentné systémy v informatike',3,'ZS','P');
  add('UX – Používateľské rozhrania a používateľský zážitok',3,'ZS','P');
  add('Manažment softvérových projektov',3,'ZS','P');
  add('Aplikácie počítačových sietí',3,'ZS','PV');
  add('SAP ABAP',3,'ZS','PV');
  add('Internet vecí a chytré zariadenia',3,'ZS','PV');
  // 3. rok – LS (posledné tri PV)
  add('Spoločenské vedy a technika',3,'LS','P');
  add('Bezpečnosť v počítačových systémoch',3,'LS','P');
  add('Dizajn a vývoj počítačových hier',3,'LS','PV');
  add('Asembler',3,'LS','PV');
  add('Základy Internetu vecí',3,'LS','PV');

  if (curRows.length) {
    let created = 0;
    for (const r of curRows) {
      const data = { programId: infBc.id, courseId: byName[r.name], year: r.year, semester: r.semester, obligation: r.obligation } as const;
      try {
        await prisma.curriculumEntry.upsert({
          where: { programId_courseId_year_semester: { programId: data.programId, courseId: data.courseId, year: data.year, semester: data.semester } },
          update: {},
          create: data,
        });
        created++;
      } catch (e) {
        // ignore duplicates or constraint issues
      }
    }
    console.log(`Curriculum seeded ✔ — ${created} entries`);
  } else {
    console.log('Curriculum seed skipped (no courses matched by name)');
  }

  // Link existing students to program (demo)
  const existingStudents = await prisma.student.findMany();
  for (const s of existingStudents) {
    await prisma.student.update({ where: { userId: s.userId }, data: { programId: s.programId ?? infBc.id } });
  }

  console.log('HousingOffice + StudyOffice + Housing applications seeded ✔');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });



