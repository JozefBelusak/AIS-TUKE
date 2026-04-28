// src/pages/People.tsx
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Card from '../components/Card';
import { api } from '../lib/api';

type Person = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'STUDENT'|'TEACHER'|'STUDYOFFICE'|'HOUSINGOFFICE';
  dept?: string | null;
  program?: string | null;
  year?: number | null;
};

export default function PeoplePage() {
  const [q, setQ] = useState('');
  const searchQ = useQuery<Person[]>({
    queryKey: ['people', q],
    queryFn: async ()=> (await api.get('/people', { params: q? { q } : {} })).data,
  });

  const results = searchQ.data || [];

  return (
    <div className="stack">
      <h1>Ľudia</h1>
      <div className="row gap">
        <input className="input" placeholder="Hľadať meno alebo email…" value={q} onChange={(e)=>setQ(e.target.value)} style={{maxWidth: 360}} />
      </div>

      <Card>
        <div className="stack">
          {results.map(p => (
            <div key={p.id} className="row between">
              <div>
                <div className="title">{p.firstName} {p.lastName}</div>
                <div className="muted small">
                  {p.role === 'TEACHER' && p.dept ? (<span>{p.role} • {p.dept}</span>) : null}
                  {p.role === 'STUDENT' && (p.program || p.year) ? (<span>{p.role} • {p.program ?? ''} {p.year ? `(${p.year}. r.)` : ''}</span>) : null}
                  {(p.role === 'STUDYOFFICE' || p.role === 'HOUSINGOFFICE') ? (<span>{p.role}</span>) : null}
                </div>
              </div>
              <div className="pill">{p.email}</div>
            </div>
          ))}
          {!results.length && <div className="muted small">Zadaj hľadaný výraz pre zobrazenie výsledkov.</div>}
        </div>
      </Card>
    </div>
  );
}
