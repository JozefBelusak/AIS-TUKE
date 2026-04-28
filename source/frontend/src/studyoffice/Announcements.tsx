import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { api } from '../lib/api';
import { pushToast } from '../lib/toast';
import type { Announcement } from '../lib/types';

const severities = [
  { value: 'INFO', label: 'Info' },
  { value: 'WARN', label: 'Upozornenie' },
  { value: 'ALERT', label: 'Výstraha' },
];

export default function StudyOfficeAnnouncements() {
  const qc = useQueryClient();
  const listQ = useQuery<Announcement[]>({
    queryKey: ['announcements-manage'],
    queryFn: async () => (await api.get('/announcements/manage')).data,
  });

  const [form, setForm] = useState({ title: '', message: '', severity: 'INFO' });
  const createM = useMutation({
    mutationFn: async () => (await api.post('/announcements', form)).data,
    onSuccess: () => {
      pushToast('Oznámenie publikované.', 'success');
      setForm({ title: '', message: '', severity: 'INFO' });
      qc.invalidateQueries({ queryKey: ['announcements-manage'] });
    },
    onError: (e: any) => pushToast('❌ ' + (e?.response?.data?.message || e?.message), 'error'),
  });

  const toggleM = useMutation({
    mutationFn: async (payload: { id: string; active: boolean }) =>
      (await api.patch(`/announcements/${payload.id}`, { active: payload.active })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['announcements-manage'] }),
  });

  return (
    <div className="stack">
      <h1>Oznámenia pre študentov</h1>

      <Card>
        <div className="stack" style={{ gap: 12 }}>
          <div className="title">Nové oznámenie</div>
          <label className="stack small-gap">
            <span className="muted small">Nadpis</span>
            <input
              className="input"
              value={form.title}
              onChange={(e) => setForm((curr) => ({ ...curr, title: e.target.value }))}
            />
          </label>
          <label className="stack small-gap">
            <span className="muted small">Text</span>
            <textarea
              className="input"
              rows={3}
              value={form.message}
              onChange={(e) => setForm((curr) => ({ ...curr, message: e.target.value }))}
            />
          </label>
          <label className="stack small-gap">
            <span className="muted small">Typ</span>
            <select
              className="input"
              value={form.severity}
              onChange={(e) => setForm((curr) => ({ ...curr, severity: e.target.value }))}
            >
              {severities.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <button
            className="btn"
            onClick={() => createM.mutate()}
            disabled={createM.isPending || !form.title.trim() || !form.message.trim()}
          >
            {createM.isPending ? 'Publikujem…' : 'Publikovať'}
          </button>
        </div>
      </Card>

      <Card>
        <div className="title">Publikované oznámenia</div>
        <DataState loading={listQ.isLoading} error={listQ.error as any} empty={(listQ.data ?? []).length === 0}>
          <div className="stack" style={{ gap: 12 }}>
            {(listQ.data ?? []).map((ann) => (
              <div key={ann.id} className={`notice ${ann.severity === 'ALERT' ? 'danger' : ann.severity === 'WARN' ? 'warn' : 'info'}`}>
                <div className="row between">
                  <div>
                    <div className="title small">{ann.title}</div>
                    <div className="muted tiny">
                      {new Date(ann.createdAt).toLocaleString()} • {ann.active ? 'Aktívne' : 'Skryté'}
                    </div>
                  </div>
                  <button
                    className="btn ghost"
                    onClick={() => toggleM.mutate({ id: ann.id, active: !ann.active })}
                  >
                    {ann.active ? 'Deaktivovať' : 'Aktivovať'}
                  </button>
                </div>
                <p style={{ marginTop: 6 }}>{ann.message}</p>
              </div>
            ))}
          </div>
        </DataState>
      </Card>
    </div>
  );
}
