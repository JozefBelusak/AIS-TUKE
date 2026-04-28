// src/pages/Offerings.tsx
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Enrollment, Offering, Slot } from '../lib/types';
import { api } from '../lib/api';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { getActiveStudentId } from '../lib/session';

type CourseGroup = {
  courseId: string;
  courseCode: string;
  courseName: string;
  credits?: number;
  lecture?: Slot;
  labs: Array<{
    offeringId: string;
    groupLabel: string | null;
    slot?: Slot;
    capacity?: number | null;
    taken: number;
  }>;
};

const byTime = (a?: Slot, b?: Slot) => {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a.startsAt.localeCompare(b.startsAt);
};
const first = <T,>(arr: T[]) => (arr && arr.length ? arr[0] : undefined);
const pickLecture = (slots: Slot[]) =>
  first([...slots.filter(s => s.slotType === 'LECTURE')].sort(byTime));
const pickLab = (slots: Slot[]) =>
  first([...slots.filter(s => s.slotType === 'LAB' || s.slotType === 'SEMINAR')].sort(byTime));

export default function OfferingsPage() {
  const qc = useQueryClient();
  const studentId = getActiveStudentId();

  const [q, setQ] = useState('');
  const [showMine, setShowMine] = useState(false);
  const [choice, setChoice] = useState<Record<string, string>>({}); // courseId -> chosen offeringId

  // všetky ponuky v aktívnom semestri
  const offeringsQ = useQuery<Offering[]>({
    queryKey: ['offerings'],
    queryFn: async () => (await api.get('/offerings')).data,
  });

  // moje zápisy (iba ak vieme kto som)
  const mineQ = useQuery<Enrollment[]>({
    queryKey: ['my-enrollments', studentId],
    enabled: !!studentId,
    queryFn: async () =>
      (await api.get('/enrollments', { params: { studentId } })).data,
  });

  // mutácia: zápis do vybranej skupiny (offeringId)
  const enroll = useMutation({
    mutationFn: async (offeringId: string) => {
      if (!studentId) throw new Error('Najprv sa prihlás v /login.');
      return api.post('/enrollments', { offeringId, studentId });
    },
    onSuccess: () => {
      // bez popupu – len refetch
      qc.invalidateQueries({ queryKey: ['my-enrollments'] });
      qc.invalidateQueries({ queryKey: ['offerings'] });
    },
    onError: (e: any) => {
      // žiadne alerty, len tiché zalogovanie (môžeš neskôr nahradiť toastom)
      console.error('Enroll error:', e?.response?.data?.message || e?.message || e);
    },
  });

  // odvodené polia (obrana voči null/undefined)
  const allOfferings = Array.isArray(offeringsQ.data) ? offeringsQ.data : [];
  const myEnrollments = Array.isArray(mineQ.data) ? mineQ.data : [];

  // pomocná mapa: offeringId -> offering (pre rýchle lookupy)
  const offeringById = useMemo(() => {
    const m = new Map<string, Offering>();
    for (const o of allOfferings) m.set(o.id, o);
    return m;
  }, [allOfferings]);

  // zoznam offeringId, ktoré mám zapísané
  const myOfferingIds = useMemo(() => new Set(myEnrollments.map(e => e.offeringId)), [myEnrollments]);

  // zoznam courseId, ktoré mám zapísané (ak backend neposiela e.offering, dopočítame podľa offeringId)
  const myCourseIds = useMemo(() => {
    const set = new Set<string>();
    for (const e of myEnrollments) {
      const courseId = e.offering?.courseId ?? offeringById.get(e.offeringId)?.courseId;
      if (courseId) set.add(courseId);
    }
    return set;
  }, [myEnrollments, offeringById]);

  // súčet kreditov z mojich zápisov (fallback: nájsť offering a z neho course.credits)
  const totalCredits = useMemo(() => {
    let sum = 0;
    for (const e of myEnrollments) {
      const credits =
        e.offering?.course?.credits ??
        offeringById.get(e.offeringId)?.course?.credits ??
        0;
      sum += credits;
    }
    return sum;
  }, [myEnrollments, offeringById]);

  // fulltext filter (kód/názov) – filtrujeme najprv offerings
  const filteredOfferings = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return allOfferings;
    return allOfferings.filter(
      (o) =>
        o.course.code.toLowerCase().includes(needle) ||
        o.course.name.toLowerCase().includes(needle)
    );
  }, [allOfferings, q]);

  // zgrupovanie podľa kurzu (1 riadok = kurz; prednáška (1x), cvičenia (viac možností))
  const grouped = useMemo<CourseGroup[]>(() => {
    const map = new Map<string, CourseGroup>();

    for (const o of filteredOfferings) {
      const key = o.courseId;
      const g = map.get(key) || {
        courseId: key,
        courseCode: o.course.code,
        courseName: o.course.name,
        credits: o.course.credits,
        lecture: undefined,
        labs: [],
      };

      // vyber najskoršiu prednášku pre predmet
      const candLecture = pickLecture(o.slots);
      if (candLecture) {
        g.lecture = [g.lecture, candLecture].sort(byTime)[0] || candLecture;
      }

      // každá offering (skupina) ide ako jedna voľba cvičenia
      const labSlot = pickLab(o.slots);
      g.labs.push({
        offeringId: o.id,
        groupLabel: o.groupLabel ?? null,
        slot: labSlot,
        capacity: o.capacity ?? null,
        taken: o._count?.enrollments ?? 0,
      });

      map.set(key, g);
    }

    const arr = Array.from(map.values());
    arr.forEach((g) => g.labs.sort((a, b) => byTime(a.slot, b.slot)));
    return arr.sort((a, b) => a.courseCode.localeCompare(b.courseCode));
  }, [filteredOfferings]);

  // skry tie kurzy, ktoré už mám zapísané (ak prepínač nie je zapnutý)
  const visibleGroups = useMemo(() => {
    if (showMine) return grouped;
    return grouped.filter(g => !myCourseIds.has(g.courseId));
  }, [grouped, showMine, myCourseIds]);

  return (
    <div className="stack">
      <div className="row between" style={{ alignItems: 'center', gap: 12 }}>
        <h1>Voľné ponuky</h1>
        <div className="pill" title="Súčet kreditov zo zapísaných kurzov">
          Kredity (zapísané): <b style={{ marginLeft: 6 }}>{totalCredits}</b>
        </div>
      </div>

      {/* Toolbar */}
      <div className="row between" style={{ gap: 12 }}>
        <input
          className="input"
          placeholder="Hľadať (kód / názov)…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ maxWidth: 380 }}
        />
        <label className="small muted" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input
            type="checkbox"
            checked={showMine}
            onChange={(e) => setShowMine(e.target.checked)}
          />
          Zobraziť aj zapísané kurzy
        </label>
      </div>

      <DataState
        loading={offeringsQ.isLoading || mineQ.isLoading}
        error={offeringsQ.error || mineQ.error}
        empty={visibleGroups.length === 0}
      >
        {visibleGroups.map((g) => {
          const enrolledOfferingId = myEnrollments.find(
            (e) => (e.offering?.courseId ?? offeringById.get(e.offeringId)?.courseId) === g.courseId
          )?.offeringId;
          const isEnrolledInCourse = !!enrolledOfferingId;

          // vybrané cvičenie (ak už som zapísaný, vyber túto skupinu; inak prvú voľnú)
          const selected =
            choice[g.courseId] ??
            (isEnrolledInCourse ? enrolledOfferingId! : g.labs[0]?.offeringId);

          const selectedLab = g.labs.find((l) => l.offeringId === selected);

          return (
            <Card key={g.courseId}>
              <div className="row between">
                <div>
                  <div className="title">
                    {g.courseCode} — {g.courseName}{' '}
                    {typeof g.credits === 'number' ? (
                      <span className="muted small">• {g.credits} kr.</span>
                    ) : null}
                  </div>

                  {g.lecture && (
                    <div className="muted small" style={{ marginTop: 4 }}>
                      Prednáška: {g.lecture.weekday} {g.lecture.startsAt}–{g.lecture.endsAt}
                      {g.lecture.room ? ` • miestnosť ${g.lecture.room}` : ''}
                    </div>
                  )}

                  <div className="row gap" style={{ marginTop: 8, flexWrap: 'wrap' }}>
                    <label className="small muted" style={{ alignSelf: 'center' }}>
                      Cvičenie:
                    </label>
                    <select
                      className="input"
                      value={selected}
                      onChange={(e) =>
                        setChoice((c) => ({ ...c, [g.courseId]: e.target.value }))
                      }
                      disabled={isEnrolledInCourse}
                      style={{ maxWidth: 420 }}
                    >
                      {g.labs.map((l) => {
                        const full =
                          typeof l.capacity === 'number' && l.taken >= l.capacity;
                        const label =
                          `${l.groupLabel ?? '—'} ` +
                          (l.slot
                            ? `• ${l.slot.weekday} ${l.slot.startsAt}–${l.slot.endsAt}` +
                              (l.slot.room ? ` • ${l.slot.room}` : '')
                            : '');
                        const cap =
                          typeof l.capacity === 'number'
                            ? ` (kap. ${l.capacity} / ${l.taken}${l.taken >= (l.capacity ?? 0) ? ' • plné' : ''})`
                            : '';

                        return (
                          <option key={l.offeringId} value={l.offeringId} disabled={full}>
                            {label}{cap}
                          </option>
                        );
                      })}
                    </select>

                    {isEnrolledInCourse && (
                      <div className="pill green" title="Už máš zápis v jednej zo skupín tohto kurzu">
                        Zapísané
                      </div>
                    )}
                  </div>
                </div>

                <div className="row gap">
                  {/* Skryť tlačidlo, ak už mám tento predmet zapísaný */}
                  {!isEnrolledInCourse && (
                    <button
                      className="btn"
                      onClick={() => selected && enroll.mutate(selected)}
                      disabled={
                        enroll.isPending ||
                        !selectedLab ||
                        (typeof selectedLab?.capacity === 'number' &&
                          (selectedLab?.taken ?? 0) >= (selectedLab?.capacity ?? 0)) ||
                        !studentId
                      }
                      title={
                        !studentId
                          ? 'Najprv sa prihlás.'
                          : !selectedLab
                            ? 'Vyber cvičenie'
                            : (typeof selectedLab.capacity === 'number' &&
                               selectedLab.taken >= selectedLab.capacity)
                              ? 'Kapacita je plná'
                              : 'Zapísať'
                      }
                    >
                      Zapísať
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
