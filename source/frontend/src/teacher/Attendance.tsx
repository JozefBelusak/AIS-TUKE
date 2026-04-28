import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { T, TH, TR, TD } from '../components/Table';
import { api } from '../lib/api';
import { pushToast } from '../lib/toast';

type Slot = { id: string; weekday: string; startsAt: string; endsAt: string; room?: string; slotType: string };
type Course = { code: string; name: string };
type Term = { year: number; season: string };
type Offering = { id: string; course: Course; term: Term; groupLabel?: string | null; slots: Slot[] };

type RosterRow = { studentId: string; fullName: string; email: string; status: 'PRESENT' | 'ABSENT' | 'UNMARKED'; note?: string };
type RosterResponse = {
  date: string;
  slot: Slot;
  attendees: RosterRow[];
  totals: { present: number; total: number };
};

const formatSlot = (slot?: Slot) =>
  slot ? `${slot.weekday} ${slot.startsAt}-${slot.endsAt}${slot.room ? ` • ${slot.room}` : ''}` : '';

const weekdayIndex: Record<string, number> = {
  MON: 0,
  TUE: 1,
  WED: 2,
  THU: 3,
  FRI: 4,
  SAT: 5,
  SUN: 6,
};

const startOfWeek = (date: Date) => {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  const day = copy.getDay(); // 0 = Sunday
  const offset = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + offset);
  return copy;
};

const toISODate = (date: Date) => date.toISOString().slice(0, 10);

export default function TeacherAttendance() {
  const qc = useQueryClient();
  const initialAnchor = startOfWeek(new Date());
  const [weekAnchor, setWeekAnchor] = useState(toISODate(initialAnchor));
  const [weekOffset, setWeekOffset] = useState(0);
  const [offeringId, setOfferingId] = useState('');
  const [slotId, setSlotId] = useState('');

  const offeringsQ = useQuery<Offering[]>({
    queryKey: ['t-my-offerings'],
    queryFn: async () => (await api.get('/offerings/teacher/offerings')).data,
  });

  const selectedOffering = useMemo(
    () => (offeringsQ.data ?? []).find((o) => o.id === offeringId),
    [offeringsQ.data, offeringId],
  );

  const exerciseSlots = useMemo(
    () => (selectedOffering?.slots ?? []).filter((s) => s.slotType !== 'LECTURE'),
    [selectedOffering],
  );

  useEffect(() => {
    if (!offeringId && (offeringsQ.data?.length ?? 0) > 0) {
      setOfferingId(offeringsQ.data![0].id);
    }
  }, [offeringsQ.data, offeringId]);

  const slotValid = slotId ? exerciseSlots.some((s) => s.id === slotId) : false;
  const hasExercises = exerciseSlots.length > 0;

  useEffect(() => {
    if (!exerciseSlots.length) {
      if (slotId) setSlotId('');
      return;
    }
    if (!slotValid) {
      setSlotId(exerciseSlots[0].id);
    }
  }, [exerciseSlots, slotValid, slotId]);

  useEffect(() => {
    const base = new Date(initialAnchor);
    base.setDate(base.getDate() + weekOffset * 7);
    setWeekAnchor(toISODate(startOfWeek(base)));
  }, [weekOffset]);

  const sessionDate = useMemo(() => {
    if (!slotValid) return '';
    const slot = exerciseSlots.find((s) => s.id === slotId);
    if (!slot) return '';
    const base = new Date(`${weekAnchor}T00:00:00`);
    const offset = weekdayIndex[slot.weekday] ?? 0;
    base.setDate(base.getDate() + offset);
    return toISODate(base);
  }, [slotValid, slotId, exerciseSlots, weekAnchor]);

  const rosterQ = useQuery<RosterResponse>({
    queryKey: ['t-attendance-roster', offeringId, slotId, sessionDate],
    enabled: hasExercises && !!offeringId && !!slotId && slotValid && !!sessionDate,
    queryFn: async () =>
      (
        await api.get('/teacher/attendance/roster', {
          params: { offeringId, slotId, date: sessionDate },
        })
      ).data,
  });

  const [drafts, setDrafts] = useState<Record<string, 'PRESENT' | 'ABSENT'>>({});

  useEffect(() => {
    const init: Record<string, 'PRESENT' | 'ABSENT'> = {};
    for (const row of rosterQ.data?.attendees ?? []) {
      init[row.studentId] = row.status === 'ABSENT' ? 'ABSENT' : 'PRESENT';
    }
    setDrafts(init);
  }, [rosterQ.data]);

  const markMutation = useMutation({
    mutationFn: async () => {
      const records = Object.entries(drafts).map(([studentId, status]) => ({ studentId, status }));
      await api.post('/teacher/attendance/mark', {
        offeringId,
        slotId,
        date: sessionDate,
        records,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['t-attendance-roster', offeringId, slotId, sessionDate] });
      pushToast('Dochádzka uložená.', 'success');
    },
  });

  const markAll = (status: 'PRESENT' | 'ABSENT') => {
    const data = rosterQ.data?.attendees ?? [];
    const update: Record<string, 'PRESENT' | 'ABSENT'> = {};
    data.forEach((row) => (update[row.studentId] = status));
    setDrafts(update);
  };

  const exportCsv = async () => {
    const resp = await api.get('/teacher/attendance/export', {
      params: { offeringId, slotId, date: sessionDate },
      responseType: 'blob',
    });
    const blob = new Blob([resp.data], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance-${sessionDate}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="stack">
      <div className="row between" style={{ alignItems: 'center' }}>
        <h1>Dochádzka na cvičeniach</h1>
        {selectedOffering && (
          <div className="muted small">
            {selectedOffering.course.code} — {selectedOffering.course.name}
            {selectedOffering.groupLabel ? ` (${selectedOffering.groupLabel})` : ''} •{' '}
            {selectedOffering.term.year} {selectedOffering.term.season}
          </div>
        )}
      </div>

      <div className="stack" style={{ gap: 12 }}>
        <div className="row gap" style={{ flexWrap: 'wrap' }}>
          <label>
            <div className="muted small">Ponuka</div>
            <select className="input" value={offeringId} onChange={(e) => setOfferingId(e.target.value)}>
              {(offeringsQ.data ?? []).map((o) => (
                <option key={o.id} value={o.id}>
                  {o.course.code} — {o.course.name}
                  {o.groupLabel ? ` (${o.groupLabel})` : ''} • {o.term.year} {o.term.season}
                </option>
              ))}
            </select>
          </label>

          <label>
            <div className="muted small">Cvičenie</div>
            <select
              className="input"
              value={slotValid ? slotId : ''}
              onChange={(e) => setSlotId(e.target.value)}
            >
              {exerciseSlots.map((slot) => (
                <option key={slot.id} value={slot.id}>
                  {slot.slotType} • {formatSlot(slot)}
                </option>
              ))}
            </select>
          </label>

          <div>
            <div className="muted small">Týždeň</div>
            <div className="row gap" style={{ alignItems: 'center' }}>
              <button className="btn secondary" onClick={() => setWeekOffset((v) => v - 1)}>
                ←
              </button>
              <div className="pill">
                {(() => {
                  const start = new Date(`${weekAnchor}T00:00:00`);
                  const end = new Date(start);
                  end.setDate(end.getDate() + 6);
                  return `${start.toLocaleDateString()} – ${end.toLocaleDateString()}`;
                })()}
              </div>
              <button className="btn secondary" onClick={() => setWeekOffset((v) => v + 1)}>
                →
              </button>
            </div>
          </div>

            <div className="row gap">
              <button
                className="btn secondary"
                onClick={() => markAll('PRESENT')}
                disabled={!rosterQ.data || !hasExercises}
              >
                Všetci prítomní
              </button>
            <button className="btn secondary" onClick={() => markAll('ABSENT')} disabled={!rosterQ.data}>
              Všetci neprítomní
            </button>
            <button className="btn" onClick={exportCsv} disabled={!rosterQ.data}>
              Export CSV
            </button>
          </div>
        </div>
      </div>

      {!hasExercises && (
        <Card>
          <div className="notice info">
            K tomuto predmetu máš priradenú iba prednášku. Dochádzka sa zapisuje len na cvičeniach/seminároch.
          </div>
        </Card>
      )}

      <DataState
        loading={rosterQ.isLoading || offeringsQ.isLoading}
        error={rosterQ.error || offeringsQ.error}
        empty={!hasExercises || (rosterQ.data?.attendees?.length ?? 0) === 0}
      >
        {hasExercises && (
        <Card>
          <div className="row between" style={{ marginBottom: 12 }}>
            <div>
              <div className="muted small">Cvičenie</div>
              <div>{formatSlot(rosterQ.data?.slot)}</div>
            </div>
            <div className="pill">
              {rosterQ.data?.totals.present ?? 0}/{rosterQ.data?.totals.total ?? 0} prítomní
            </div>
          </div>

          <div className="table-wrap">
            <T className="compact">
              <thead>
                <TR>
                  <TH>Študent</TH>
                  <TH>Email</TH>
                  <TH>Status</TH>
                </TR>
              </thead>
              <tbody>
                {(rosterQ.data?.attendees ?? []).map((row) => (
                  <TR key={row.studentId}>
                    <TD>{row.fullName}</TD>
                    <TD className="small muted">{row.email}</TD>
                    <TD>
                      <select
                        className="input compact"
                        value={drafts[row.studentId] ?? 'PRESENT'}
                        onChange={(e) =>
                          setDrafts((curr) => ({
                            ...curr,
                            [row.studentId]: e.target.value as 'PRESENT' | 'ABSENT',
                          }))
                        }
                      >
                        <option value="PRESENT">Prítomný</option>
                        <option value="ABSENT">Neprítomný</option>
                      </select>
                    </TD>
                  </TR>
                ))}
              </tbody>
            </T>
          </div>

          <div className="row end" style={{ marginTop: 12 }}>
            <button
              className="btn"
              onClick={() => markMutation.mutate()}
              disabled={markMutation.isPending || !rosterQ.data || !sessionDate}
            >
              {markMutation.isPending ? 'Ukladám...' : 'Uložiť dochádzku'}
            </button>
          </div>
        </Card>
        )}
      </DataState>
    </div>
  );
}
