// src/teacher/Home.tsx
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import DataState from '../components/DataState';
import Card from '../components/Card';
import type { Offering } from '../lib/types';
import { useNavigate } from 'react-router-dom';

type Upcoming = {
  id: string;
  when: Date;
  label: string;   // napr. FEI-PSI-101 (P1)
  sub: string;     // napr. LECTURE • A-101
};

const WD: Record<string, number> = { SUN:0, MON:1, TUE:2, WED:3, THU:4, FRI:5, SAT:6 };

// vráti najbližší dátum a čas pre daný weekday/time (v najbližších 7 dňoch)
function nextOccurrence(weekday: string, timeHHMM: string): Date {
  const [h, m] = timeHHMM.split(':').map(Number);
  const now = new Date();
  const target = new Date(now);
  const targetDow = WD[weekday] ?? 1; // fallback pondelok
  const delta =
    (targetDow - now.getDay() + 7 - (now.getHours() > h || (now.getHours() === h && now.getMinutes() >= m) ? 0 : 0)) % 7;
  target.setDate(now.getDate() + (delta === 0 && (now.getHours() > h || (now.getHours() === h && now.getMinutes() >= m)) ? 7 : delta));
  target.setHours(h, m, 0, 0);
  return target;
}

export default function TeacherHome() {
  const nav = useNavigate();

  // moje ponuky v aktívnom semestri (vrátane slots)
  const q = useQuery<Offering[]>({
    queryKey: ['teacher-offerings'],
    queryFn: async () => (await api.get('/offerings/teacher/offerings')).data,
  });

  const stats = useMemo(() => {
    const offs = q.data ?? [];
    const courses = new Set(offs.map(o => o.course?.id));
    const slots = offs.reduce((s, o) => s + (o.slots?.length ?? 0), 0);
    return { offerings: offs.length, courses: courses.size, slots };
  }, [q.data]);

  const upcoming = useMemo<Upcoming[]>(() => {
    const list: Upcoming[] = [];
    for (const o of (q.data ?? [])) {
      for (const s of o.slots ?? []) {
        const when = nextOccurrence(s.weekday, s.startsAt);
        list.push({
          id: s.id,
          when,
          label: `${o.course?.code ?? '—'}${o.groupLabel ? ` (${o.groupLabel})` : ''}`,
          sub: `${s.slotType} • ${s.room ?? '—'}`,
        });
      }
    }
    return list
      .filter(u => u.when.getTime() >= Date.now() && u.when.getTime() <= Date.now() + 7*24*3600*1000)
      .sort((a,b)=>a.when.getTime()-b.when.getTime())
      .slice(0, 8);
  }, [q.data]);

  return (
    <div className="stack">
      <div className="row between" style={{ alignItems: 'center', gap: 12 }}>
        <h1>Prehľad (učiteľ)</h1>
        <div className="row gap">
          <div className="pill">Predmety: <b style={{ marginLeft: 6 }}>{stats.courses}</b></div>
          <div className="pill">Ponuky: <b style={{ marginLeft: 6 }}>{stats.offerings}</b></div>
          <div className="pill">Sloty: <b style={{ marginLeft: 6 }}>{stats.slots}</b></div>
        </div>
      </div>

      {/* Nadchádzajúce vyučovanie */}
      <Card>
        <div className="row between" style={{ marginBottom: 8 }}>
          <div className="title">Nadchádzajúce vyučovanie (7 dní)</div>
          <button className="btn ghost" onClick={() => nav('/t/timetable')}>Otvoriť rozvrh</button>
        </div>
        <DataState loading={q.isLoading} error={q.error} empty={upcoming.length===0}>
          <div className="stack">
            {upcoming.map(u => {
              const d = u.when.toLocaleDateString(undefined, { weekday:'short', day:'2-digit', month:'2-digit' });
              const t = u.when.toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' });
              return (
                <div key={u.id} className="row between">
                  <div>
                    <div className="title">{u.label}</div>
                    <div className="muted small">{u.sub}</div>
                  </div>
                  <div className="muted">{d} • {t}</div>
                </div>
              );
            })}
          </div>
        </DataState>
      </Card>

      {/* Upozornenia (placeholder – neskôr napojíme) */}
      <Card>
        <div className="row between" style={{ marginBottom: 8 }}>
          <div className="title">Upozornenia</div>
          <button className="btn ghost" onClick={() => nav('/t/exams')}>Spravovať skúšky</button>
        </div>
        <p className="muted small">Zatiaľ žiadne nové upozornenia.</p>
      </Card>

      {/* Rýchle akcie */}
      <Card>
        <div className="title" style={{ marginBottom: 8 }}>Rýchle akcie</div>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <button className="btn" onClick={() => nav('/t/offerings')}>Vytvoriť ponuku</button>
          <button className="btn" onClick={() => nav('/t/exams')}>Vytvoriť skúškový termín</button>
          <button className="btn" onClick={() => nav('/t/grades')}>Zadať známky</button>
          <button className="btn" onClick={() => nav('/t/export')}>Export študentov</button>
          <button className="btn" onClick={() => nav('/t/timetable')}>Rozvrh</button>
        </div>
      </Card>
    </div>
  );
}
