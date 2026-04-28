import React, { useMemo, useState, useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import DataState from '../components/DataState';
import TimetableGrid, { type GridItem, type Weekday, WEEKDAYS } from '../components/TimetableGrid';
import ConfirmDialog from '../components/ConfirmDialog';
import { api } from '../lib/api';
import type { Offering, Slot } from '../lib/types';

type Course = { id:string; code:string; name:string; credits:number };
type TeacherRow = { user: { id:string; email:string; firstName:string; lastName:string }, dept:string };
type DraftSlot = { weekday:string; startsAt:string; endsAt:string; room?:string; slotType:string };

type PendingRemoval = {
  offering: Offering;
  slot: Slot;
} | null;

const TYPE_COLORS: Record<string, string> = {
  LECTURE: '#4f46e5',
  LAB: '#16a34a',
  SEMINAR: '#0891b2',
};

const TIME_OPTIONS: string[] = (() => {
  const acc: string[] = [];
  for (let hour = 7; hour <= 21; hour++) {
    for (let minute = 0; minute < 60; minute += 5) {
      const hh = hour.toString().padStart(2, '0');
      const mm = minute.toString().padStart(2, '0');
      acc.push(`${hh}:${mm}`);
    }
  }
  acc.push('22:00');
  return acc;
})();

function asWeekday(weekday: string): Weekday {
  return (WEEKDAYS as readonly string[]).includes(weekday)
    ? (weekday as Weekday)
    : 'MON';
}

export default function AdminOfferings(){
  const qc = useQueryClient();
  const termsQ = useQuery<{id:string; year:number; season:string}[]>({ queryKey:['terms'], queryFn: async()=> (await api.get('/terms')).data });
  const activeTermQ = useQuery<{id:string; year:number; season:string} | null>({ queryKey:['term-active'], queryFn: async()=> (await api.get('/terms/active')).data });

  const [termId, setTermId] = useState('');
  const [targetYear, setTargetYear] = useState<number | ''>('');
  const activeYear = typeof targetYear === 'number' ? targetYear : null;

  const currCoursesQ = useQuery<Course[]>({
    queryKey: ['admin-curr-courses', termId, activeYear],
    enabled: !!termId && activeYear !== null,
    queryFn: async()=> (await api.get('/admin/curriculum/courses', { params: { termId, year: activeYear ?? undefined } })).data,
  });
  const teachersQ = useQuery<TeacherRow[]>({ queryKey:['admin-teachers'], queryFn: async()=> (await api.get('/admin/teachers')).data });
  type Room = { id:string; code:string; name:string; dept:string; capacity:number };
  const roomsQ = useQuery<Room[]>({ queryKey:['rooms'], queryFn: async()=> (await api.get('/rooms')).data });
  const offeringsPreviewQ = useQuery<Offering[]>({
    queryKey: ['offerings', termId || ''],
    enabled: !!termId,
    queryFn: async()=> (await api.get('/offerings', { params: termId ? { termId } : {} })).data,
  });

  const [courseId, setCourseId] = useState('');
  const [capacity, setCapacity] = useState(40);
  const [targetGroup, setTargetGroup] = useState('');
  const [teacherIds, setTeacherIds] = useState<string[]>([]);
  const [slots, setSlots] = useState<DraftSlot[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<PendingRemoval>(null);
  const skipResetRef = useRef(false);

  useEffect(()=>{ if (!termId && activeTermQ.data?.id) setTermId(activeTermQ.data.id); }, [activeTermQ.data?.id]);
  useEffect(()=>{
    if (!courseId) {
      setSlots([]);
      setTeacherIds([]);
      setErr(null);
      return;
    }
    if (skipResetRef.current) {
      skipResetRef.current = false;
      return;
    }
    setSlots([]);
    setTeacherIds([]);
    setErr(null);
  }, [courseId]);

  const addSlot = () => {
    setNotice(null);
    setSlots(s => [...s, { weekday:'MON', startsAt:'08:00', endsAt:'09:40', room:'', slotType:'LECTURE' }]);
  };
  const delSlot = (i:number) => setSlots(s => s.filter((_,idx)=> idx!==i));
  const setSlot = (i:number, patch: Partial<DraftSlot>) => setSlots(s => s.map((it,idx)=> idx===i? {...it, ...patch}: it));

  const create = useMutation({
    mutationFn: async ()=>{
      setErr(null);
      return api.post('/admin/offerings', {
        termId: termId || null,
        courseId,
        capacity,
        targetYear: activeYear,
        targetGroup: targetGroup.trim() || null,
        teacherIds, slots
      });
    },
    onSuccess: ()=>{
      qc.invalidateQueries({ queryKey:['offerings'] });
      setSlots([]);
      setNotice('Slot bol uložený.');
    },
    onError: (e:any)=> { setErr(e?.response?.data?.message || 'Chyba pri vytváraní'); setNotice(null); },
  });

  const removeSlotMutation = useMutation({
    mutationFn: async ({ offeringId, slotId }: { offeringId: string; slotId: string }) => {
      return api.delete(`/admin/offerings/${offeringId}/slots/${slotId}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey:['offerings'] });
      setPendingRemoval(null);
      setNotice('Slot bol odstránený.');
    },
    onError: (e:any) => setErr(e?.response?.data?.message || 'Nepodarilo sa odstrániť slot'),
  });

  const selectedDepts = useMemo(()=>{
    const map = new Set<string>();
    for (const t of (teachersQ.data ?? [])) {
      if (teacherIds.includes(t.user.id)) map.add(t.dept);
    }
    return Array.from(map);
  }, [teachersQ.data, teacherIds]);

  const roomOptions = useMemo(()=>{
    const all = roomsQ.data ?? [];
    if (!selectedDepts.length) return [] as Room[];
    return all.filter(r => selectedDepts.includes(r.dept));
  }, [roomsQ.data, selectedDepts]);

  const prefillFromOffering = (off: Offering, slot: Slot) => {
    setErr(null);
    setNotice('Slot bol načítaný do formulára. Uprav parametre a vytvor ponuku.');
    skipResetRef.current = true;
    setTermId(off.termId);
    setTargetYear(typeof off.targetYear === 'number' ? off.targetYear : '');
    setCourseId(off.courseId);
    setCapacity(off.capacity);
    setTargetGroup(off.targetGroup ?? '');
    const teacherId = off.teachers?.[0]?.teacherId ? [off.teachers[0].teacherId] : [];
    setTeacherIds(teacherId);
    setSlots([{ weekday: slot.weekday, startsAt: slot.startsAt, endsAt: slot.endsAt, room: slot.room, slotType: slot.slotType }]);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const requestRemoval = (off: Offering, slot: Slot) => {
    if (!slot.id) {
      setErr('Slot nemá ID, nedá sa odstrániť.');
      return;
    }
    setPendingRemoval({ offering: off, slot });
  };

  const confirmRemoval = () => {
    if (!pendingRemoval?.slot.id) return;
    removeSlotMutation.mutate({ offeringId: pendingRemoval.offering.id, slotId: pendingRemoval.slot.id });
  };

  const previewOfferings = useMemo(() => {
    if (!Array.isArray(offeringsPreviewQ.data)) return [] as Offering[];
    if (activeYear === null) return [] as Offering[];
    const needle = targetGroup.trim().toLowerCase();
    return offeringsPreviewQ.data.filter(off => {
      if ((off.targetYear ?? null) !== activeYear) return false;
      if (!needle) return true;
      return (off.targetGroup || '').toLowerCase().includes(needle);
    });
  }, [offeringsPreviewQ.data, activeYear, targetGroup]);

  const previewItems = useMemo<GridItem[]>(() => {
    const out: GridItem[] = [];
    previewOfferings.forEach(off => {
      const teacherNames = (off.teachers ?? [])
        .map(t => `${t.teacher?.user?.firstName ?? ''} ${t.teacher?.user?.lastName ?? ''}`.trim())
        .filter(Boolean)
        .join(', ');
      off.slots.forEach(slot => {
        const color = TYPE_COLORS[slot.slotType] ?? `hsl(${(off.course.code.length * 37) % 360} 70% 45%)`;
        out.push({
          id: `${off.id}-${slot.id ?? `${slot.weekday}-${slot.startsAt}`}`,
          weekday: asWeekday(slot.weekday),
          startsAt: slot.startsAt,
          endsAt: slot.endsAt,
          title: `${off.course.code}${off.groupLabel ? ` (${off.groupLabel})` : ''}`,
          subtitle: `${slot.slotType} · ${slot.room || '??'}${teacherNames ? ` · ${teacherNames}` : ''}`,
          color,
        });
      });
    });
    return out;
  }, [previewOfferings]);

  const canSubmit = courseId && capacity>0 && teacherIds.length>0 && slots.length>0 && activeYear !== null;

  return (
    <div className="stack">
      <h1>Vytvoriť ponuku (ADMIN)</h1>
      {err && <div className="error">{err}</div>}
      {notice && !err && (
        <div className="muted info" style={{ background:'#eef6ff', padding:'8px 12px', borderRadius:8 }}>{notice}</div>
      )}
      <Card>
        <div className="stack">
          <div className="row gap">
            <select className="input" value={termId} onChange={e=>{ setTermId(e.target.value); setCourseId(''); }} style={{maxWidth:260}}>
              <option value="">- Vyber semester -</option>
              {(termsQ.data ?? []).map(t=> <option key={t.id} value={t.id}>{t.year} {t.season==='ZS'?'Zimný':'Letný'}</option>)}
            </select>
            <select className="input" value={targetYear} onChange={e=>{ const v = e.target.value; setTargetYear(v===''? '': Number(v)); setCourseId(''); }} style={{maxWidth:160}}>
              <option value="">- Ročník -</option>
              {[1,2,3,4,5].map(y=> <option key={y} value={y}>{y}. ročník</option>)}
            </select>
          </div>
          <div className="row gap">
            <select className="input" value={courseId} onChange={e=>setCourseId(e.target.value)} style={{maxWidth:420}} disabled={!termId || !targetYear}>
              <option value="">- Vyber kurz -</option>
              {(currCoursesQ.data ?? []).map(c=> <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
            </select>
            <input className="input" type="number" min={1} value={capacity} onChange={e=>setCapacity(Number(e.target.value)||0)} style={{maxWidth:160}} placeholder="Kapacita"/>
          </div>
          <div className="row gap" style={{ alignItems: 'center' }}>
            <input
              className="input"
              value={targetGroup}
              onChange={e=>setTargetGroup(e.target.value)}
              placeholder="Cieľová skupina / program (napr. INF-3A)"
              title="Použi kód programu alebo paralelky, ktorému je ponuka určená (napr. INF-3A)."
              style={{ maxWidth: 260 }}
            />
          </div>
          <div className="muted tiny">Cieľová skupina slúži na rozlíšenie paraleliek alebo študijných programov (napr. INF-3A, PMI-ING).</div>
          <div>
            <div className="title" style={{marginBottom:6}}>Učitelia</div>
            <div className="row" style={{flexWrap:'wrap', gap:8}}>
              {(teachersQ.data ?? []).map(t=>{
                const id = t.user.id;
                const checked = teacherIds.includes(id);
                const label = `${t.user.firstName} ${t.user.lastName} · ${t.dept}`;
                return (
                  <label key={id} className="pill" style={{cursor:'pointer'}}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={e=>{
                        setNotice(null);
                        setTeacherIds(prev => e.target.checked ? [...prev, id] : prev.filter(x=>x!==id));
                      }}
                    /> <span style={{marginLeft:6}}>{label}</span>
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
            {courseId && (
              <div className="muted tiny" style={{marginBottom:6}}>
                Najprv vytvor prednášku pre daný kurz. Ďalšie sloty pridávaj ako samostatné ponuky (LAB/SEMINAR).
              </div>
            )}
            <div className="stack">
              {slots.map((s, i)=>(
                <div key={i} className="row gap" style={{alignItems:'center'}}>
                  <select className="input" value={s.weekday} onChange={e=>setSlot(i, { weekday: e.target.value })} style={{maxWidth:120}}>
                    {WEEKDAYS.map(d=> <option key={d} value={d}>{d}</option>)}
                  </select>
                  <select
                    className="input"
                    value={s.startsAt}
                    onChange={e=>setSlot(i, { startsAt: e.target.value })}
                    style={{maxWidth:120}}
                  >
                    {!TIME_OPTIONS.includes(s.startsAt) && s.startsAt && (
                      <option value={s.startsAt}>{s.startsAt}</option>
                    )}
                    {TIME_OPTIONS.map(time => (
                      <option key={time} value={time}>{time}</option>
                    ))}
                  </select>
                  <select
                    className="input"
                    value={s.endsAt}
                    onChange={e=>setSlot(i, { endsAt: e.target.value })}
                    style={{maxWidth:120}}
                  >
                    {!TIME_OPTIONS.includes(s.endsAt) && s.endsAt && (
                      <option value={s.endsAt}>{s.endsAt}</option>
                    )}
                    {TIME_OPTIONS.map(time => (
                      <option key={time} value={time}>{time}</option>
                    ))}
                  </select>
                  <select className="input" value={s.room||''} onChange={e=>setSlot(i, { room: e.target.value })} style={{maxWidth:220}}>
                    <option value="">- Vyber miestnosť -</option>
                    {roomOptions.map(r => (
                      <option key={r.id} value={r.code}>{r.code} - {r.name} · {r.dept} · {r.capacity}</option>
                    ))}
                  </select>
                  <select className="input" value={s.slotType} onChange={e=>setSlot(i, { slotType: e.target.value })} style={{maxWidth:160}}>
                    <option value="LECTURE">LECTURE</option>
                    <option value="LAB">LAB</option>
                    <option value="SEMINAR">SEMINAR</option>
                  </select>
                  <button className="btn ghost" onClick={()=>delSlot(i)}>Odstrániť</button>
                </div>
              ))}
              {!slots.length && <div className="muted small">Zatiaľ žiadne sloty.</div>}
              {!!slots.length && !selectedDepts.length && (
                <div className="muted small">Vyberte najprv učiteľov, aby sa načítal zoznam miestností pre ich katedru.</div>
              )}
              {!!slots.length && selectedDepts.length>1 && (
                <div className="muted small">Upozornenie: vybraní učitelia sú z viacerých katedier ({selectedDepts.join(', ')}). Zobrazujem miestnosti zo všetkých týchto katedier.</div>
              )}
            </div>
          </div>
          <div className="row">
            <button className="btn" disabled={!canSubmit || create.isPending || !termId} onClick={()=>create.mutate()}>
              {create.isPending ? 'Ukladám…' : 'Vytvoriť ponuku'}
            </button>
          </div>
        </div>
      </Card>
      {termId && activeYear !== null && (
        <Card>
          <div className="stack">
            <div className="title">Kurikulum {activeYear}. ročníka</div>
            <DataState loading={currCoursesQ.isLoading} error={currCoursesQ.error} empty={!currCoursesQ.data?.length}>
              <ul className="muted small" style={{ columns: 2, gap: 12, margin: 0, paddingLeft: 16 }}>
                {(currCoursesQ.data ?? [])
                  .slice()
                  .sort((a, b) => a.code.localeCompare(b.code))
                  .map(course => (
                    <li key={course.id}>{course.code} - {course.name}</li>
                  ))}
              </ul>
            </DataState>
          </div>
        </Card>
      )}
      {termId && activeYear !== null && (
        <Card>
          <div className="stack">
            <div className="row between" style={{ alignItems: 'center' }}>
              <div className="title">Rozvrh existujúcich ponúk · {activeYear}. ročník</div>
              <div className="pill">Sloty: <b style={{ marginLeft: 6 }}>{previewItems.length}</b></div>
            </div>
            {targetGroup.trim() !== '' && (
              <div className="muted tiny">Filtrované podľa skupiny: {targetGroup.trim()}</div>
            )}
            <DataState loading={offeringsPreviewQ.isLoading} error={offeringsPreviewQ.error} empty={!previewItems.length}>
              <TimetableGrid items={previewItems} startHour={8} endHour={20} />
              {!!previewOfferings.length && (
                <div className="stack" style={{ marginTop: 16, gap: 12 }}>
                  <div className="title small">Správa existujúcich slotov</div>
                  {previewOfferings.map(off => (
                    <div
                      key={off.id}
                      className="stack"
                      style={{ padding: 12, border: '1px solid var(--line)', borderRadius: 8, background: 'var(--panel)' }}
                    >
                      <div className="row between" style={{ alignItems: 'center' }}>
                        <div className="title small">{off.course.code} · {off.course.name}</div>
                        <div className="muted tiny">
                          {off.groupLabel ? `Skupina ${off.groupLabel}` : ''}
                        </div>
                      </div>
                      {(off.slots ?? []).map(slot => (
                        <div
                          key={slot.id ?? `${off.id}-${slot.weekday}-${slot.startsAt}`}
                          className="row between"
                          style={{ marginTop: 8, alignItems: 'center', gap: 12 }}
                        >
                          <div className="muted small">
                            {slot.slotType} · {slot.weekday} {slot.startsAt}-{slot.endsAt} · {slot.room}
                          </div>
                          <div className="row gap">
                            <button className="btn ghost" onClick={() => prefillFromOffering(off, slot)}>
                              Načítať do formulára
                            </button>
                            <button
                              className="btn danger"
                              onClick={() => requestRemoval(off, slot)}
                              disabled={removeSlotMutation.isPending && pendingRemoval?.slot.id === slot.id}
                            >
                              {removeSlotMutation.isPending && pendingRemoval?.slot.id === slot.id ? 'Odstraňujem…' : 'Odstrániť'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </DataState>
          </div>
        </Card>
      )}
      <ConfirmDialog
        open={!!pendingRemoval}
        title="Odstrániť slot?"
        message={pendingRemoval ? `${pendingRemoval.slot.slotType} · ${pendingRemoval.offering.course.code} (${pendingRemoval.offering.groupLabel || 'bez skupiny'}) · ${pendingRemoval.slot.weekday} ${pendingRemoval.slot.startsAt}-${pendingRemoval.slot.endsAt}` : ''}
        confirmLabel={removeSlotMutation.isPending ? 'Odstraňujem…' : 'Áno, odstrániť'}
        cancelLabel="Zrušiť"
        onConfirm={confirmRemoval}
        onCancel={()=>{ if (!removeSlotMutation.isPending) setPendingRemoval(null); }}
      />
    </div>
  );
}
