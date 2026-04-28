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
import type { Enrollment, Offering } from '../lib/types';

// farby podľa typu slotu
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

  // moje zápisy
  const enrollmentsQ = useQuery<Enrollment[]>({
    queryKey: ['my-enrollments', studentId],
    enabled: !!studentId,
    queryFn: () =>
      getOrMock<Enrollment[]>(
        `/enrollments?studentId=${studentId}`,
        () => mockEnrollments(studentId!)
      ),
  });

  // všetky ponuky (kvôli JOIN podľa offeringId)
  const offeringsQ = useQuery<Offering[]>({
    queryKey: ['offerings'],
    queryFn: () => getOrMock<Offering[]>('/offerings', mockOfferings),
  });

  if (!studentId) return <p className="muted">Najprv sa prihlás v /login.</p>;

  const offeringById = useMemo(() => {
    const m = new Map<string, Offering>();
    for (const o of offeringsQ.data ?? []) m.set(o.id, o);
    return m;
  }, [offeringsQ.data]);

  const items = useMemo<GridItem[]>(() => {
    const arr: GridItem[] = [];
    for (const e of enrollmentsQ.data ?? []) {
      const off = offeringById.get(e.offeringId);
      if (!off) continue; // backend ešte nedodal nabídky? preskoč
      for (const s of off.slots ?? []) {
        const color =
          TYPE_COLORS[s.slotType] ||
          `hsl(${(off.course.code.length * 37) % 360} 70% 45%)`;

        arr.push({
          id: s.id,
          weekday: asWeekday(s.weekday),
          startsAt: s.startsAt,
          endsAt: s.endsAt,
          title: `${off.course.code}${off.groupLabel ? ` (${off.groupLabel})` : ''}`,
          subtitle: `${s.slotType} • ${s.room}`,
          color,
        });
      }
    }
    return arr;
  }, [enrollmentsQ.data, offeringById]);

  const loading = enrollmentsQ.isLoading || offeringsQ.isLoading;
  const error = enrollmentsQ.error || offeringsQ.error;

  return (
    <div className="stack">
      <h1>Môj rozvrh</h1>
      <DataState loading={loading} error={error as any} empty={items.length === 0}>
        <TimetableGrid items={items} startHour={8} endHour={20} />
      </DataState>
    </div>
  );
}
