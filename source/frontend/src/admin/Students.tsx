import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import { api } from '../lib/api';

type Faculty = { id:string; code:string; name:string };
type Department = { id:string; code:string; name:string; facultyId:string };
type StudyProgram = { id:string; code:string; name:string; degree:string; facultyId:string; departmentId:string };

type StudentRow = { id:string; email:string; firstName:string; lastName:string; year:number|null; programId:string|null; programName:string|null; faculty:string|null; department:string|null };

export default function AdminStudents(){
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [facultyId, setFacultyId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [programId, setProgramId] = useState('');

  const taxQ = useQuery<{ faculties:Faculty[]; departments:Department[]; programs:StudyProgram[] }>({ queryKey:['taxonomy'], queryFn: async()=> (await api.get('/admin/taxonomy')).data });

  const listQ = useQuery<StudentRow[]>({ queryKey:['admin-students', q, facultyId, departmentId, programId], queryFn: async()=> (await api.get('/admin/students', { params: { q: q||undefined, facultyId: facultyId||undefined, departmentId: departmentId||undefined, programId: programId||undefined } })).data });

  const updateM = useMutation({
    mutationFn: async (p: { userId:string; year?: number; programId?: string|null }) => {
      return (await api.patch(`/admin/students/${p.userId}`, { year: p.year, programId: p.programId })).data;
    },
    onSuccess: ()=> qc.invalidateQueries({ queryKey:['admin-students'] }),
  });

  const programsFiltered = useMemo(()=> (taxQ.data?.programs||[]).filter(p=> (!facultyId || p.facultyId===facultyId) && (!departmentId || p.departmentId===departmentId) ), [taxQ.data, facultyId, departmentId]);
  const departmentsFiltered = useMemo(()=> (taxQ.data?.departments||[]).filter(d=> (!facultyId || d.facultyId===facultyId) ), [taxQ.data, facultyId]);

  return (
    <div className="stack">
      <h1>Správa študentov</h1>

      <Card>
        <div className="row gap" style={{flexWrap:'wrap'}}>
          <input className="input" placeholder="Hľadať meno/email" value={q} onChange={e=>setQ(e.target.value)} style={{maxWidth:240}} />
          <select className="input" value={facultyId} onChange={e=>{ setFacultyId(e.target.value); setDepartmentId(''); setProgramId(''); }} style={{maxWidth:220}}>
            <option value="">— Fakulta —</option>
            {(taxQ.data?.faculties||[]).map(f=> <option key={f.id} value={f.id}>{f.code} — {f.name}</option>)}
          </select>
          <select className="input" value={departmentId} onChange={e=>{ setDepartmentId(e.target.value); setProgramId(''); }} style={{maxWidth:220}}>
            <option value="">— Katedra —</option>
            {departmentsFiltered.map(d=> <option key={d.id} value={d.id}>{d.code} — {d.name}</option>)}
          </select>
          <select className="input" value={programId} onChange={e=>setProgramId(e.target.value)} style={{maxWidth:260}}>
            <option value="">— Študijný program —</option>
            {programsFiltered.map(p=> <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
          </select>
        </div>
      </Card>

      <Card>
        <div className="stack">
          {(listQ.data||[]).map(s => (
            <div key={s.id} className="row between" style={{alignItems:'center'}}>
              <div>
                <div className="title">{s.firstName} {s.lastName}</div>
                <div className="muted small">{s.email}</div>
                <div className="muted tiny">{s.faculty || '—'} • {s.department || '—'} • {s.programName || '—'}</div>
              </div>
              <div className="row gap">
                <select className="input" value={s.programId || ''} onChange={e=> updateM.mutate({ userId:s.id, programId: e.target.value||null })}>
                  <option value="">— Program —</option>
                  {(taxQ.data?.programs||[]).map(p=> <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
                </select>
                <input className="input" type="number" min={1} style={{maxWidth:100}} value={s.year||1} onChange={e=> updateM.mutate({ userId:s.id, year: Number(e.target.value)||1 })} />
              </div>
            </div>
          ))}
          {!listQ.data?.length && <div className="muted small">Žiadni študenti.</div>}
        </div>
      </Card>
    </div>
  );
}
