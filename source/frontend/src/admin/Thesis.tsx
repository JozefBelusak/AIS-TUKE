import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { api } from '../lib/api';
import { pushToast } from '../lib/toast';
import type { ThesisTopic } from '../lib/types';

export default function AdminThesisPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('PENDING');
  const topicsQ = useQuery<ThesisTopic[]>({
    queryKey: ['admin-thesis', status],
    queryFn: async () => (await api.get('/admin/thesis/topics', { params: status ? { status } : {} })).data,
  });

  const mutation = useMutation({
    mutationFn: async ({ id, decision }: { id: string; decision: string }) =>
      api.post(`/admin/thesis/topics/${id}/decision`, { status: decision }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-thesis'] });
      pushToast('Rozhodnutie uložené.', 'success');
    },
  });

  return (
    <div className="stack">
      <div className="row between" style={{ alignItems: 'center' }}>
        <h1>Schvaľovanie tém</h1>
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 220 }}>
          <option value="">Všetky</option>
          <option value="PENDING">Čakajúce</option>
          <option value="APPROVED">Schválené</option>
          <option value="REJECTED">Zamietnuté</option>
        </select>
      </div>

      <DataState loading={topicsQ.isLoading} error={topicsQ.error as any} empty={(topicsQ.data ?? []).length === 0}>
        <div className="stack" style={{ gap: 12 }}>
          {(topicsQ.data ?? []).map((topic) => (
            <Card key={topic.id}>
              <div className="row between">
                <div>
                  <div className="title">{topic.title}</div>
                  <div className="muted small">
                    Vedúci: {topic.supervisor?.firstName} {topic.supervisor?.lastName} ({topic.supervisor?.email}) • Kapacita{' '}
                    {topic._count?.applications ?? 0}/{topic.capacity}
                  </div>
                </div>
                <span className="pill">{topic.status}</span>
              </div>
              {topic.description && <p className="muted">{topic.description}</p>}
              {topic.goals && <p className="muted small">Ciele: {topic.goals}</p>}
              <div className="row gap" style={{ marginTop: 12 }}>
                <button className="btn" onClick={() => mutation.mutate({ id: topic.id, decision: 'APPROVED' })}>
                  Schváliť
                </button>
                <button className="btn secondary" onClick={() => mutation.mutate({ id: topic.id, decision: 'REJECTED' })}>
                  Zamietnuť
                </button>
              </div>
            </Card>
          ))}
        </div>
      </DataState>
    </div>
  );
}
