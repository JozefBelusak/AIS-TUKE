
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import Card from '../components/Card';
import { api } from '../lib/api';

type ResetUser = { id: string; email: string; firstName?: string; lastName?: string };

export default function AdminHome(){
  const pendingQ = useQuery<ResetUser[]>({
    queryKey: ['admin-users-resets'],
    queryFn: async () => (await api.get('/admin/users', { params: { needsReset: 'true' } })).data,
  });

  const pending = pendingQ.data ?? [];

  return (
    <div className="stack">
      <h1>Admin – Panel</h1>
      <p className="muted">Vytvárajte ponuky, priraďujte učiteľov, spravujte rozvrhy.</p>

      <Card className={pending.length ? 'card alert' : undefined}>
        <div className="row between" style={{ alignItems: 'center' }}>
          <div>
            <div className="title">Žiadosti o reset hesla</div>
            <div className="muted small">
              {pending.length ? `${pending.length} požiadavky čakajú na reakciu` : 'Žiadne aktívne požiadavky.'}
            </div>
          </div>
          {pending.length ? (
            <div className="pill accent" style={{ fontWeight: 600 }}>
              ⚠ {pending.length} čaká
            </div>
          ) : null}
        </div>
        {pending.length ? (
          <div className="stack" style={{ marginTop: 16 }}>
            {pending.map((u) => (
              <div key={u.id} className="row between" style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
                <div>
                  <div className="title small">{[u.firstName, u.lastName].filter(Boolean).join(' ') || u.email}</div>
                  <div className="muted small">{u.email}</div>
                </div>
                <div className="pill danger tiny">Čaká reset</div>
              </div>
            ))}
          </div>
        ) : null}
      </Card>
    </div>
  );
}
