// src/teacher/OfferingsManage.tsx
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import Card from '../components/Card';

type Course = { id: string; code: string; name: string; credits: number };
type Slot = { id:string; weekday:string; startsAt:string; endsAt:string; room:string; slotType:string };
type Offering = {
  id: string;
  capacity: number;
  groupLabel: string;
  course: Course;
  term: { year: number; season: string };
  slots: Slot[];
  _count?: { enrollments: number };
};

function fmtSlot(s: Slot) {
  const r = s.room ? ` • ${s.room}` : '';
  return `${s.weekday} ${s.startsAt}-${s.endsAt}${r}`;
}

export default function TeacherOfferings() {
  const [q, setQ] = useState('');

  // Moje ponuky v aktívnom semestri (read-only)
  const myOfferingsQ = useQuery<Offering[]>({
    queryKey: ['teacher-offerings'],
    queryFn: async () => (await api.get('/offerings/teacher/offerings')).data,
  });

  const filtered = useMemo(() => {
    const list = myOfferingsQ.data ?? [];
    const qq = q.trim().toLowerCase();
    if (!qq) return list;
    return list.filter(o =>
      o.course.code.toLowerCase().includes(qq) ||
      o.course.name.toLowerCase().includes(qq) ||
      (o.groupLabel || '').toLowerCase().includes(qq)
    );
  }, [myOfferingsQ.data, q]);

  return (
    <div className="stack">
      <h1>Ponuky v semestri</h1>

      <Card>
        <div className="stack">
          <div className="muted">
            Rozvrh a ponuky vytvára <b>administrátor</b>. Tu vidíš len
            prehľad predmetov, ku ktorým si v aktuálnom semestri priradený.
          </div>

          <div className="row gap" style={{ flexWrap: 'wrap' }}>
            <input
              className="input"
              style={{ minWidth: 260 }}
              placeholder="Filtrovať podľa kódu, názvu alebo skupiny…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <div className="pill">Spolu: <b style={{ marginLeft: 6 }}>{filtered.length}</b></div>
          </div>
        </div>
      </Card>

      <Card>
        {(filtered.length === 0) ? (
          <p className="muted">Žiadne ponuky (alebo nepasujú na filter).</p>
        ) : (
          <div className="stack">
            {filtered.map(o => (
              <div key={o.id} className="row between" style={{ alignItems: 'flex-start' }}>
                <div>
                  <div className="title">
                    {o.course.code} — {o.course.name} {o.groupLabel ? `(${o.groupLabel})` : ''}
                  </div>
                  <div className="muted small">
                    {o.term.year} {o.term.season} • kapacita {o.capacity} /
                    {' '}{o._count?.enrollments ?? 0} zapísaných
                  </div>
                  {o.slots.length > 0 && (
                    <div className="muted small" style={{ marginTop: 6 }}>
                      {o.slots.map(s => fmtSlot(s)).join(' • ')}
                    </div>
                  )}
                </div>
                {/* prípadné budúce akcie (detail/študenti) môžu ísť sem */}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
