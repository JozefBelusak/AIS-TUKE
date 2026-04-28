
import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import { api } from '../lib/api';

type Course = { id:string; code:string; name:string; credits:number };
type TeacherRow = { user: { id:string; email:string; firstName:string; lastName:string }, dept:string };
type Slot = { weekday:string; startsAt:string; endsAt:string; room?:string; slotType:string };
const WEEKDAYS = ['MON','TUE','WED','THU','FRI'];

export default function AdminOfferings(){
  const qc = useQueryClient();
  const coursesQ = useQuery<Course[]>({ queryKey:['courses'], queryFn: async()=> (await api.get('/courses')).data });
  const teachersQ = useQuery<TeacherRow[]>({ queryKey:['admin-teachers'], queryFn: async()=> (await api.get('/admin/teachers')).data });

  const [courseId, setCourseId] = useState('');
  const [capacity, setCapacity] = useState(40);
  const [groupLabel, setGroupLabel] = useState('');
  const [targetYear, setTargetYear] = useState<number | ''>('');
  const [targetGroup, setTargetGroup] = useState('');
  const [teacherIds, setTeacherIds] = useState<string[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const addSlot = () => setSlots(s => [...s, { weekday:'MON', startsAt:'08:00', endsAt:'09:40', room:'', slotType:'LECTURE' }]);
  const delSlot = (i:number) => setSlots(s => s.filter((_,idx)=> idx!==i));
  const setSlot = (i:number, patch: Partial<Slot>) => setSlots(s => s.map((it,idx)=> idx===i? {...it, ...patch}: it));

  const create = useMutation({
    mutationFn: async ()=>{
      setErr(null);
      return api.post('/admin/offerings', {
        courseId, capacity, groupLabel, targetYear: targetYear===''? null: Number(targetYear), targetGroup,
        teacherIds, slots
      });
    },
    onSuccess: ()=>{
      qc.invalidateQueries({ queryKey:['offerings'] });
      setSlots([]);
    },
    onError: (e:any)=> setErr(e?.response?.data?.message || 'Chyba pri vytváraní'),
  });

  const canSubmit = courseId && capacity>0 && teacherIds.length>0 && slots.length>0;

  return (
    <div className="stack">
      <h1>Vytvoriť ponuku (ADMIN)</h1>

      {err && <div className="error">{err}</div>}

      <Card>
        <div className="stack">
          <div className="row gap">
            <select className="input" value={courseId} onChange={e=>setCourseId(e.target.value)} style={{maxWidth:360}}>
              <option value="">— Vyber kurz —</option>
              {(coursesQ.data ?? []).map(c=> <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
            </select>
            <input className="input" type="number" min={1} value={capacity} onChange={e=>setCapacity(Number(e.target.value)||0)} style={{maxWidth:160}} placeholder="Kapacita"/>
          </div>

          <div className="row gap">
            <input className="input" value={groupLabel} onChange={e=>setGroupLabel(e.target.value)} placeholder="Skupina (napr. P1)" style={{maxWidth:180}}/>
            <input className="input" value={targetYear} onChange={e=>setTargetYear(e.target.value===''? '': Number(e.target.value))} placeholder="Ročník (napr. 3)" style={{maxWidth:120}}/>
            <input className="input" value={targetGroup} onChange={e=>setTargetGroup(e.target.value)} placeholder="Cieľová skupina (napr. INF-3A)" style={{maxWidth:180}}/>
          </div>

          <div>
            <div className="title" style={{marginBottom:6}}>Učitelia</div>
            <div className="row" style={{flexWrap:'wrap', gap:8}}>
              {(teachersQ.data ?? []).map(t=>{
                const id = t.user.id;
                const checked = teacherIds.includes(id);
                const label = `${t.user.firstName} ${t.user.lastName} • ${t.dept}`;
                return (
                  <label key={id} className="pill" style={{cursor:'pointer'}}>
                    <input type="checkbox" checked={checked} onChange={e=>{
                      setTeacherIds(prev => e.target.checked ? [...prev, id] : prev.filter(x=>x!==id));
                    }} /> <span style={{marginLeft:6}}>{label}</span>
                  </label>
                )
              })}
            </div>
          </div>

          <div>
            <div className="row between" style={{marginBottom:6}}>
              <div className="title">Časové sloty</div>
              <button className="btn" onClick={addSlot}>+ Pridať slot</button>
            </div>
            <div className="stack">
              {slots.map((s, i)=>(
                <div key={i} className="row gap" style={{alignItems:'center'}}>
                  <select className="input" value={s.weekday} onChange={e=>setSlot(i, { weekday: e.target.value })} style={{maxWidth:120}}>
                    {WEEKDAYS.map(d=> <option key={d} value={d}>{d}</option>)}
                  </select>
                  <input className="input" value={s.startsAt} onChange={e=>setSlot(i, { startsAt: e.target.value })} style={{maxWidth:100}}/>
                  <input className="input" value={s.endsAt} onChange={e=>setSlot(i, { endsAt: e.target.value })} style={{maxWidth:100}}/>
                  <input className="input" value={s.room||''} onChange={e=>setSlot(i, { room: e.target.value })} style={{maxWidth:140}} placeholder="Miestnosť"/>
                  <select className="input" value={s.slotType} onChange={e=>setSlot(i, { slotType: e.target.value })} style={{maxWidth:160}}>
                    <option value="LECTURE">LECTURE</option>
                    <option value="LAB">LAB</option>
                    <option value="SEMINAR">SEMINAR</option>
                  </select>
                  <button className="btn ghost" onClick={()=>delSlot(i)}>Odstrániť</button>
                </div>
              ))}
              {!slots.length && <div className="muted small">Zatiaľ žiadne sloty.</div>}
            </div>
          </div>

          <div className="row">
            <button className="btn" disabled={!canSubmit || create.isPending} onClick={()=>create.mutate()}>
              {create.isPending ? 'Ukladám…' : 'Vytvoriť ponuku'}
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
