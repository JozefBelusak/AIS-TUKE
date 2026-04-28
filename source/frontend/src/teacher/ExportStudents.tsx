// src/teacher/ExportStudents.tsx
import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { api } from '../lib/api';

// typy len pre istotu (čo minimálne potrebujeme)
type Offering = {
  id: string;
  groupLabel?: string | null;
  capacity?: number | null;
  _count?: { enrollments: number };
  course: { code: string; name: string; credits?: number };
  term?: { year?: number; season?: string };
  slots?: Array<{ slotType?: string; weekday?: string; startsAt?: string; endsAt?: string; room?: string }>;
};

type RosterItem = {
  student: { id: string; email: string; firstName: string; lastName: string };
  grade: null | { ph: number; zh: number; total: number; grade: string; id: string };
};

export default function TeacherExport() {
  const offeringsQ = useQuery<Offering[]>({
    queryKey: ['t-offerings'],
    queryFn: async () => (await api.get('/offerings/teacher/offerings')).data,
  });

  const [offId, setOffId] = useState<string | ''>('');

  const selected = useMemo(
    () => (offeringsQ.data ?? []).find(o => o.id === offId),
    [offeringsQ.data, offId]
  );

  const rosterQ = useQuery<RosterItem[]>({
    queryKey: ['t-roster', offId],
    enabled: !!offId,
    queryFn: async () =>
      (await api.get('/teacher/grades/roster', { params: { offeringId: offId } })).data,
  });

  // ------- helpers: CSV + „PDF“ (print) --------------------------------
  function download(filename: string, blob: Blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  function exportCSV() {
    const rows = (rosterQ.data ?? []).map(r => ([
      r.student.id,
      r.student.lastName + ' ' + r.student.firstName,
      r.student.email,
      String(r.grade?.ph ?? 0),
      String(r.grade?.zh ?? 0),
      String(r.grade?.total ?? 0),
      String(r.grade?.grade ?? ''),
    ]));
    const header = ['StudentID', 'Meno', 'Email', 'PH', 'ZH', 'Celkovo', 'Známka'];
    const csv = [header, ...rows]
      .map(cols => cols.map(v => /[",;\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v).join(';'))
      .join('\n');

    const title = selected
      ? `${selected.course.code}_${selected.groupLabel || 'G'}_${selected.term?.year || ''}${selected.term?.season || ''}`
      : 'export';
    download(`${title}_students.csv`, new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  }

  function exportPDFLike() {
    const title = selected
      ? `${selected.course.code} — ${selected.course.name} ${selected.groupLabel ? `(${selected.groupLabel})` : ''}`
      : 'Zoznam študentov';

    const term = selected?.term ? `${selected.term.year ?? ''} ${selected.term.season ?? ''}` : '';
    const rows = (rosterQ.data ?? []).map((r, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${r.student.lastName} ${r.student.firstName}</td>
        <td>${r.student.email}</td>
        <td style="text-align:right">${r.grade?.ph ?? 0}</td>
        <td style="text-align:right">${r.grade?.zh ?? 0}</td>
        <td style="text-align:right">${r.grade?.total ?? 0}</td>
        <td style="text-align:center">${r.grade?.grade ?? ''}</td>
      </tr>
    `).join('');

    const html = `
<!doctype html>
<html>
<meta charset="utf-8">
<title>${title}</title>
<style>
  body{font:12pt system-ui,Segoe UI,Roboto,Inter,Arial; color:#111; margin:24px;}
  h1{font-size:18pt; margin:0 0 6px}
  .muted{color:#555; margin-bottom:12px}
  table{width:100%; border-collapse:collapse; font-size:11pt}
  th,td{border:1px solid #ccc; padding:6px 8px}
  th{background:#f3f6ff; text-align:left}
  tfoot td{border:none; padding-top:10px; font-style:italic}
  @media print {
    @page { margin: 18mm }
  }
</style>
<body>
  <h1>${title}</h1>
  <div class="muted">${term}</div>
  <table>
    <thead>
      <tr>
        <th>#</th><th>Meno</th><th>Email</th>
        <th style="text-align:right">PH</th>
        <th style="text-align:right">ZH</th>
        <th style="text-align:right">Celkovo</th>
        <th style="text-align:center">Známka</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
    <tfoot>
      <tr><td colspan="7">Vygenerované ${new Date().toLocaleString()}</td></tr>
    </tfoot>
  </table>
  <script>window.print()</script>
</body>
</html>
    `.trim();

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener');
    // URL sa zruší až po zatvorení tabu – nevadí
  }

  const loading = offeringsQ.isLoading || (!!offId && rosterQ.isLoading);
  const error = offeringsQ.error || rosterQ.error;

  return (
    <div className="stack">
      <div className="row between" style={{ alignItems: 'center' }}>
        <h1>Export študentov</h1>
        {selected && (
          <div className="pill tiny">
            {selected.course.code} • kap. {selected.capacity ?? '—'} / {selected._count?.enrollments ?? 0}
          </div>
        )}
      </div>

      <Card>
        <div className="row gap" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <label className="small muted">Ponuka (predmet/skupina):</label>
          <select
            className="input"
            style={{ maxWidth: 520 }}
            value={offId}
            onChange={(e) => setOffId(e.target.value)}
          >
            <option value="" disabled>— vyber ponuku —</option>
            {(offeringsQ.data ?? []).map(o => (
              <option key={o.id} value={o.id}>
                {o.course.code} — {o.course.name} {o.groupLabel ? `(${o.groupLabel})` : ''} • {o.term?.year} {o.term?.season}
              </option>
            ))}
          </select>

          <div className="spacer" />
          <button className="btn" disabled={!selected || rosterQ.isLoading} onClick={exportCSV} title="Stiahnuť CSV">
            Export CSV
          </button>
          <button className="btn" disabled={!selected || rosterQ.isLoading} onClick={exportPDFLike} title="Otvoriť náhľad a uložiť ako PDF">
            Export PDF
          </button>
        </div>
      </Card>

      <DataState loading={loading} error={error as any} empty={!!offId && (rosterQ.data ?? []).length === 0}>
        {!offId ? (
          <p className="muted">Vyber ponuku vyššie.</p>
        ) : (
          <Card>
            <div style={{ overflowX: 'auto' }}>
              <table className="tbl" style={{ width: '100%' }}>
                <thead>
                  <tr className="tr">
                    <th className="th" style={{ padding: '10px 8px', width: 50 }}>#</th>
                    <th className="th" style={{ padding: '10px 8px' }}>Meno</th>
                    <th className="th" style={{ padding: '10px 8px' }}>Email</th>
                    <th className="th" style={{ padding: '10px 8px', width: 80, textAlign: 'right' }}>PH</th>
                    <th className="th" style={{ padding: '10px 8px', width: 80, textAlign: 'right' }}>ZH</th>
                    <th className="th" style={{ padding: '10px 8px', width: 90, textAlign: 'right' }}>Celkovo</th>
                    <th className="th" style={{ padding: '10px 8px', width: 90, textAlign: 'center' }}>Známka</th>
                  </tr>
                </thead>
                <tbody>
                  {(rosterQ.data ?? []).map((r, i) => (
                    <tr key={r.student.id} className="tr">
                      <td className="td" style={{ padding: '10px 8px' }}>{i + 1}</td>
                      <td className="td" style={{ padding: '10px 8px' }}>
                        <div className="title">{r.student.lastName} {r.student.firstName}</div>
                        <div className="muted tiny">{r.student.id}</div>
                      </td>
                      <td className="td" style={{ padding: '10px 8px' }}>{r.student.email}</td>
                      <td className="td" style={{ padding: '10px 8px', textAlign: 'right' }}>{r.grade?.ph ?? 0}</td>
                      <td className="td" style={{ padding: '10px 8px', textAlign: 'right' }}>{r.grade?.zh ?? 0}</td>
                      <td className="td" style={{ padding: '10px 8px', textAlign: 'right' }}>{r.grade?.total ?? 0}</td>
                      <td className="td" style={{ padding: '10px 8px', textAlign: 'center' }}>
                        {r.grade?.grade
                          ? <span className={`grade-badge ${r.grade.grade}`}><span className="grade-dot"></span>{r.grade.grade}</span>
                          : <span className="pill">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </DataState>
    </div>
  );
}
