import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { api } from '../lib/api';

// Minimal types len pre túto stránku
type Course = { id: string; code: string; name: string; credits?: number };
type Term   = { id: string; year: number; season: string };
type Slot   = { id: string; weekday: string; startsAt: string; endsAt: string; room?: string; slotType: string };
type Offering = {
  id: string;
  courseId: string;
  termId: string;
  capacity: number;
  groupLabel?: string | null;
  course: Course;
  term: Term;
  slots: Slot[];
  _count?: { enrollments: number };
};

type RosterItem = {
  student: { id: string; email: string; firstName: string; lastName: string };
  grade: { id: string; ph: number; zh: number; total: number; grade: string } | null;
};

// jednoduchý prepočet písmena (len pre UX, source-of-truth robí server)
function toLetter(total: number): string {
  if (total >= 90) return 'A';
  if (total >= 80) return 'B';
  if (total >= 70) return 'C';
  if (total >= 60) return 'D';
  if (total >= 50) return 'E';
  return 'Fx';
}

export default function TeacherGrades() {
  const qc = useQueryClient();

  // 1) Načítaj moje offeringy v aktívnom semestri (ako učiteľ)
  const myOfferingsQ = useQuery<Offering[]>({
    queryKey: ['t-my-offerings'],
    queryFn: async () => (await api.get('/offerings/teacher/offerings')).data,
  });

  // vybraný offering
  const [offeringId, setOfferingId] = useState<string>('');

  // po načítaní vyber prvý
  useEffect(() => {
    if (!offeringId && (myOfferingsQ.data?.length ?? 0) > 0) {
      setOfferingId(myOfferingsQ.data![0].id);
    }
  }, [myOfferingsQ.data, offeringId]);

  // 2) Roster pre vybraný offering
  const rosterQ = useQuery<RosterItem[]>({
    queryKey: ['t-grades-roster', offeringId],
    enabled: !!offeringId,
    queryFn: async () =>
      (await api.get('/teacher/grades/roster', { params: { offeringId } })).data,
  });

  // lokálny stav editu bodov (PH, ZH) per študent
  type Draft = { ph: number; zh: number };
  const [drafts, setDrafts] = useState<Record<string, Draft>>({}); // key = studentId

  // keď sa zmení offering / roster, resetni drafty
  useEffect(() => {
    const init: Record<string, Draft> = {};
    for (const r of rosterQ.data ?? []) {
      init[r.student.id] = {
        ph: r.grade?.ph ?? 0,
        zh: r.grade?.zh ?? 0,
      };
    }
    setDrafts(init);
  }, [offeringId, rosterQ.data]);

  // 3) Uloženie jednej známky
  const saveOne = useMutation({
    mutationFn: async (p: { studentId: string; ph: number; zh: number }) => {
      return api.post('/teacher/grades', {
        offeringId,
        studentId: p.studentId,
        ph: p.ph,
        zh: p.zh,
      });
    },
    onSuccess: () => {
      // nenarúšaj UX popupmi, len refresh
      qc.invalidateQueries({ queryKey: ['t-grades-roster', offeringId] });
    },
    onError: (e: any) => {
      console.error('Save grade error:', e?.response?.data || e?.message || e);
    },
  });

  const selectedOffering = useMemo(
    () => (myOfferingsQ.data ?? []).find((o) => o.id === offeringId),
    [myOfferingsQ.data, offeringId]
  );
  const lectureOnly =
    selectedOffering?.slots?.length &&
    selectedOffering.slots.every((slot) => slot.slotType === 'LECTURE');

  const loading = myOfferingsQ.isLoading || rosterQ.isLoading;
  const error = myOfferingsQ.error || rosterQ.error;

  return (
    <div className="stack">
      <div className="row between" style={{ alignItems: 'center' }}>
        <h1>Hodnotenie</h1>
        <div className="muted small">
          {selectedOffering ? (
            <>
              {selectedOffering.course.code} — {selectedOffering.course.name}
              {selectedOffering.groupLabel ? ` (${selectedOffering.groupLabel})` : ''} •{' '}
              {selectedOffering.term.year} {selectedOffering.term.season}
            </>
          ) : (
            'Vyber ponuku'
          )}
        </div>
      </div>

      {lectureOnly && (
        <Card>
          <div className="notice info">
            Pre túto ponuku máš priradenú iba prednášku. Hodnotenie zapisuj až v skupinách, kde vedieme cvičenia.
          </div>
        </Card>
      )}

      {/* výber offeringu */}
      <div className="row gap" style={{ alignItems: 'center' }}>
        <label className="muted small" style={{ minWidth: 90 }}>Ponuka:</label>
        <select
          className="input"
          value={offeringId}
          onChange={(e) => setOfferingId(e.target.value)}
          style={{ maxWidth: 520 }}
        >
          {(myOfferingsQ.data ?? []).map((o) => (
            <option key={o.id} value={o.id}>
              {o.course.code} — {o.course.name}
              {o.groupLabel ? ` (${o.groupLabel})` : ''} • {o.term.year} {o.term.season}
            </option>
          ))}
        </select>
      </div>

      <DataState loading={loading} error={error as any} empty={lectureOnly || (rosterQ.data ?? []).length === 0}>
        {!lectureOnly && (
        <Card>
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl" style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
              <thead>
                <tr className="tr">
                  <th className="th" style={{ textAlign: 'left', padding: '10px 8px' }}>Študent</th>
                  <th className="th" style={{ textAlign: 'left', padding: '10px 8px', width: 110 }}>Email</th>
                  <th className="th" style={{ textAlign: 'left', padding: '10px 8px', width: 110 }}>PH (body)</th>
                  <th className="th" style={{ textAlign: 'left', padding: '10px 8px', width: 110 }}>ZH (body)</th>
                  <th className="th" style={{ textAlign: 'left', padding: '10px 8px', width: 120 }}>Súčet</th>
                  <th className="th" style={{ textAlign: 'left', padding: '10px 8px', width: 90 }}>Znamka</th>
                  <th className="th" style={{ width: 120 }}></th>
                </tr>
              </thead>
              <tbody>
                {(rosterQ.data ?? []).map((row) => {
                  const d = drafts[row.student.id] ?? { ph: 0, zh: 0 };
                  const total = (Number(d.ph) || 0) + (Number(d.zh) || 0);
                  const letter = toLetter(total);

                  return (
                    <tr key={row.student.id} className="tr">
                      <td className="td" style={{ padding: '10px 8px' }}>
                        <div className="title">
                          {row.student.lastName} {row.student.firstName}
                        </div>
                      </td>
                      <td className="td" style={{ padding: '10px 8px' }}>
                        <span className="small muted">{row.student.email}</span>
                      </td>
                      <td className="td" style={{ padding: '10px 8px' }}>
                        <input
                          className="input"
                          type="number"
                          min={0}
                          max={100}
                          value={d.ph}
                          onChange={(e) =>
                            setDrafts((curr) => ({
                              ...curr,
                              [row.student.id]: { ...curr[row.student.id], ph: Number(e.target.value) },
                            }))
                          }
                          style={{ maxWidth: 90 }}
                        />
                      </td>
                      <td className="td" style={{ padding: '10px 8px' }}>
                        <input
                          className="input"
                          type="number"
                          min={0}
                          max={100}
                          value={d.zh}
                          onChange={(e) =>
                            setDrafts((curr) => ({
                              ...curr,
                              [row.student.id]: { ...curr[row.student.id], zh: Number(e.target.value) },
                            }))
                          }
                          style={{ maxWidth: 90 }}
                        />
                      </td>
                      <td className="td" style={{ padding: '10px 8px' }}>
                        <b>{total}</b>
                      </td>
                      <td className="td" style={{ padding: '10px 8px' }}>
                        <div className="pill">{letter}</div>
                      </td>
                      <td className="td" style={{ padding: '10px 8px' }}>
                        <button
                          className="btn"
                          onClick={() => saveOne.mutate({ studentId: row.student.id, ph: d.ph, zh: d.zh })}
                          disabled={saveOne.isPending}
                          title="Uložiť"
                        >
                          {saveOne.isPending ? 'Ukladám…' : 'Uložiť'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
        )}
      </DataState>
    </div>
  );
}
