import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { api } from '../lib/api';
import { pushToast } from '../lib/toast';
import type { ThesisTopic } from '../lib/types';

export default function TeacherThesisManage() {
  const qc = useQueryClient();
  const topicsQ = useQuery<ThesisTopic[]>({
    queryKey: ['teacher-thesis-topics'],
    queryFn: async () => (await api.get('/teacher/thesis/topics')).data,
  });

  const [form, setForm] = useState({
    title: '',
    description: '',
    goals: '',
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      return api.post('/teacher/thesis/topics', {
        title: form.title,
        description: form.description,
        goals: form.goals,
      });
    },
    onSuccess: () => {
      setForm({ title: '', description: '', goals: '' });
      qc.invalidateQueries({ queryKey: ['teacher-thesis-topics'] });
      pushToast('Téma bola odoslaná na schválenie.', 'success');
    },
  });

  const decideMutation = useMutation({
    mutationFn: async ({ applicationId, status }: { applicationId: string; status: string }) =>
      api.post(`/teacher/thesis/applications/${applicationId}/decision`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teacher-thesis-topics'] });
    },
  });

  const topics = topicsQ.data ?? [];
  const orderedTopics = useMemo(
    () => topics.slice().sort((a, b) => new Date(b.createdAt ?? b.updatedAt ?? '').getTime() - new Date(a.createdAt ?? a.updatedAt ?? '').getTime()),
    [topics],
  );

  return (
    <div className="stack">
      <h1>Záverečné práce</h1>

      <Card>
        <div className="stack" style={{ gap: 8 }}>
          <div className="title">Vypísať novú tému</div>
          <input
            className="input"
            placeholder="Názov témy"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          />
          <textarea
            className="input"
            placeholder="Popis"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
          <textarea
            className="input"
            placeholder="Ciele"
            value={form.goals}
            onChange={(e) => setForm((f) => ({ ...f, goals: e.target.value }))}
          />
          <button
            className="btn"
            onClick={() => createMutation.mutate()}
            disabled={createMutation.isPending || !form.title}
          >
            {createMutation.isPending ? 'Ukladám…' : 'Odoslať na schválenie'}
          </button>
        </div>
      </Card>

      <DataState loading={topicsQ.isLoading} error={topicsQ.error as any} empty={!topics.length}>
        <div className="stack" style={{ gap: 12 }}>
          {orderedTopics.map((topic) => {
            const approved = topic.applications?.filter((a) => a.status === 'APPROVED').length ?? topic._count?.applications ?? 0;
            return (
              <Card key={topic.id}>
                <div className="row between">
                  <div>
                    <div className="title">{topic.title}</div>
                    <div className="muted small">
                      Stav: <strong>{topic.status}</strong> • Kapacita {approved}/{topic.capacity}
                    </div>
                  </div>
                  <div className="muted small">{new Date(topic.createdAt ?? topic.updatedAt ?? '').toLocaleDateString()}</div>
                </div>
                {topic.description && <p className="muted">{topic.description}</p>}
                {topic.goals && <p className="muted small">Ciele: {topic.goals}</p>}

                {(topic.applications ?? []).length > 0 && (
                  <div className="stack" style={{ marginTop: 12 }}>
                    <div className="muted small">Prihlášky</div>
                    {(topic.applications ?? []).map((app) => (
                      <div key={app.id} className="row between card" style={{ padding: 8 }}>
                        <div>
                          <div>
                            {app.student?.user?.lastName} {app.student?.user?.firstName}
                          </div>
                          <div className="muted small">{app.student?.user?.email}</div>
                        </div>
                        <div className="row gap">
                          <span className="pill">{app.status}</span>
                          {app.status === 'APPLIED' && (
                            <>
                              <button
                                className="btn"
                                onClick={() => decideMutation.mutate({ applicationId: app.id, status: 'APPROVED' })}
                              >
                                Schváliť
                              </button>
                              <button
                                className="btn secondary"
                                onClick={() => decideMutation.mutate({ applicationId: app.id, status: 'REJECTED' })}
                              >
                                Zamietnuť
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </DataState>
    </div>
  );
}
