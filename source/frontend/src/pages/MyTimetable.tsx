// src/pages/MyTimetable.tsx
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import DataState from '../components/DataState';
import TimetableGrid, {
  type GridItem,
  WEEKDAYS,
  type Weekday,
} from '../components/TimetableGrid';
import { getOrMock } from '../lib/api';
import { mockEnrollments, mockOfferings } from '../lib/mock';
import { getActiveStudentId } from '../lib/session';
import type { Enrollment, Offering, Slot } from '../lib/types';

const TYPE_COLORS: Record<string, string> = {
  LECTURE: '#4f46e5',
  LAB: '#16a34a',
  SEMINAR: '#0891b2',
};

function asWeekday(w: string): Weekday {
  return (WEEKDAYS as readonly string[]).includes(w) ? (w as Weekday) : 'MON';
}

export default function MyTimetablePage() {
  const studentId = getActiveStudentId();
  const termId =
    typeof window !== 'undefined' ? localStorage.getItem('ais.termId') || '' : '';

  const enrollmentsQ = useQuery<Enrollment[]>({
    queryKey: ['my-enrollments', studentId, termId],
    enabled: !!studentId,
    queryFn: () =>
      getOrMock<Enrollment[]>(
        `/enrollments?studentId=${studentId}${termId ? `&termId=${termId}` : ''}`,
        () => mockEnrollments(studentId!)
      ),
  });

  const offeringsQ = useQuery<Offering[]>({
    queryKey: ['offerings', termId],
    queryFn: () => getOrMock<Offering[]>(termId ? `/offerings?termId=${termId}` : '/offerings', mockOfferings),
  });

  if (!studentId) return <p className="muted">Najprv sa prihlas v /login.</p>;

  const offeringById = useMemo(() => {
    const map = new Map<string, Offering>();
    for (const offering of offeringsQ.data ?? []) map.set(offering.id, offering);
    return map;
  }, [offeringsQ.data]);

  const lectureByCourse = useMemo(() => {
    const map = new Map<string, { offering: Offering; slot: Slot }>();
    for (const offering of offeringsQ.data ?? []) {
      const lectureSlot = (offering.slots ?? []).find((slot) => slot.slotType === 'LECTURE');
      if (!lectureSlot) continue;
      map.set(`${offering.courseId}:${offering.termId}`, { offering, slot: lectureSlot });
    }
    return map;
  }, [offeringsQ.data]);

  const items = useMemo<GridItem[]>(() => {
    const result: GridItem[] = [];
    const addedLectures = new Set<string>();

    for (const enrollment of enrollmentsQ.data ?? []) {
      const offering = offeringById.get(enrollment.offeringId);
      if (!offering) continue;

      const lectureKey = `${offering.courseId}:${offering.termId}`;
      const lectureEntry = lectureByCourse.get(lectureKey);
      if (lectureEntry && !addedLectures.has(lectureEntry.offering.id)) {
        const lectureTeacherNames = (lectureEntry.offering.teachers ?? [])
          .map((t) => `${t.teacher?.user?.firstName ?? ''} ${t.teacher?.user?.lastName ?? ''}`.trim())
          .filter(Boolean);
        const lectureTeacherLabel = lectureTeacherNames.length ? ` · ${lectureTeacherNames.join(', ')}` : '';
        const lectureColor =
          TYPE_COLORS[lectureEntry.slot.slotType] ||
          `hsl(${(lectureEntry.offering.course.code.length * 37) % 360} 70% 45%)`;

        result.push({
          id: lectureEntry.slot.id ?? `${lectureEntry.offering.id}-LECTURE`,
          weekday: asWeekday(lectureEntry.slot.weekday),
          startsAt: lectureEntry.slot.startsAt,
          endsAt: lectureEntry.slot.endsAt,
          title: `${lectureEntry.offering.course.code}${lectureEntry.offering.groupLabel ? ` (${lectureEntry.offering.groupLabel})` : ''}`,
          subtitle: `LECTURE${lectureTeacherLabel} · ${lectureEntry.slot.room}`,
          color: lectureColor,
        });
        addedLectures.add(lectureEntry.offering.id);
      }

      for (const slot of offering.slots ?? []) {
        if (slot.slotType === 'LECTURE' && addedLectures.has(offering.id)) continue;

        const color =
          TYPE_COLORS[slot.slotType] ||
          `hsl(${(offering.course.code.length * 37) % 360} 70% 45%)`;

        const teacherNames = (offering.teachers ?? [])
          .map((t) => `${t.teacher?.user?.firstName ?? ''} ${t.teacher?.user?.lastName ?? ''}`.trim())
          .filter(Boolean);
        const teacherLabel = teacherNames.length ? ` · ${teacherNames.join(', ')}` : '';

        result.push({
          id: slot.id,
          weekday: asWeekday(slot.weekday),
          startsAt: slot.startsAt,
          endsAt: slot.endsAt,
          title: `${offering.course.code}${offering.groupLabel ? ` (${offering.groupLabel})` : ''}`,
          subtitle: `${slot.slotType}${teacherLabel} · ${slot.room}`,
          color,
        });
      }
    }

    return result;
  }, [enrollmentsQ.data, offeringById, lectureByCourse]);

  const loading = enrollmentsQ.isLoading || offeringsQ.isLoading;
  const error = enrollmentsQ.error || offeringsQ.error;

  return (
    <div className="stack">
      <h1>Moj rozvrh</h1>
      <DataState loading={loading} error={error as any} empty={items.length === 0}>
        <TimetableGrid items={items} startHour={8} endHour={20} />
      </DataState>
    </div>
  );
}
