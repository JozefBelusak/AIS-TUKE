import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import { api } from '../lib/api';

type Department = { id:string; code:string; name:string };
type StudyProgram = { id:string; code:string; name:string; degree:string; departmentId:string };

type Taxonomy = { department: Department; programs: StudyProgram[] };
type StudentRow = { id:string; email:string; firstName:string; lastName:string; year:number|null; programId:string|null; programName:string|null; faculty:string|null; department:string|null };
type CreatedAccount = { user: { email: string }; temporaryPassword?: string };

export default function DepAdminStudents(){
  const qc = useQueryClient();
  const [q, setQ] = useState('');

  const taxQ = useQuery<Taxonomy>({ queryKey:['depadmin-taxonomy'], queryFn: async()=> (await api.get('/depadmin/taxonomy')).data });
  const listQ = useQuery<StudentRow[]>({ queryKey:['depadmin-students', q], queryFn: async()=> (await api.get('/depadmin/students', { params: { q: q||undefined } })).data });

  const [newStudent, setNewStudent] = useState({ firstName:'', lastName:'', year:1, programId:'' });
  const [tempInfo, setTempInfo] = useState<{ email: string; password: string } | null>(null);
  const slugify = (value?: string) =>
    (value || '')
      .normalize('NFD')
      .replace(/\p{Diacritic}+/gu, '')
      .replace(/[^a-zA-Z0-9]+/g, '.')
      .replace(/\.+/g, '.')
      .replace(/^\.|\.$/g, '')
      .toLowerCase();
  const emailPreview = useMemo(() => {
    const first = slugify(newStudent.firstName);
    const last = slugify(newStudent.lastName);
    const local = [first, last].filter(Boolean).join('.') || 'user';
    return `${local}@ais.tuke.sk`;
  }, [newStudent.firstName, newStudent.lastName]);

  const createM = useMutation<CreatedAccount>({
    mutationFn: async (p: { firstName:string; lastName:string; year:number; programId: string }) => {
      return (await api.post('/depadmin/students', p)).data;
    },
    onSuccess: (res)=> { qc.invalidateQueries({ queryKey:['depadmin-students'] }); setNewStudent({ firstName:'', lastName:'', year:1, programId:'' }); if (res.temporaryPassword) setTempInfo({ email: res.user.email, password: res.temporaryPassword }); },
  });

  return (
    <div className="stack">
      <h1>Študenti katedry</h1>

      <Card>
        <div className="row gap" style={{flexWrap:'wrap'}}>
          <input className="input" placeholder="Hľadať meno/email" value={q} onChange={e=>setQ(e.target.value)} style={{maxWidth:240}} />
          <div className="muted small">{taxQ.data?.department?.code} · {taxQ.data?.department?.name}</div>
        </div>
      </Card>

      <Card>
        <div className="title" style={{marginBottom:8}}>Vytvoriť študenta</div>
        <div className="row gap" style={{flexWrap:'wrap'}}>
          <input className="input" placeholder="Meno" value={newStudent.firstName} onChange={e=>setNewStudent(s=>({...s, firstName:e.target.value}))} style={{maxWidth:160}} />
          <input className="input" placeholder="Priezvisko" value={newStudent.lastName} onChange={e=>setNewStudent(s=>({...s, lastName:e.target.value}))} style={{maxWidth:180}} />
          <div className="muted small">Email: <strong>{emailPreview}</strong></div>
          <input className="input" type="number" min={1} placeholder="Ročník" value={newStudent.year} onChange={e=>setNewStudent(s=>({...s, year:Number(e.target.value)||1}))} style={{maxWidth:120}} />
          <select className="input" value={newStudent.programId} onChange={e=>setNewStudent(s=>({...s, programId:e.target.value}))} style={{minWidth: 260}}>
            <option value="">– Študijný program –</option>
            {(taxQ.data?.programs||[]).map(p=> <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
          </select>
          <button className="btn" onClick={()=> newStudent.programId && createM.mutate({ ...newStudent, programId: newStudent.programId })} disabled={createM.isPending || !newStudent.programId || !newStudent.firstName || !newStudent.lastName}>Vytvoriť</button>
        </div>
        {tempInfo && (
          <div className="notice info" style={{ marginTop: 12 }}>
            Dočasné heslo pre <strong>{tempInfo.email}</strong>: <code>{tempInfo.password}</code>
          </div>
        )}
      </Card>

      <Card>
        <div className="stack">
          {(listQ.data||[]).map(s => (
            <div key={s.id} className="row between" style={{alignItems:'center'}}>
              <div>
                <div className="title">{s.firstName} {s.lastName}</div>
                <div className="muted small">{s.email}</div>
                <div className="muted tiny">{s.department || '–'} · {s.programName || '–'}</div>
              </div>
            </div>
          ))}
          {!listQ.data?.length && <div className="muted small">Žiadni študenti.</div>}
        </div>
      </Card>
    </div>
  );
}
