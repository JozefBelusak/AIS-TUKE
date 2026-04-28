// src/teacher/OfferingsManage.tsx
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import Card from '../components/Card';

type Course = { id: string; code: string; name: string; credits: number };
type SlotInput = { weekday: string; startsAt: string; endsAt: string; room: string; slotType: string };
type Offering = {
  id: string;
  capacity: number;
  groupLabel: string;
  course: Course;
  term: { year: number; season: string };
  slots: { id:string; weekday:string; startsAt:string; endsAt:string; room:string; slotType:string }[];
  _count?: { enrollments: number };
};

const DAYS = ['MON','TUE','WED','THU','FRI','SAT','SUN'] as const;
const TYPES = ['LECTURE','LAB','SEMINAR'] as const;

export default function TeacherOfferings() {
  const qc = useQueryClient();

  // formulár – predvyplnené pre rýchle testovanie
  const [courseId, setCourseId] = useState('');
  const [capacity, setCapacity] = useState<number>(40);
  const [groupLabel, setGroupLabel] = useState('P1');
  const [slots, setSlots] = useState<SlotInput[]>([
    { weekday: 'MON', startsAt: '10:00', endsAt: '11:40', room: 'A-101', slotType: 'LECTURE' },
    { weekday: 'THU', startsAt: '12:00', endsAt: '13:40', room: 'L1',    slotType: 'LAB' },
  ]);

  // moje ponuky v aktívnom semestri
  const myOfferingsQ = useQuery<Offering[]>({
    queryKey: ['teacher-offerings'],
    queryFn: async () => (await api.get('/offerings/teacher/offerings')).data,
  });

  // katalóg kurzov
  const coursesQ = useQuery<Course[]>({
    queryKey: ['courses'],
    queryFn: async () => (await api.get('/courses')).data,
  });

  const createOffering = useMutation({
    mutationFn: async () => {
      if (!courseId) throw new Error('Vyber kurz');
      const body = { courseId, capacity, groupLabel, slots };
      return api.post('/offerings/teacher/offerings', body);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teacher-offerings'] });
      // necháme formulár tak; ak chceš, tu vieš resetnúť stav
    },
    onError: (e:any) => {
      console.error('Create offering error:', e?.response?.data || e);
    }
  });

  const canSubmit = useMemo(
    () => !!courseId && Number.isFinite(capacity) && capacity>0 && groupLabel.trim().length>0,
    [courseId, capacity, groupLabel]
  );

  return (
    <div className="stack">
      <h1>Ponuky v semestri</h1>

      <Card>
        <div className="stack">
          <div className="title">Vytvoriť novú ponuku</div>

          <div className="row gap" style={{ flexWrap:'wrap' }}>
            <select className="input" value={courseId} onChange={e=>setCourseId(e.target.value)} style={{ minWidth: 280 }}>
              <option value="">— Vyber kurz —</option>
              {(coursesQ.data ?? []).map(c=>(
                <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
              ))}
            </select>
            <input
              className="input" style={{ width:120 }} type="number" min={1}
              value={capacity} onChange={e=>setCapacity(parseInt(e.target.value||'0',10))}
              placeholder="Kapacita"
            />
            <input
              className="input" style={{ width:120 }}
              value={groupLabel} onChange={e=>setGroupLabel(e.target.value)}
              placeholder="Skupina (napr. P1)"
            />
          </div>

          <div className="stack">
            <div className="muted small">Časové sloty</div>
            {slots.map((s, idx)=>(
              <div key={idx} className="row gap" style={{ flexWrap:'wrap' }}>
                <select className="input" value={s.weekday} onChange={e=>update(idx,{ weekday: e.target.value })} style={{ width:120 }}>
                  {DAYS.map(d=><option key={d} value={d}>{d}</option>)}
                </select>
                <input className="input" style={{ width:120 }} value={s.startsAt} onChange={e=>update(idx,{ startsAt:e.target.value })} placeholder="Od (HH:MM)" />
                <input className="input" style={{ width:120 }} value={s.endsAt}   onChange={e=>update(idx,{ endsAt:e.target.value })}   placeholder="Do (HH:MM)" />
                <input className="input" style={{ width:160 }} value={s.room}     onChange={e=>update(idx,{ room:e.target.value })}     placeholder="Miestnosť" />
                <select className="input" value={s.slotType} onChange={e=>update(idx,{ slotType:e.target.value })} style={{ width:160 }}>
                  {TYPES.map(t=><option key={t} value={t}>{t}</option>)}
                </select>
                <button className="btn ghost" onClick={()=>remove(idx)}>Odstrániť</button>
              </div>
            ))}
            <div>
              <button className="btn" onClick={()=>setSlots(v=>[...v,{ weekday:'MON', startsAt:'08:00', endsAt:'09:40', room:'', slotType:'LAB' }])}>
                Pridať slot
              </button>
            </div>
          </div>

          <div>
            <button className="btn"
              onClick={()=>createOffering.mutate()}
              disabled={!canSubmit || createOffering.isPending}>
              {createOffering.isPending ? 'Ukladám…' : 'Vytvoriť ponuku'}
            </button>
          </div>
        </div>
      </Card>

      <Card>
        <div className="stack">
          <div className="title">Moje ponuky (aktuálny semester)</div>
          {(myOfferingsQ.data ?? []).length === 0 && <p className="muted">Zatiaľ nič.</p>}
          {(myOfferingsQ.data ?? []).map(o=>(
            <div key={o.id} className="row between">
              <div>
                <div className="title">
                  {o.course.code} — {o.course.name} {o.groupLabel ? `(${o.groupLabel})` : ''}
                </div>
                <div className="muted small">
                  {o.term.year} {o.term.season} • kapacita {o.capacity} / {o._count?.enrollments ?? 0}
                </div>
                {o.slots.length>0 && (
                  <div className="muted small">
                    {o.slots.map(s=>`${s.weekday} ${s.startsAt}-${s.endsAt}${s.room?` • ${s.room}`:''}`).join(' • ')}
                  </div>
                )}
              </div>
              {/* neskôr: edit/mazanie */}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );

  function update(i:number, patch: Partial<SlotInput>) {
    setSlots(prev => prev.map((s,idx)=> idx===i ? { ...s, ...patch } : s));
  }
  function remove(i:number) {
    setSlots(prev => prev.filter((_,idx)=>idx!==i));
  }
}
