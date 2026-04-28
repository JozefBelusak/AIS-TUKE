import React, { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import { api } from '../lib/api';

type TeacherRow = {
  user: { id: string; email: string; firstName: string; lastName: string };
  dept: string;
};
type CreatedAccount = { user: { email: string }; temporaryPassword?: string };

export default function DepAdminTeachers(){
  const qc = useQueryClient();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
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
    const first = slugify(firstName);
    const last = slugify(lastName);
    const local = [first, last].filter(Boolean).join('.') || 'user';
    return `${local}@ais.tuke.sk`;
  }, [firstName, lastName]);

  const listQ = useQuery<TeacherRow[]>({ queryKey: ['depadmin-teachers'], queryFn: async()=> (await api.get('/depadmin/teachers')).data });

  const createM = useMutation<CreatedAccount>({
    mutationFn: async (p: { firstName?: string; lastName?: string }) => (await api.post('/depadmin/teachers', p)).data,
    onSuccess: (res)=> {
      qc.invalidateQueries({ queryKey:['depadmin-teachers'] });
      setFirstName(''); setLastName('');
      if (res.temporaryPassword) {
        setTempInfo({ email: res.user.email, password: res.temporaryPassword });
      }
    },
  });

  return (
    <div className="stack">
      <h1>Učitelia katedry</h1>

      <Card>
        <div className="title" style={{marginBottom:8}}>Vytvoriť učiteľa</div>
        <div className="row gap" style={{flexWrap:'wrap'}}>
          <input className="input" placeholder="Meno" value={firstName} onChange={e=>setFirstName(e.target.value)} style={{maxWidth:160}} />
          <input className="input" placeholder="Priezvisko" value={lastName} onChange={e=>setLastName(e.target.value)} style={{maxWidth:180}} />
          <div className="muted small">Email: <strong>{emailPreview}</strong></div>
          <button className="btn" onClick={()=> createM.mutate({ firstName, lastName })} disabled={createM.isPending || !firstName || !lastName}>Vytvoriť</button>
        </div>
        {tempInfo && (
          <div className="notice info" style={{ marginTop: 12 }}>
            Dočasné heslo pre <strong>{tempInfo.email}</strong>: <code>{tempInfo.password}</code>
          </div>
        )}
      </Card>

      <Card>
        <div className="stack">
          {(listQ.data ?? []).map((t) => (
            <div key={t.user.id} className="row between">
              <div>
                <div className="title">{t.user.firstName} {t.user.lastName}</div>
                <div className="muted small">{t.user.email} · {t.dept}</div>
              </div>
            </div>
          ))}
          {!listQ.data?.length && <div className="muted small">Žiadni učitelia.</div>}
        </div>
      </Card>
    </div>
  );
}
