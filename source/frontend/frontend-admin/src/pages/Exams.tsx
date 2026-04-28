// src/pages/Exams.tsx
import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { api, getOrMock } from '../lib/api';
import { getActiveStudentId } from '../lib/session';
import type { Enrollment, ExamRegistration, ExamTerm } from '../lib/types';
import { mockEnrollments, mockExamTerms, mockExamRegs } from '../lib/mock';

type TermRow = ExamTerm & {
  courseCode?: string;
  courseName?: string;
  groupLabel?: string | null;
};

export default function ExamsPage() {
  const qc = useQueryClient();
  const studentId = getActiveStudentId();
  const [onlyMine, setOnlyMine] = useState(false);

  if (!studentId) return <p className="muted">Najprv sa prihlás v /login.</p>;

  // 1) Moje zápisy (kvôli offeringId a názvu predmetu)
  const enrollmentsQ = useQuery<Enrollment[]>({
    queryKey: ['my-enrollments', studentId],
    enabled: !!studentId,
    queryFn: () =>
      getOrMock<Enrollment[]>(
        `/enrollments?studentId=${studentId}`,
        () => mockEnrollments(studentId)
      ),
  });

  // 2) Moje registrácie (JWT; ak by si nebol prihlásený, API vráti 401)
  const myRegsQ = useQuery<ExamRegistration[]>({
    queryKey: ['my-exam-regs'],
    enabled: !!studentId,
    queryFn: async () => {
      try {
        const r = await api.get('/my/exam-registrations');
        return r.data as ExamRegistration[];
      } catch (e) {
        // fallback pre dev (bez backendu): mock
        return mockExamRegs(studentId);
      }
    },
  });

  // 3) Termíny pre všetky moje offeringy (public endpoint)
  const termsQ = useQuery<ExamTerm[]>({
    queryKey: ['exam-terms-for-me', studentId, enrollmentsQ.data?.length],
    enabled: !!studentId && (enrollmentsQ.data?.length ?? 0) > 0,
    queryFn: async () => {
      const offs = (enrollmentsQ.data ?? []).map((e) => e.offeringId);
      try {
        const all = await Promise.all(
          offs.map((id) =>
            api
              .get('/exam-terms', { params: { offeringId: id } })
              .then((r) => r.data as ExamTerm[])
          )
        );
        return all.flat();
      } catch {
        // fallback: zober termíny pre prvý offering z mocku
        return mockExamTerms(offs[0]);
      }
    },
  });

  // Map: offeringId -> course info (z enrollmentov)
  const offeringInfo = useMemo(() => {
    const m = new Map<string, { courseCode: string; courseName: string; groupLabel?: string | null }>();
    for (const e of enrollmentsQ.data ?? []) {
      const o = (e as any).offering;
      if (!o?.course) continue;
      m.set(e.offeringId, {
        courseCode: o.course.code ?? '—',
        courseName: o.course.name ?? '—',
        groupLabel: o.groupLabel ?? null,
      });
    }
    return m;
  }, [enrollmentsQ.data]);

  // Set termId-ov, na ktoré som prihlásený
  const myTermIds = useMemo(() => {
    return new Set((myRegsQ.data ?? []).map((r) => r.examTermId));
  }, [myRegsQ.data]);

  // Registrácia záznamy mapnuté podľa termínu (kvôli odhláseniu cez id)
  const regByTerm = useMemo(() => {
    const m = new Map<string, ExamRegistration>();
    (myRegsQ.data ?? []).forEach((r) => m.set(r.examTermId, r));
    return m;
  }, [myRegsQ.data]);

  // Termíny s obohatením o názov kurzu
  const rows: TermRow[] = useMemo(() => {
    return (termsQ.data ?? []).map((t) => {
      const info = offeringInfo.get(t.offeringId);
      return {
        ...t,
        courseCode: info?.courseCode,
        courseName: info?.courseName,
        groupLabel: info?.groupLabel ?? null,
      };
    });
  }, [termsQ.data, offeringInfo]);

  const filtered = useMemo(() => {
    if (!onlyMine) return rows;
    return rows.filter((t) => myTermIds.has(t.id));
  }, [rows, onlyMine, myTermIds]);

  async function register(termId: string) {
    try {
      await api.post('/my/exam-registrations', { examTermId: termId });
      // tichý refresh (bez alertov)
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['my-exam-regs'] }),
        qc.invalidateQueries({ queryKey: ['exam-terms-for-me'] }),
      ]);
    } catch (e) {
      console.error('register failed', e);
    }
  }

  async function unregister(termId: string) {
    const reg = regByTerm.get(termId);
    if (!reg) return;
    try {
      await api.delete(`/my/exam-registrations/${reg.id}`);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['my-exam-regs'] }),
        qc.invalidateQueries({ queryKey: ['exam-terms-for-me'] }),
      ]);
    } catch (e) {
      console.error('unregister failed', e);
    }
  }

  const loading = enrollmentsQ.isLoading || termsQ.isLoading || myRegsQ.isLoading;
  const error = enrollmentsQ.error || termsQ.error || myRegsQ.error;
  const totalOfferings = enrollmentsQ.data?.length ?? 0;

  return (
    <div className="stack">
      <h1>Skúšky</h1>
      <div className="muted small">Z predmetov, na ktoré si zapísaný: {totalOfferings}</div>

      <label className="row gap" style={{ alignItems: 'center' }}>
        <input
          type="checkbox"
          checked={onlyMine}
          onChange={(e) => setOnlyMine(e.target.checked)}
        />
        Zobraziť iba moje registrácie
      </label>

      <DataState loading={loading} error={error as any} empty={(filtered ?? []).length === 0}>
        {(filtered ?? []).map((t) => {
          const mine = myTermIds.has(t.id);
          const taken = t._count?.registrations ?? 0;
          const full = taken >= t.capacity;

          const when = new Date(t.date);
          const dateStr = when.toLocaleDateString();
          const timeStr = when.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

          return (
            <Card key={t.id}>
              <div className="row between">
                <div>
                  <div className="title">
                    {t.courseCode} — {t.courseName} {t.groupLabel ? `(${t.groupLabel})` : ''}
                  </div>
                  <div className="muted small">
                    {dateStr} {timeStr} • miestnosť {t.room ?? '—'} • kapacita {t.capacity} / {taken} {full && '• plné'}
                  </div>
                  {mine && <div className="pill green" style={{ marginTop: 8 }}>Si prihlásený</div>}
                </div>
                <div className="row gap">
                  {mine ? (
                    <button className="btn" onClick={() => unregister(t.id)}>Odhlásiť</button>
                  ) : (
                    <button className="btn" disabled={full} onClick={() => register(t.id)}>
                      {full ? 'Plné' : 'Prihlásiť sa'}
                    </button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </DataState>
    </div>
  );
}
