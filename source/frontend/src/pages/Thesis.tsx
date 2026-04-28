// src/pages/Thesis.tsx
import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { api } from '../lib/api';
import { pushToast } from '../lib/toast';
import type { ThesisApplication, ThesisTopic } from '../lib/types';

export default function ThesisPage() {
  const qc = useQueryClient();
  const topicsQ = useQuery<ThesisTopic[]>({
    queryKey: ['thesis-topics'],
    queryFn: async () => (await api.get('/thesis/topics')).data,
  });
  const applicationsQ = useQuery<ThesisApplication[]>({
    queryKey: ['thesis-applications'],
    queryFn: async () => (await api.get('/thesis/applications')).data,
  });

  const hasActive = useMemo(
    () => (applicationsQ.data ?? []).some((a) => a.status === 'APPLIED' || a.status === 'APPROVED'),
    [applicationsQ.data],
  );

  const applyMutation = useMutation({
    mutationFn: async (topicId: string) => api.post('/thesis/applications', { topicId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['thesis-applications'] });
      pushToast('Prihláška bola odoslaná.', 'success');
    },
  });

  return (
    <div className="stack">
      <h1>Záverečné práce</h1>

      <Card>
        <div className="row between" style={{ alignItems: 'center' }}>
          <div>
            <div className="title">Dostupné témy</div>
            <p className="muted small">Zobrazené sú len schválené témy s voľnou kapacitou.</p>
          </div>
        </div>
        <DataState loading={topicsQ.isLoading} error={topicsQ.error as any} empty={(topicsQ.data ?? []).length === 0}>
          <div className="stack" style={{ gap: 12 }}>
            {(topicsQ.data ?? []).map((topic) => {
              const approvedCount = topic._count?.applications ?? 0;
              const isFull = approvedCount >= topic.capacity;
              return (
                <div key={topic.id} className="card" style={{ padding: 12 }}>
                  <div className="row between">
                    <div>
                      <div className="title">{topic.title}</div>
                      <div className="muted small">
                        Vedúci: {topic.supervisorName || '—'} • Kapacita {approvedCount}/{topic.capacity}
                        {topic.department ? ` • ${topic.department}` : ''}
                      </div>
                    </div>
                    <div className="row gap">
                      <button
                        className="btn"
                        disabled={hasActive || isFull || applyMutation.isPending}
                        onClick={() => applyMutation.mutate(topic.id)}
                      >
                        Prihlásiť sa
                      </button>
                    </div>
                  </div>
                  {topic.description && <p className="muted" style={{ marginTop: 6 }}>{topic.description}</p>}
                  {topic.goals && (
                    <p className="muted small" style={{ marginTop: 4 }}>
                      Ciele: {topic.goals}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </DataState>
      </Card>

      <Card>
        <div className="title">Moje prihlášky</div>
        <DataState
          loading={applicationsQ.isLoading}
          error={applicationsQ.error as any}
          empty={(applicationsQ.data ?? []).length === 0}
        >
          <div className="stack" style={{ gap: 12 }}>
            {(applicationsQ.data ?? []).map((app) => (
              <div key={app.id} className="row between card" style={{ padding: 12 }}>
                <div>
                  <div className="title">{app.topic?.title}</div>
                  <div className="muted small">
                    Vedúci: {app.topic?.supervisor?.firstName} {app.topic?.supervisor?.lastName} • Stav:{' '}
                    <strong>{app.status}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </DataState>
      </Card>
    </div>
  );
}
