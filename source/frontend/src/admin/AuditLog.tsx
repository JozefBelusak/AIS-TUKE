import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Card from '../components/Card';
import { T, TH, TR, TD } from '../components/Table';
import DataState from '../components/DataState';
import { getOrMock } from '../lib/api';
import { mockAuditEvents } from '../lib/mock';

type AuditEvent = {
  id: string;
  timestamp: string; // ISO
  userId: string;
  userEmail: string;
  role: 'STUDENT'|'TEACHER'|'STUDYOFFICE'|'ADMIN'|'SYSTEM';
  action: string;
  entity: string;
  entityId: string;
  diff?: string;
};

export default function AdminAudit(){
  const [q, setQ] = useState('');
  const [action, setAction] = useState('');
  const [entity, setEntity] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const eventsQ = useQuery<AuditEvent[]>({
    queryKey: ['admin-audit'],
    queryFn: async () => await getOrMock('/admin/audit', mockAuditEvents),
  });

  const filtered = useMemo(()=>{
    let items = eventsQ.data ?? [];
    if (q) {
      const s = q.toLowerCase();
      items = items.filter(e =>
        e.userEmail.toLowerCase().includes(s) ||
        e.action.toLowerCase().includes(s) ||
        e.entity.toLowerCase().includes(s) ||
        e.entityId.toLowerCase().includes(s)
      );
    }
    if (action) items = items.filter(e => e.action === action);
    if (entity) items = items.filter(e => e.entity === entity);
    if (from) items = items.filter(e => new Date(e.timestamp) >= new Date(from));
    if (to) items = items.filter(e => new Date(e.timestamp) <= new Date(to));
    return items;
  }, [eventsQ.data, q, action, entity, from, to]);

  const actions = useMemo(()=>Array.from(new Set((eventsQ.data||[]).map(e=>e.action))).sort(), [eventsQ.data]);
  const entities = useMemo(()=>Array.from(new Set((eventsQ.data||[]).map(e=>e.entity))).sort(), [eventsQ.data]);

  return (
    <div className="stack">
      <h1>Audit log</h1>
      <div className="row gap" style={{alignItems:'center', flexWrap:'wrap'}}>
        <input className="input" placeholder="Hľadať (email, akcia, entita, ID)" value={q} onChange={e=>setQ(e.target.value)} style={{minWidth:260}}/>
        <select className="input" value={action} onChange={e=>setAction(e.target.value)}>
          <option value="">— Akcia —</option>
          {actions.map(a=> <option key={a} value={a}>{a}</option>)}
        </select>
        <select className="input" value={entity} onChange={e=>setEntity(e.target.value)}>
          <option value="">— Entita —</option>
          {entities.map(x=> <option key={x} value={x}>{x}</option>)}
        </select>
        <input className="input" type="datetime-local" value={from} onChange={e=>setFrom(e.target.value)} />
        <input className="input" type="datetime-local" value={to} onChange={e=>setTo(e.target.value)} />
      </div>

      <Card>
        <DataState loading={eventsQ.isLoading} error={eventsQ.error} empty={!filtered.length}>
          <T>
            <thead>
              <TR>
                <TH>Čas</TH>
                <TH>Používateľ</TH>
                <TH>Rola</TH>
                <TH>Akcia</TH>
                <TH>Entita</TH>
                <TH>Entity ID</TH>
                <TH>Detail</TH>
              </TR>
            </thead>
            <tbody>
              {filtered.map(ev => (
                <TR key={ev.id}>
                  <TD>{new Date(ev.timestamp).toLocaleString()}</TD>
                  <TD>{ev.userEmail}</TD>
                  <TD>{ev.role}</TD>
                  <TD>{ev.action}</TD>
                  <TD>{ev.entity}</TD>
                  <TD>{ev.entityId}</TD>
                  <TD>
                    {ev.diff ? (
                      <details>
                        <summary>Zobraziť</summary>
                        <pre className="code" style={{whiteSpace:'pre-wrap'}}>{ev.diff}</pre>
                      </details>
                    ) : '—'}
                  </TD>
                </TR>
              ))}
            </tbody>
          </T>
        </DataState>
      </Card>
    </div>
  );
}

