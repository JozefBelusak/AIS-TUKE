// src/pages/Home.tsx
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { api, getOrMock } from '../lib/api';
import { getActiveStudentId, getUser } from '../lib/session';
import { mockEnrollments, mockExamRegs } from '../lib/mock';
import type { Announcement, Enrollment, ExamRegistration, Slot } from '../lib/types';

const WEEKIDX: Record<string, number> = { MON:1, TUE:2, WED:3, THU:4, FRI:5, SAT:6, SUN:0 }; // JS: 0=Sun..6=Sat

function nextOccurrence(weekday: string, time: string, now = new Date()) {
  const [h, m] = (time || '00:00').split(':').map(Number);
  const targetDow = WEEKIDX[weekday] ?? 1;
  const curDow = now.getDay(); // 0..6
  // posun dní dopredu (0..6), ak dnes a po čase -> 0, ak dnes a čas už prešiel -> +7
  let delta = (targetDow - curDow + 7) % 7;
  const candidate = new Date(now);
  candidate.setHours(h, m, 0, 0);
  if (delta === 0 && candidate <= now) delta = 7;
  candidate.setDate(now.getDate() + delta);
  return candidate;
}

function fmtDateTime(d?: Date) {
  if (!d) return '—';
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export default function StudentHomePage() {
  const studentId = getActiveStudentId();
  if (!studentId) return <p className="muted">Najprv sa prihlás v /login.</p>;
  const u = getUser();
  const nav = useNavigate();

  const termId = (typeof window !== 'undefined' && localStorage.getItem('ais.termId')) || '';

  // Profil (program, year, prípadne ďalšie polia neskôr)
  const profileQ = useQuery<{ program:string; year:number; startDate?:string; endDate?:string } | null>({
    queryKey: ['student-profile'],
    queryFn: async ()=> {
      try { return (await api.get('/students/me')).data; } catch { return null; }
    }
  });

  // Prehľad pre kredity (z predošlej implementácie online zápisu)
  const overviewQ = useQuery<{ credits: { year:number; zs:number; ls:number } } | null>({
    queryKey: ['study-overview', termId],
    queryFn: async ()=> {
      try { return (await api.get('/study/enrollment/overview', { params: termId? { termId } : {} })).data; } catch { return null; }
    }
  });

  const announcementsQ = useQuery<Announcement[]>({
    queryKey: ['announcements-active'],
    queryFn: async () => {
      try {
        return (await api.get('/announcements/active')).data;
      } catch {
        return [];
      }
    },
  });

  // Moje zápisy (pre rozvrh)
  const enrollmentsQ = useQuery<Enrollment[]>({
    queryKey: ['my-enrollments', studentId],
    enabled: !!studentId,
    queryFn: () =>
      getOrMock<Enrollment[]>(
        `/enrollments?studentId=${studentId}`,
        () => mockEnrollments(studentId!)
      ),
  });

  // Moje skúškové prihlášky
  const myRegsQ = useQuery<ExamRegistration[]>({
    queryKey: ['my-exam-regs'],
    queryFn: () =>
      getOrMock<ExamRegistration[]>(
        '/my/exam-registrations',
        () => mockExamRegs(studentId!)
      ),
  });

  // Najbližšia skúška (len z PRIHÁŠOK, nie zo všetkých termínov)
  const nextExam = useMemo(() => {
    const regs = myRegsQ.data ?? [];
    const upcoming = regs
      .map(r => (r as any)?.term) // service vracia term s offering+course
      .filter(t => t?.date)
      .map(t => ({ ...t, dateObj: new Date(t.date) }))
      .filter(t => t.dateObj > new Date())
      .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime());
    return upcoming[0]; // najbližšia
  }, [myRegsQ.data]);

  // Najbližšie vyučovanie (zo všetkých zapísaných slotov)
  const nextClass = useMemo(() => {
    const ens = enrollmentsQ.data ?? [];
    type Candidate = { when: Date; slot: Slot; courseCode: string; courseName: string; group?: string|null; teacherNames?: string[] };
    const cands: Candidate[] = [];
    for (const e of ens) {
      const off = (e as any)?.offering;
      if (!off?.slots?.length) continue;
      const teacherNames = (off as any)?.teachers?.map((t:any)=> `${t.teacher?.user?.firstName ?? ''} ${t.teacher?.user?.lastName ?? ''}`.trim()).filter(Boolean) || [];
      for (const s of off.slots as Slot[]) {
        if (!s?.weekday || !s?.startsAt) continue;
        cands.push({
          when: nextOccurrence(s.weekday, s.startsAt),
          slot: s,
          courseCode: off.course?.code ?? '—',
          courseName: off.course?.name ?? '—',
          group: off.groupLabel ?? null,
          teacherNames,
        });
      }
    }
    cands.sort((a, b) => a.when.getTime() - b.when.getTime());
    return cands[0];
  }, [enrollmentsQ.data]);

  const loading = enrollmentsQ.isLoading || myRegsQ.isLoading;
  const error = enrollmentsQ.error || myRegsQ.error;

  const announcementClass = (severity?: string) => {
    if (severity === 'ALERT') return 'danger';
    if (severity === 'WARN') return 'warn';
    return 'info';
  };

  return (
    <div className="stack">
      <h1>Prehľad</h1>
      {announcementsQ.data?.length ? (
        <div className="stack" style={{ gap: 8 }}>
          {announcementsQ.data.map((ann) => (
            <div key={ann.id} className={`notice ${announcementClass(ann.severity)}`}>
              <div className="row between" style={{ alignItems: 'flex-start' }}>
                <div>
                  <div className="title small">{ann.title}</div>
                  <div className="muted tiny">{new Date(ann.createdAt).toLocaleString()}</div>
                </div>
              </div>
              <p style={{ marginTop: 6 }}>{ann.message}</p>
            </div>
          ))}
        </div>
      ) : null}
      {/* Profilový blok */}
      <Card>
        <div className="title" style={{marginBottom:8}}>Študentský profil</div>
        <div className="row gap" style={{ alignItems:'center', marginBottom: 8 }}>
          <div className="avatar" style={{ width: 64, height: 64, fontSize: 18 }}>
            {(u?.firstName?.[0] || '') + (u?.lastName?.[0] || '') || '👤'}
          </div>
          <div className="stack">
            <div className="title">{[u?.firstName, u?.lastName].filter(Boolean).join(' ') || '—'}</div>
            <div className="muted small">{u?.role || 'STUDENT'}</div>
          </div>
        </div>
        <div className="profile-grid">
          <div className="profile-item">
            <div className="label">Študijný program</div>
            <div className="value">{profileQ.data?.program ?? '—'}</div>
          </div>
          <div className="profile-item">
            <div className="label">Rok štúdia</div>
            <div className="value">{profileQ.data?.year ?? '—'}</div>
          </div>
          <div className="profile-item">
            <div className="label">Počet kreditov (rok)</div>
            <div className="value">{overviewQ.data?.credits?.year ?? 0}</div>
          </div>
          <div className="profile-item">
            <div className="label">Kredity ZS / LS</div>
            <div className="value">{overviewQ.data?.credits?.zs ?? 0} / {overviewQ.data?.credits?.ls ?? 0}</div>
          </div>
        </div>
        <div className="divider" />
        <div className="row gap" style={{flexWrap:'wrap'}}>
          <div className="chip"><span className="dot" /> Začiatok štúdia: {profileQ.data?.startDate ? new Date(profileQ.data.startDate).toLocaleDateString() : '—'}</div>
          <div className="chip"><span className="dot" /> Koniec štúdia: {profileQ.data?.endDate ? new Date(profileQ.data.endDate).toLocaleDateString() : '—'}</div>
          <div className="chip"><span className="dot" /> Rok OŠP: —</div>
          <div className="chip"><span className="dot" /> Vážený študijný priemer: —</div>
          <div className="chip"><span className="dot" /> VSP za uzavreté obdobia: —</div>
          <div className="chip"><span className="dot" /> Kredity za uzavreté obdobia: —</div>
          <div className="chip"><span className="dot" /> Celková dĺžka štúdia: —</div>
        </div>
        <div className="row gap" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <button className="btn secondary" onClick={() => nav('/profile')}>
            Upraviť profil
          </button>
          <button className="btn secondary" onClick={() => nav('/bank-accounts')}>
            Bankové spojenia
          </button>
          <button className="btn" onClick={() => nav('/subjects')}>
            Zápis predmetov
          </button>
          <button className="btn ghost" onClick={() => nav('/offerings')}>
            Zápis do rozvrhu
          </button>
        </div>
      </Card>

      <DataState loading={loading} error={error as any} empty={false}>
        {/* Najbližšia skúška */}
        <Card>
          <div className="row between" style={{ alignItems: 'center', gap: 12 }}>
            <div>
              <div className="title">Najbližšia skúška</div>
              {nextExam ? (
                <div className="muted small" style={{ marginTop: 6 }}>
                  <b>{nextExam.offering?.course?.code}</b> — {nextExam.offering?.course?.name}
                  {nextExam.offering?.groupLabel ? ` (${nextExam.offering.groupLabel})` : ''}
                  <div style={{ marginTop: 6 }}>
                    {fmtDateTime(nextExam.dateObj)} • miestnosť {nextExam.room ?? '—'} • kapacita {nextExam.capacity} /
                    {(nextExam._count?.registrations ?? 0)}
                  </div>
                </div>
              ) : (
                <div className="muted small" style={{ marginTop: 6 }}>
                  Zatiaľ nemáš žiadnu prihlásenú skúšku.
                </div>
              )}
            </div>
            <div className="muted tiny" style={{ fontWeight: 600 }}>Skúšky</div>
          </div>
        </Card>

        {/* Najbližšie vyučovanie */}
        <Card>
          <div className="row between" style={{ alignItems: 'center', gap: 12 }}>
            <div>
              <div className="title">Najbližšie vyučovanie</div>
              {nextClass ? (
                <div className="muted small" style={{ marginTop: 6 }}>
                  <b>{nextClass.courseCode}</b> — {nextClass.courseName}
                  {nextClass.group ? ` (${nextClass.group})` : ''}
                  <div style={{ marginTop: 6 }}>
                    {fmtDateTime(nextClass.when)} • {nextClass.slot.weekday} {nextClass.slot.startsAt}–{nextClass.slot.endsAt}
                    {nextClass.slot.room ? ` • ${nextClass.slot.room}` : ''} • {nextClass.slot.slotType}
                    {nextClass.teacherNames?.length ? (
                      <>
                        <br/>
                        Učitelia: {nextClass.teacherNames.join(', ')}
                      </>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div className="muted small" style={{ marginTop: 6 }}>
                  Nemáš žiadne plánované vyučovanie.
                </div>
              )}
            </div>
            <div className="muted tiny" style={{ fontWeight: 600 }}>Rozvrh</div>
          </div>
        </Card>
      </DataState>
    </div>
  );
}
