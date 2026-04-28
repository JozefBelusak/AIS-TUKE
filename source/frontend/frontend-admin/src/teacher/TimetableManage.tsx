// src/teacher/TimetableManage.tsx
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import DataState from '../components/DataState';
import TimetableGrid, {
  type GridItem,
  WEEKDAYS,
  type Weekday,
} from '../components/TimetableGrid';
import { api } from '../lib/api';
import type { Offering } from '../lib/types';

// farby podľa typu slotu (rovnako ako u študenta)
const TYPE_COLORS: Record<string, string> = {
  LECTURE: '#4f46e5',
  LAB: '#16a34a',
  SEMINAR: '#0891b2',
};

function asWeekday(w: string): Weekday {
  // keď backend pošle čokoľvek mimo MON..FRI, spadne to bezpečne na MON
  return (WEEKDAYS as readonly string[]).includes(w) ? (w as Weekday) : 'MON';
}

export default function TeacherTimetable() {
  // tvoje ponuky v aktívnom semestri (vrátane slots)
  const q = useQuery<Offering[]>({
    queryKey: ['teacher-offerings'],
    queryFn: async () =>
      (await api.get('/offerings/teacher/offerings')).data as Offering[],
  });

  const items = useMemo<GridItem[]>(() => {
    const out: GridItem[] = [];
    (q.data ?? []).forEach((off) => {
      off.slots.forEach((s) => {
        const color =
          TYPE_COLORS[s.slotType] ??
          // fallback – každý predmet inou farbou podľa kódu
          `hsl(${(off.course.code.length * 37) % 360} 70% 45%)`;

        out.push({
          id: s.id,
          weekday: asWeekday(s.weekday),
          startsAt: s.startsAt,
          endsAt: s.endsAt,
          title: `${off.course.code}${
            off.groupLabel ? ` (${off.groupLabel})` : ''
          }`,
          subtitle: `${s.slotType} • ${s.room}`,
          color,
        });
      });
    });
    return out;
  }, [q.data]);

  return (
    <div className="stack">
      <div className="row between" style={{ alignItems: 'center' }}>
        <h1>Môj rozvrh (učiteľ)</h1>
        <div className="pill">Sloty: <b style={{ marginLeft: 6 }}>{items.length}</b></div>
      </div>

      <DataState loading={q.isLoading} error={q.error} empty={items.length === 0}>
        <TimetableGrid items={items} startHour={8} endHour={20} />
      </DataState>
    </div>
  );
}
