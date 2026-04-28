
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Card from '../components/Card';
import { api } from '../lib/api';

type TeacherRow = {
  user: { id: string; email: string; firstName: string; lastName: string };
  dept: string;
};

export default function AdminTeachers(){
  const [dept, setDept] = useState('');
  const q = useQuery<TeacherRow[]>({
    queryKey: ['admin-teachers', dept],
    queryFn: async () => (await api.get('/admin/teachers', { params: dept ? { dept } : {} })).data,
  });

  return (
    <div className="stack">
      <h1>Učitelia</h1>
      <div className="row gap">
        <input className="input" placeholder="Filter podľa katedry (napr. KPI)" value={dept} onChange={e=>setDept(e.target.value)} style={{maxWidth:240}}/>
      </div>

      <Card>
        <div className="stack">
          {(q.data ?? []).map((t) => (
            <div key={t.user.id} className="row between">
              <div>
                <div className="title">{t.user.firstName} {t.user.lastName}</div>
                <div className="muted small">{t.user.email} • {t.dept}</div>
              </div>
            </div>
          ))}
          {!q.data?.length && <div className="muted small">Žiadni učitelia.</div>}
        </div>
      </Card>
    </div>
  );
}
