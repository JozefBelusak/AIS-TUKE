// src/pages/Grades.tsx
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Enrollment, Offering } from '../lib/types';
import { getOrMock, api } from '../lib/api';
import { mockEnrollments } from '../lib/mock';
import { getActiveStudentId } from '../lib/session';
import DataState from '../components/DataState';
import Card from '../components/Card';

// Minimálny typ zodpovedajúci backendu /my/grades
type GradeRec = {
  id: string;
  offeringId: string;
  ph: number;
  zh: number;
  total: number;
  grade: string;          // "A".."Fx"
  updatedAt?: string;
  offering?: Offering;    // BE ho posiela, ale pre istotu optional
};

type Row = {
  offeringId: string;
  courseCode: string;
  courseName: string;
  credits: number;
  termLabel: string;
  offering?: Offering; // pre detail panel
};

function fmtSlot(s?: { weekday?: string; startsAt?: string; endsAt?: string; room?: string; slotType?: string }) {
  if (!s) return '—';
  const w = s.weekday ?? '—';
  const t = s.startsAt && s.endsAt ? `${s.startsAt}–${s.endsAt}` : '—';
  const r = s.room ? ` • ${s.room}` : '';
  const k = s.slotType ? ` • ${s.slotType}` : '';
  return `${w} ${t}${r}${k}`;
}

export default function GradesPage() {
  const studentId = getActiveStudentId();
  const [openId, setOpenId] = useState<string | null>(null);
  if (!studentId) return <p className="muted">Najprv sa prihlás v /login.</p>;

  // Všetky offerings (na detail a join)
  const offeringsQ = useQuery<Offering[]>({
    queryKey: ['offerings'],
    queryFn: async () => (await api.get('/offerings')).data,
  });

  // Moje zápisy
  const enrollmentsQ = useQuery<Enrollment[]>({
    queryKey: ['my-enrollments', studentId],
    enabled: !!studentId,
    queryFn: () =>
      getOrMock<Enrollment[]>(
        `/enrollments?studentId=${studentId}`,
        () => mockEnrollments(studentId!)
      ),
  });

  // Moje známky – pravidelné obnovenie, aby sa zmena od učiteľa prejavila bez reloadu
  const gradesQ = useQuery<GradeRec[]>({
    queryKey: ['my-grades', studentId],
    enabled: !!studentId,
    queryFn: async () => (await api.get('/my/grades')).data,
    refetchInterval: 5000, // každých 5s jemne obnov
  });

  const offeringById = useMemo(() => {
    const m = new Map<string, Offering>();
    (offeringsQ.data ?? []).forEach((o) => m.set(o.id, o));
    return m;
  }, [offeringsQ.data]);

  // Premapuj zápisy -> riadky tabuľky
  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    for (const e of (enrollmentsQ.data ?? [])) {
      const off = (e as any).offering ?? offeringById.get(e.offeringId);
      if (!off) continue;
      out.push({
        offeringId: off.id,
        courseCode: off.course?.code ?? '—',
        courseName: off.course?.name ?? '—',
        credits: off.course?.credits ?? 0,
        termLabel: `${off.term?.year ?? ''} ${off.term?.season ?? ''}`.trim(),
        offering: off,
      });
    }
    out.sort((a, b) => a.courseCode.localeCompare(b.courseCode));
    return out;
  }, [enrollmentsQ.data, offeringById]);

  // Index známok podľa offeringId
  const gradeByOffering = useMemo(() => {
    const m = new Map<string, GradeRec>();
    (gradesQ.data ?? []).forEach(g => m.set(g.offeringId, g));
    return m;
  }, [gradesQ.data]);

  const totalCredits = useMemo(
    () => rows.reduce((s, r) => s + (r.credits || 0), 0),
    [rows]
  );

  const loading = offeringsQ.isLoading || enrollmentsQ.isLoading || gradesQ.isLoading;
  const error = offeringsQ.error || enrollmentsQ.error || gradesQ.error;

  return (
    <div className="stack">
      <div className="row between" style={{ alignItems: 'center' }}>
        <h1>Moje predmety</h1>
        <div className="row gap">
          <div className="pill">Predmety: <b style={{ marginLeft: 6 }}>{rows.length}</b></div>
          <div className="pill">Kredity (zapísané): <b style={{ marginLeft: 6 }}>{totalCredits}</b></div>
        </div>
      </div>

      <DataState loading={loading} error={error as any} empty={rows.length === 0}>
        <Card>
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl" style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
              <thead>
                <tr className="tr">
                  <th className="th" style={{ textAlign: 'left', padding: '10px 8px' }}>Predmet</th>
                  <th className="th" style={{ textAlign: 'left', padding: '10px 8px', width: 80 }}>Kr.</th>
                  <th className="th" style={{ textAlign: 'left', padding: '10px 8px', width: 120 }}>Semester</th>
                  <th className="th" style={{ textAlign: 'left', padding: '10px 8px', width: 140 }}>Stav</th>
                  <th className="th" style={{ textAlign: 'left', padding: '10px 8px', width: 80 }}>PH</th>
                  <th className="th" style={{ textAlign: 'left', padding: '10px 8px', width: 80 }}>ZH</th>
                  <th className="th" style={{ textAlign: 'left', padding: '10px 8px', width: 90 }}>Súčet</th>
                  <th className="th" style={{ textAlign: 'left', padding: '10px 8px', width: 90 }}>Zn.</th>
                  <th className="th" style={{ width: 90 }}></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const isOpen = openId === r.offeringId;
                  const off = r.offering;
                  const lecture = off?.slots?.find(s => s.slotType === 'LECTURE');
                  const labs = (off?.slots ?? []).filter(s => s.slotType === 'LAB' || s.slotType === 'SEMINAR');

                  const g = gradeByOffering.get(r.offeringId);
                  const ph = g?.ph ?? 0;
                  const zh = g?.zh ?? 0;
                  const total = g?.total ?? (ph + zh);
                  const letter = g?.grade ?? '—';
                  const updated = g?.updatedAt ? new Date(g.updatedAt).toLocaleString() : null;

                  return (
                    <>
                      <tr key={r.offeringId} className="tr">
                        <td className="td" style={{ padding: '10px 8px' }}>
                          <div className="title">{r.courseCode} — {r.courseName}</div>
                          {updated && (
                            <div className="muted tiny" style={{ marginTop: 2 }}>
                              Aktualizované: {updated}
                            </div>
                          )}
                        </td>
                        <td className="td" style={{ padding: '10px 8px' }}>{r.credits}</td>
                        <td className="td" style={{ padding: '10px 8px' }}>{r.termLabel || '—'}</td>
                        <td className="td" style={{ padding: '10px 8px' }}>{g ? 'Hodnotené (prebieha)' : 'Zapísaný'}</td>
                        <td className="td" style={{ padding: '10px 8px' }}>{ph}</td>
                        <td className="td" style={{ padding: '10px 8px' }}>{zh}</td>
                        <td className="td" style={{ padding: '10px 8px' }}><b>{total}</b></td>
                        <td className="td" style={{ padding: '10px 8px' }}>
                          {g ? <div className="pill">{letter}</div> : <span className="muted">—</span>}
                        </td>
                        <td className="td" style={{ padding: '10px 8px' }}>
                          <button
                            className="btn ghost"
                            onClick={() => setOpenId(isOpen ? null : r.offeringId)}
                            title={isOpen ? 'Skryť detaily' : 'Zobraziť detaily'}
                          >
                            {isOpen ? 'Skryť' : 'Detail'}
                          </button>
                        </td>
                      </tr>

                      {isOpen && (
                        <tr className="tr">
                          <td className="td" colSpan={9} style={{ padding: '0 8px 12px 8px' }}>
                            <div className="muted small">
                              <div><b>Kapacita:</b> {off?.capacity ?? '—'}</div>
                              <div style={{ marginTop: 6 }}><b>Prednáška:</b> {fmtSlot(lecture)}</div>
                              <div style={{ marginTop: 6 }}>
                                <b>Cvičenia:</b>
                                {labs.length ? (
                                  <ul style={{ margin: '6px 0 0 18px' }}>
                                    {labs.map(s => <li key={s.id}>{fmtSlot(s)}</li>)}
                                  </ul>
                                ) : ' —'}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </DataState>
    </div>
  );
}
