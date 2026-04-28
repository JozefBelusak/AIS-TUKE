// src/pages/Offerings.tsx
import { useId, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Enrollment, Offering, Slot } from '../lib/types';
import { api } from '../lib/api';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { getActiveStudentId } from '../lib/session';
import { pushToast } from '../lib/toast';
import { Link } from 'react-router-dom';

type LectureInfo = {
  slot: Slot;
  teachers: string[];
};

type LabInfo = {
  offeringId: string;
  groupLabel: string | null;
  slot?: Slot;
  teachers: string[];
  capacity?: number | null;
  taken: number;
};

type CourseGroup = {
  courseId: string;
  courseCode: string;
  courseName: string;
  credits?: number;
  lecture?: LectureInfo;
  labs: LabInfo[];
};

const byTime = (a?: Slot, b?: Slot) => {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a.startsAt.localeCompare(b.startsAt);
};

const first = <T,>(arr: T[]) => (arr && arr.length ? arr[0] : undefined);

const pickLecture = (slots: Slot[]) => first([...slots.filter((s) => s.slotType === 'LECTURE')].sort(byTime));
const pickExercise = (slots: Slot[]) => first([...slots.filter((s) => s.slotType === 'LAB' || s.slotType === 'SEMINAR')].sort(byTime));

const formatSlot = (slot?: Slot) => (slot ? `${slot.weekday} ${slot.startsAt}-${slot.endsAt}` : 'Čas neurčený');

export default function OfferingsPage() {
  const qc = useQueryClient();
  const studentId = getActiveStudentId();
  const searchId = useId();
  const toggleId = useId();

  const [query, setQuery] = useState('');
  const [showMine, setShowMine] = useState(false);
  const [choice, setChoice] = useState<Record<string, string>>({});

  const termId = (typeof window !== 'undefined' && localStorage.getItem('ais.termId')) || '';

  const windowsQ = useQuery<{ windows: { subjectSelectionOpen: boolean; courseEnrollmentOpen: boolean } }>({
    queryKey: ['study-overview-windows', termId],
    queryFn: async () => (await api.get('/study/enrollment/overview', { params: termId ? { termId } : {} })).data,
    retry: 0,
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
    staleTime: 0,
  });
  const courseOpen = windowsQ.data?.windows?.courseEnrollmentOpen ?? false;
  const subjectWindowOpen = windowsQ.data?.windows?.subjectSelectionOpen ?? false;

  const offeringsQ = useQuery<Offering[]>({
    queryKey: ['offerings', termId],
    queryFn: async () => (await api.get('/offerings', { params: termId ? { termId } : {} })).data,
  });

  const mineQ = useQuery<Enrollment[]>({
    queryKey: ['my-enrollments', studentId, termId],
    enabled: !!studentId,
    queryFn: async () => (await api.get('/enrollments', { params: { studentId, ...(termId ? { termId } : {}) } })).data,
  });

  const enroll = useMutation({
    mutationFn: async (offeringId: string) => {
      if (!studentId) throw new Error('Najprv sa prihlás v /login.');
      if (!courseOpen) throw new Error('Zápis do rozvrhu je momentálne uzavretý.');
      return api.post('/enrollments', { offeringId, studentId });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-enrollments'] });
      qc.invalidateQueries({ queryKey: ['offerings'] });
      pushToast('Zápis prebehol úspešne.', 'success');
    },
    onError: (e: any) => pushToast(`⚠️ ${e?.response?.data?.message || e?.message || 'Chyba pri zápise.'}`, 'error'),
  });

  const allOfferings = Array.isArray(offeringsQ.data) ? offeringsQ.data : [];
  const myEnrollments = Array.isArray(mineQ.data) ? mineQ.data : [];

  const offeringById = useMemo(() => {
    const map = new Map<string, Offering>();
    for (const offering of allOfferings) map.set(offering.id, offering);
    return map;
  }, [allOfferings]);

  const myCourseIds = useMemo(() => {
    const set = new Set<string>();
    for (const enrollment of myEnrollments) {
      const courseId = enrollment.offering?.courseId ?? offeringById.get(enrollment.offeringId)?.courseId;
      if (courseId) set.add(courseId);
    }
    return set;
  }, [myEnrollments, offeringById]);

  const totalCredits = useMemo(() => {
    let sum = 0;
    for (const enrollment of myEnrollments) {
      const credits =
        enrollment.offering?.course?.credits ??
        offeringById.get(enrollment.offeringId)?.course?.credits ??
        0;
      sum += credits;
    }
    return sum;
  }, [myEnrollments, offeringById]);

  const subjectsQ = useQuery<{ selectedCourseIds: string[]; entries: Array<{ courseId: string }> }>({
    queryKey: ['subject-selection', termId],
    queryFn: async () => (await api.get('/study/subjects', { params: termId ? { termId } : {} })).data,
  });

  const filteredOfferings = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const selected = new Set(subjectsQ.data?.selectedCourseIds || []);
    if (!subjectsQ.data) return [] as Offering[];

    const textFiltered = !needle
      ? allOfferings
      : allOfferings.filter((o) =>
          o.course.code.toLowerCase().includes(needle) ||
          o.course.name.toLowerCase().includes(needle),
        );
    return textFiltered.filter((o) => selected.has(o.courseId));
  }, [allOfferings, query, subjectsQ.data]);

  const groups = useMemo<CourseGroup[]>(() => {
    const map = new Map<string, CourseGroup>();
    for (const offering of filteredOfferings) {
      const key = offering.courseId;
      const entry = map.get(key) || {
        courseId: key,
        courseCode: offering.course.code,
        courseName: offering.course.name,
        credits: offering.course.credits,
        lecture: undefined,
        labs: [],
      };

      const teacherNames = (offering.teachers ?? [])
        .map((t) => `${t.teacher?.user?.firstName ?? ''} ${t.teacher?.user?.lastName ?? ''}`.trim())
        .filter(Boolean);

      const lectureSlot = pickLecture(offering.slots);
      if (lectureSlot) {
        if (!entry.lecture || byTime(lectureSlot, entry.lecture.slot) < 0) {
          entry.lecture = { slot: lectureSlot, teachers: teacherNames };
        }
      }

      const exerciseSlot = pickExercise(offering.slots);
      if (exerciseSlot) {
        entry.labs.push({
          offeringId: offering.id,
          groupLabel: offering.groupLabel ?? null,
          slot: exerciseSlot,
          teachers: teacherNames,
          capacity: offering.capacity ?? null,
          taken: offering._count?.enrollments ?? 0,
        });
      }

      map.set(key, entry);
    }

    const arr = Array.from(map.values());
    arr.forEach((group) => group.labs.sort((a, b) => byTime(a.slot, b.slot)));
    return arr.sort((a, b) => a.courseCode.localeCompare(b.courseCode));
  }, [filteredOfferings]);

  const visibleGroups = useMemo(() => {
    if (showMine) return groups;
    return groups.filter((group) => !myCourseIds.has(group.courseId));
  }, [groups, showMine, myCourseIds]);

  const selectedCount = subjectsQ.data?.selectedCourseIds?.length ?? 0;

  return (
    <div className="stack">
      <div className="row between" style={{ alignItems: 'center', gap: 12 }}>
        <h1>Zápis do rozvrhu</h1>
        <div className="pill" title="Súčet kreditov zo zapísaných kurzov">
          Kredity (zapísané): <b style={{ marginLeft: 6 }}>{totalCredits}</b>
        </div>
      </div>

      <Card>
        <header>
          <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Prehľad predmetov</h2>
          <div className="muted" aria-live="polite">
            Zobrazujú sa len kurzy, ktoré máš vybraté v kroku <Link to="/subjects">Zápis predmetov</Link>. Aktuálne
            vybraných: {selectedCount}.
          </div>
        </header>
        {!subjectWindowOpen ? (
          <div className="notice warn" style={{ marginTop: 8 }}>
            Výber predmetov je momentálne uzavretý – zmeny vie urobiť iba Študijné oddelenie.
          </div>
        ) : null}
      </Card>

      <div className="filters" role="region" aria-label="Filtre ponúk">
        <div style={{ flex: 1, minWidth: 220 }}>
          <label htmlFor={searchId}>Hľadať (kód alebo názov)</label>
          <input
            id={searchId}
            className="input"
            placeholder="napr. BIB010 alebo Informatika"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <label htmlFor={toggleId} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.9rem' }}>
          <input id={toggleId} type="checkbox" checked={showMine} onChange={(e) => setShowMine(e.target.checked)} />
          Zobraziť aj už zapísané kurzy
        </label>
      </div>

      <DataState
        loading={offeringsQ.isLoading || mineQ.isLoading || subjectsQ.isLoading}
        error={offeringsQ.error || mineQ.error || subjectsQ.error}
        empty={visibleGroups.length === 0 && selectedCount > 0}
      >
        {!courseOpen && (
          <Card>
            <div className="muted">Zápis do rozvrhu je momentálne uzavretý. Vyber si ponuky neskôr.</div>
          </Card>
        )}

        {selectedCount === 0 && !subjectsQ.isLoading ? (
          <Card>
            <div className="muted">
              Nemáš vybraté žiadne predmety. Otvor si stránku <Link to="/subjects">Zápis predmetov</Link> a vyber si kurzy,
              ktoré chceš mať v tomto semestri.
            </div>
          </Card>
        ) : null}

        {visibleGroups.map((group) => {
          const enrolledOfferingId = myEnrollments.find(
            (enrollment) => (enrollment.offering?.courseId ?? offeringById.get(enrollment.offeringId)?.courseId) === group.courseId,
          )?.offeringId;
          const isEnrolledInCourse = !!enrolledOfferingId;

          const selectedOfferingId =
            choice[group.courseId] ?? (isEnrolledInCourse ? enrolledOfferingId! : group.labs[0]?.offeringId ?? '');

          const selectedLab = group.labs.find((lab) => lab.offeringId === selectedOfferingId);

          return (
            <Card key={group.courseId}>
              <header>
                <h3 style={{ margin: 0, fontSize: '1rem' }}>
                  {group.courseCode} · {group.courseName}{' '}
                  {typeof group.credits === 'number' ? (
                    <span className="muted" style={{ fontSize: '0.85rem' }}>· {group.credits} kr.</span>
                  ) : null}
                </h3>
                {group.lecture && (
                  <div className="muted" style={{ fontSize: '0.9rem' }}>
                    Prednáška: {group.lecture.slot.weekday} {group.lecture.slot.startsAt}-{group.lecture.slot.endsAt}
                    {group.lecture.slot.room ? ` · ${group.lecture.slot.room}` : ''}
                    {group.lecture.teachers.length ? ` · ${group.lecture.teachers.join(', ')}` : ''}
                  </div>
                )}
              </header>

              <div className="grid" style={{ gap: 12 }}>
                <div>
                  <label htmlFor={`${group.courseId}-lab`} className="muted" style={{ fontSize: '0.85rem' }}>
                    Vyber skupinu cvičenia
                  </label>
                  <select
                    id={`${group.courseId}-lab`}
                    className="input"
                    value={selectedOfferingId}
                    onChange={(e) => setChoice((c) => ({ ...c, [group.courseId]: e.target.value }))}
                    disabled={isEnrolledInCourse}
                  >
                    {group.labs.map((lab) => {
                      const full = typeof lab.capacity === 'number' && lab.taken >= lab.capacity;
                      const time = formatSlot(lab.slot);
                      const room = lab.slot?.room ? ` · ${lab.slot.room}` : '';
                      const teachers = lab.teachers.length ? ` · ${lab.teachers.join(', ')}` : '';
                      const capacity = typeof lab.capacity === 'number'
                        ? ` (kap. ${lab.capacity} / ${lab.taken}${lab.taken >= lab.capacity ? ' · plné' : ''})`
                        : '';
                      return (
                        <option key={lab.offeringId} value={lab.offeringId} disabled={full}>
                          {(lab.groupLabel || 'Skupina')} · {time}{room}{teachers}{capacity}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="row center" style={{ gap: 12, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                  {isEnrolledInCourse ? (
                    <div className="pill green" title="Už máš zápis v jednej zo skupín tohto kurzu">Zapísaný</div>
                  ) : (
                    <button
                      className="btn strong"
                      onClick={() => selectedOfferingId && enroll.mutate(selectedOfferingId)}
                      disabled={
                        enroll.isPending ||
                        !selectedOfferingId ||
                        (selectedLab && typeof selectedLab.capacity === 'number' && selectedLab.taken >= selectedLab.capacity) ||
                        !courseOpen
                      }
                    >
                      {enroll.isPending ? 'Zapisujem…' : 'Zápis'}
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
