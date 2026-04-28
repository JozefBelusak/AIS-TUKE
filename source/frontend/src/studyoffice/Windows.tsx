import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import { api } from '../lib/api';
import { pushToast } from '../lib/toast';

type RegWindow = {
  id: string;
  type: 'SUBJECT_SELECTION' | 'COURSE_ENROLLMENT' | 'STUDY_ENROLLMENT';
  termId?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  isOpen: boolean;
  createdAt: string;
  updatedAt: string;
  term?: { id: string; year: number; season: string } | null;
};

type ActiveTerm = { id: string; year: number; season: string };

function toLocalInputValue(iso?: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const mi = pad(d.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}

export default function StudyOfficeWindows(){
  const qc = useQueryClient();
  const windowsQ = useQuery<RegWindow[]>({ queryKey:['so-windows'], queryFn: async()=> (await api.get('/studyoffice/registration/windows')).data });
  const activeTermQ = useQuery<ActiveTerm>({ queryKey:['term-active'], queryFn: async()=> (await api.get('/terms/active')).data });
  const selectedTermId = (typeof window !== 'undefined' && localStorage.getItem('ais.termId')) || activeTermQ.data?.id || '';

  const byType = useMemo(()=>{
    const map: Record<string, RegWindow | undefined> = {};
    const all = windowsQ.data || [];
    const scoped = selectedTermId ? all.filter(w=> (w.termId || null) === selectedTermId) : all.filter(w=> !w.termId);
    for (const w of scoped) map[w.type] = w;
    return map;
  }, [windowsQ.data, selectedTermId]);

  const [subjectStart, setSubjectStart] = useState('');
  const [subjectEnd, setSubjectEnd] = useState('');
  const [courseStart, setCourseStart] = useState('');
  const [courseEnd, setCourseEnd] = useState('');
  const [studyStart, setStudyStart] = useState('');
  const [studyEnd, setStudyEnd] = useState('');

  useEffect(()=>{
    const subj = byType['SUBJECT_SELECTION'];
    const cw = byType['COURSE_ENROLLMENT'];
    const sw = byType['STUDY_ENROLLMENT'];
    setSubjectStart(toLocalInputValue(subj?.startsAt));
    setSubjectEnd(toLocalInputValue(subj?.endsAt));
    setCourseStart(toLocalInputValue(cw?.startsAt));
    setCourseEnd(toLocalInputValue(cw?.endsAt));
    setStudyStart(toLocalInputValue(sw?.startsAt));
    setStudyEnd(toLocalInputValue(sw?.endsAt));
  }, [byType['SUBJECT_SELECTION']?.id, byType['COURSE_ENROLLMENT']?.id, byType['STUDY_ENROLLMENT']?.id]);

  const upsertM = useMutation({
    mutationFn: async (p: { type: 'SUBJECT_SELECTION'|'COURSE_ENROLLMENT'|'STUDY_ENROLLMENT'; startsAt?: string; endsAt?: string }) => {
      const termId = selectedTermId || null;
      return api.post('/studyoffice/registration/window', {
        type: p.type,
        termId,
        startsAt: p.startsAt || null,
        endsAt: p.endsAt || null,
      });
    },
    onSuccess: ()=> {
      qc.invalidateQueries({ queryKey:['so-windows'] });
      pushToast('Registračné okno uložené.', 'success');
    },
    onError: (e:any)=> pushToast('❌ '+(e?.response?.data?.message || e.message), 'error'),
  });

  const setOpenM = useMutation({
    mutationFn: async (p: { type: 'SUBJECT_SELECTION'|'COURSE_ENROLLMENT'|'STUDY_ENROLLMENT'; isOpen: boolean }) => {
      const termId = selectedTermId || null;
      return api.post('/studyoffice/registration/open', { type: p.type, isOpen: p.isOpen, termId });
    },
    onSuccess: ()=> {
      qc.invalidateQueries({ queryKey:['so-windows'] });
      pushToast('Stav okna aktualizovaný.', 'success');
    },
    onError: (e:any)=> pushToast('❌ '+(e?.response?.data?.message || e.message), 'error'),
  });

  const subjectOpen = !!byType['SUBJECT_SELECTION']?.isOpen;
  const courseOpen = !!byType['COURSE_ENROLLMENT']?.isOpen;
  const studyOpen = !!byType['STUDY_ENROLLMENT']?.isOpen;
  const termLabel = useMemo(()=>{
    // try to render the selected term label
    const t = (windowsQ.data && (windowsQ.data as any).terms)?.find?.((t:any)=>t.id===selectedTermId);
    if (activeTermQ.data && activeTermQ.data.id === selectedTermId) return `${activeTermQ.data.year} ${activeTermQ.data.season}`;
    return selectedTermId ? `Term: ${selectedTermId}` : `${activeTermQ.data?.year ?? ''} ${activeTermQ.data?.season ?? ''}`;
  }, [selectedTermId, activeTermQ.data, windowsQ.data]);

  return (
    <div className="stack">
      <h1>Registračné okná</h1>
      <div className="muted small">Aktívny semester: {termLabel}</div>

      <Card>
        <div className="stack">
          <div className="row between" style={{alignItems:'center'}}>
            <div className="title">Zápis predmetov</div>
            <div className="pill" aria-live="polite">{subjectOpen ? 'OTVORENÉ' : 'ZATVORENÉ'}</div>
          </div>
          <div className="row gap" style={{flexWrap:'wrap'}}>
            <label>
              <div className="muted small">Od</div>
              <input className="input" type="datetime-local" value={subjectStart} onChange={e=>setSubjectStart(e.target.value)} />
            </label>
            <label>
              <div className="muted small">Do</div>
              <input className="input" type="datetime-local" value={subjectEnd} onChange={e=>setSubjectEnd(e.target.value)} />
            </label>
            <div className="spacer" />
            <button className="btn" onClick={()=> upsertM.mutate({ type:'SUBJECT_SELECTION', startsAt: subjectStart, endsAt: subjectEnd })} disabled={upsertM.isPending}>Uložiť</button>
            <button className="btn ghost" onClick={()=> setOpenM.mutate({ type:'SUBJECT_SELECTION', isOpen: !subjectOpen })} disabled={setOpenM.isPending}>
              {subjectOpen ? 'Zatvoriť' : 'Otvoriť'}
            </button>
          </div>
        </div>
      </Card>

      <Card>
        <div className="stack">
          <div className="row between" style={{alignItems:'center'}}>
            <div className="title">Zápis do rozvrhu</div>
            <div className="pill" aria-live="polite">{courseOpen ? 'OTVORENÉ' : 'ZATVORENÉ'}</div>
          </div>
          <div className="row gap" style={{flexWrap:'wrap'}}>
            <label>
              <div className="muted small">Od</div>
              <input className="input" type="datetime-local" value={courseStart} onChange={e=>setCourseStart(e.target.value)} />
            </label>
            <label>
              <div className="muted small">Do</div>
              <input className="input" type="datetime-local" value={courseEnd} onChange={e=>setCourseEnd(e.target.value)} />
            </label>
            <div className="spacer" />
            <button className="btn" onClick={()=> upsertM.mutate({ type:'COURSE_ENROLLMENT', startsAt: courseStart, endsAt: courseEnd })} disabled={upsertM.isPending}>Uložiť</button>
            <button className="btn ghost" onClick={()=> setOpenM.mutate({ type:'COURSE_ENROLLMENT', isOpen: !courseOpen })} disabled={setOpenM.isPending}>
              {courseOpen ? 'Zatvoriť' : 'Otvoriť'}
            </button>
          </div>
        </div>
      </Card>

      <Card>
        <div className="stack">
          <div className="row between" style={{alignItems:'center'}}>
            <div className="title">Online zápis na štúdium</div>
            <div className="pill" aria-live="polite">{studyOpen ? 'OTVORENÉ' : 'ZATVORENÉ'}</div>
          </div>
          <div className="row gap" style={{flexWrap:'wrap'}}>
            <label>
              <div className="muted small">Od</div>
              <input className="input" type="datetime-local" value={studyStart} onChange={e=>setStudyStart(e.target.value)} />
            </label>
            <label>
              <div className="muted small">Do</div>
              <input className="input" type="datetime-local" value={studyEnd} onChange={e=>setStudyEnd(e.target.value)} />
            </label>
            <div className="spacer" />
            <button className="btn" onClick={()=> upsertM.mutate({ type:'STUDY_ENROLLMENT', startsAt: studyStart, endsAt: studyEnd })} disabled={upsertM.isPending}>Uložiť</button>
            <button className="btn ghost" onClick={()=> setOpenM.mutate({ type:'STUDY_ENROLLMENT', isOpen: !studyOpen })} disabled={setOpenM.isPending}>
              {studyOpen ? 'Zatvoriť' : 'Otvoriť'}
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
