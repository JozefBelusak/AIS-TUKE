import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import Card from '../components/Card';
import DataState from '../components/DataState';
import type { Offering } from '../lib/types';

type ExamTerm = {
  id: string;
  offeringId: string;
  date: string; // ISO
  room?: string | null;
  capacity: number;
  _count?: { registrations: number };
  // backend (GET /teacher/exam-terms) už vracia aj offering
  offering?: Offering;
};

type ExamRegistration = {
  id: string;
  examTermId: string;
  studentId: string;
  createdAt?: string;
  student?: { id: string; email: string; firstName?: string; lastName?: string };
};

export default function TeacherExams() {
  const qc = useQueryClient();

  // moje offeringy (na výber pri vytváraní termínu)
  const myOfferingsQ = useQuery<Offering[]>({
    queryKey: ['teacher-offerings'],
    queryFn: async () => (await api.get('/offerings/teacher/offerings')).data,
  });

  // moje skúškové termíny
  const myTermsQ = useQuery<ExamTerm[]>({
    queryKey: ['teacher-exam-terms'],
    queryFn: async () => (await api.get('/teacher/exam-terms')).data,
  });

  // lokálny stav formulára
  const [form, setForm] = useState<{
    offeringId: string;
    date: string;     // datetime-local
    room: string;
    capacity: number | '' ;
  }>({
    offeringId: '',
    date: '',
    room: '',
    capacity: '',
  });

  // vytvorenie termínu
  const createTerm = useMutation({
    mutationFn: async () => {
      const { offeringId, date, room, capacity } = form;
      if (!offeringId || !date || !capacity) throw new Error('Vyplň všetky povinné polia');
      // datetime-local -> ISO (doplníme :00)
      const iso = date.length === 16 ? `${date}:00` : date;
      return api.post('/teacher/exam-terms', {
        offeringId,
        date: iso,
        room: room || undefined,
        capacity: Number(capacity),
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teacher-exam-terms'] });
      setForm((f) => ({ ...f, date: '', room: '', capacity: '' }));
    },
    onError: (e: any) => {
      console.error('createTerm error', e?.response?.data || e?.message || e);
    },
  });

  // pomocné mapy
  const offeringLabel = (o: Offering) =>
    `${o.course.code} — ${o.course.name}${o.groupLabel ? ` (${o.groupLabel})` : ''}`;

  const offerings = myOfferingsQ.data ?? [];
  const offeringMap = useMemo(() => {
    const m = new Map<string, Offering>();
    offerings.forEach((o) => m.set(o.id, o));
    return m;
  }, [offerings]);

  // rozkliknuté termíny (zobrazenie prihlásených)
  const [open, setOpen] = useState<Record<string, boolean>>({});

  return (
    <div className="stack">
      <h1>Skúškové termíny</h1>

      {/* Formulár na vytvorenie termínu */}
      <Card>
        <div className="stack" style={{ gap: 10 }}>
          <div className="title">Vypísať nový termín</div>

          <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
            <select
              className="input"
              style={{ minWidth: 280 }}
              value={form.offeringId}
              onChange={(e) => setForm((f) => ({ ...f, offeringId: e.target.value }))}
            >
              <option value="">— Vyber predmet/skupinu —</option>
              {offerings.map((o) => (
                <option key={o.id} value={o.id}>
                  {offeringLabel(o)}
                </option>
              ))}
            </select>

            <input
              className="input"
              type="datetime-local"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            />

            <input
              className="input"
              placeholder="Miestnosť (voliteľné)"
              value={form.room}
              onChange={(e) => setForm((f) => ({ ...f, room: e.target.value }))}
              style={{ width: 180 }}
            />

            <input
              className="input"
              type="number"
              placeholder="Kapacita"
              value={form.capacity}
              onChange={(e) =>
                setForm((f) => ({ ...f, capacity: e.target.value ? Number(e.target.value) : '' }))
              }
              style={{ width: 120 }}
              min={1}
            />

            <button
              className="btn"
              onClick={() => createTerm.mutate()}
              disabled={createTerm.isPending || !form.offeringId || !form.date || !form.capacity}
              title={!form.offeringId || !form.date || !form.capacity ? 'Vyplň potrebné polia' : 'Vytvoriť termín'}
            >
              {createTerm.isPending ? 'Ukladám…' : 'Vytvoriť'}
            </button>
          </div>
        </div>
      </Card>

      {/* Zoznam termínov */}
      <DataState
        loading={myTermsQ.isLoading}
        error={myTermsQ.error as any}
        empty={(myTermsQ.data ?? []).length === 0}
      >
        {(myTermsQ.data ?? []).map((t) => {
          const off = t.offering ?? offeringMap.get(t.offeringId);
          const label = off ? offeringLabel(off) : t.offeringId;
          const when = new Date(t.date);
          const dateStr = when.toLocaleDateString();
          const timeStr = when.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const taken = t._count?.registrations ?? 0;
          const full = taken >= t.capacity;

          return (
            <Card key={t.id}>
              <div className="row between" style={{ alignItems: 'flex-start' }}>
                <div>
                  <div className="title">{label}</div>
                  <div className="muted small">
                    {dateStr} {timeStr} • miestnosť {t.room ?? '—'} • kapacita {t.capacity} / {taken}{' '}
                    {full && '• plné'}
                  </div>
                </div>
                <div className="row gap">
                  <button
                    className="btn"
                    onClick={() => setOpen((o) => ({ ...o, [t.id]: !o[t.id] }))}
                  >
                    {open[t.id] ? 'Skryť prihlásených' : 'Zobraziť prihlásených'}
                  </button>
                </div>
              </div>

              {/* lazy načítanie registrácií */}
              {open[t.id] && <RegistrationsList termId={t.id} />}
            </Card>
          );
        })}
      </DataState>
    </div>
  );
}

function RegistrationsList({ termId }: { termId: string }) {
  const q = useQuery<ExamRegistration[]>({
    queryKey: ['teacher-exam-registrations', termId],
    queryFn: async () => (await api.get(`/teacher/exam-terms/${termId}/registrations`)).data,
  });

  return (
    <div style={{ marginTop: 12 }}>
      <DataState loading={q.isLoading} error={q.error as any} empty={(q.data ?? []).length === 0}>
        <div className="stack">
          {(q.data ?? []).map((r) => (
            <div key={r.id} className="row between">
              <div className="muted small">
                {r.student?.firstName} {r.student?.lastName} • {r.student?.email}
              </div>
              <div className="muted small">{new Date(r.createdAt ?? '').toLocaleString()}</div>
            </div>
          ))}
        </div>
      </DataState>
    </div>
  );
}
