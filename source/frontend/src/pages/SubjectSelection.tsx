import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { api } from '../lib/api';
import { pushToast } from '../lib/toast';
import { Link } from 'react-router-dom';

type SubjectResponse = {
  term?: { id: string; year: number; season: string };
  windowOpen: boolean;
  entries: Array<{ courseId: string; code: string; name: string; credits: number; obligation: string; selected: boolean }>;
};

export default function SubjectSelectionPage() {
  const qc = useQueryClient();
  const termId = (typeof window !== 'undefined' && localStorage.getItem('ais.termId')) || '';

  const q = useQuery<SubjectResponse>({
    queryKey: ['subject-selection', termId],
    queryFn: async () => (await api.get('/study/subjects', { params: termId ? { termId } : {} })).data,
  });

  const selectM = useMutation({
    mutationFn: async (courseId: string) =>
      api.post('/study/subjects/select', { courseId, ...(termId ? { termId } : {}) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['subject-selection'] });
      pushToast('Predmet pridaný do výberu.', 'success');
    },
    onError: (e: any) => pushToast('❌ ' + (e?.response?.data?.message || e.message), 'error'),
  });
  const removeM = useMutation({
    mutationFn: async (courseId: string) =>
      api.delete(`/study/subjects/${courseId}`, { params: termId ? { termId } : {} }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['subject-selection'] });
      pushToast('Predmet bol odstránený z výberu.', 'success');
    },
    onError: (e: any) => pushToast('❌ ' + (e?.response?.data?.message || e.message), 'error'),
  });

  const entries = q.data?.entries ?? [];
  const required = useMemo(() => entries.filter((e) => e.obligation === 'P'), [entries]);
  const optional = useMemo(() => entries.filter((e) => e.obligation !== 'P'), [entries]);
  const selectedCount = entries.filter((e) => e.selected).length;

  const renderTable = (list: typeof entries, title: string) => (
    <Card key={title}>
      <div className="stack" style={{ gap: 4, marginBottom: 8 }}>
        <div className="title">{title}</div>
        <div className="muted small">{list.length} predmetov</div>
      </div>
      {list.length === 0 ? (
        <div className="muted small">Žiadne položky v tomto bloku kurikula.</div>
      ) : (
        <div className="table-wrap">
          <table className="table compact">
            <thead>
              <tr>
                <th>Kód</th>
                <th>Názov</th>
                <th>Kredity</th>
                <th>Stav</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((entry) => (
                <tr key={entry.courseId}>
                  <td>{entry.code}</td>
                  <td>{entry.name}</td>
                  <td>{entry.credits}</td>
                  <td>
                    {entry.selected ? (
                      <span className="pill green">Zapísaný</span>
                    ) : (
                      <span className="pill muted">Nezapísaný</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {entry.selected ? (
                      <button
                        className="btn ghost"
                        onClick={() => removeM.mutate(entry.courseId)}
                        disabled={removeM.isPending || !q.data?.windowOpen}
                      >
                        Odstrániť
                      </button>
                    ) : (
                      <button
                        className="btn"
                        onClick={() => selectM.mutate(entry.courseId)}
                        disabled={selectM.isPending || !q.data?.windowOpen}
                      >
                        Zapísať
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );

  return (
    <div className="stack">
      <div className="row between" style={{ alignItems: 'center', gap: 12 }}>
        <h1>Zápis predmetov</h1>
        {q.data?.term ? (
          <div className="pill accent">
            {q.data.term.year} {q.data.term.season === 'ZS' ? 'Zimný' : 'Letný'} semester
          </div>
        ) : null}
      </div>

      <Card>
        <div className="stack" style={{ gap: 8 }}>
          <div>
            Najprv si vyber predmety podľa svojho kurikula. Následne v kroku{' '}
            <Link to="/offerings">Zápis do rozvrhu</Link> priradíš konkrétne skupiny.
          </div>
          <div className="muted small">
            Aktuálny výber: <b>{selectedCount}</b> predmetov ·{' '}
            {q.data?.windowOpen ? (
              <span className="pill green">Okno je otvorené</span>
            ) : (
              <span className="pill">Okno je zatvorené</span>
            )}
          </div>
          {!q.data?.windowOpen ? (
            <div className="notice warn">Zápis predmetov je momentálne uzavretý. Výber sa nedá upravovať.</div>
          ) : null}
        </div>
      </Card>

      <DataState loading={q.isLoading} error={q.error} empty={false}>
        {required.length ? renderTable(required, 'Povinné predmety') : null}
        {optional.length ? renderTable(optional, 'Voliteľné predmety') : null}
        {!required.length && !optional.length && !q.isLoading ? (
          <Card>
            <div className="muted">Pre tento semester nemáš v kurikule žiadne predmety.</div>
          </Card>
        ) : null}
      </DataState>
    </div>
  );
}
