// src/pages/Prints.tsx
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import Card from '../components/Card';
import { api } from '../lib/api';
import { mockReports } from '../lib/mock';

type Report = { id: string; name: string; format?: string };

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'report';
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// veľmi malý platný PDF fallback (1 stránka, s textom názvu)
function buildMinimalPdf(title: string): Blob {
  // jednoduchý PDF obsah (ASCII), text vycentrovaný približne
  const esc = (s: string) => s.replace(/([()\\])/g, '\\$1');
  const text = esc(title || 'Dokument');

  const pdf =
    `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>
endobj
4 0 obj
<< /Length  ${54 + text.length} >>
stream
BT
/F1 18 Tf
100 750 Td
(${text}) Tj
ET
endstream
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
xref
0 6
0000000000 65535 f 
0000000010 00000 n 
0000000063 00000 n 
0000000123 00000 n 
0000000308 00000 n 
0000000536 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
654
%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

export default function PrintsPage() {
  const { data = [], isLoading, error } = useQuery<Report[]>({
    queryKey: ['reports'],
    queryFn: async () => mockReports(),
  });

  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  async function handleDownload(r: Report) {
    setDownloadingId(r.id);
    const filename = `${slugify(r.name)}.pdf`;
    try {
      // pokus o backend download
      const res = await api.get(`/reports/${r.id}`, { responseType: 'blob' });
      downloadBlob(res.data as Blob, filename);
    } catch (e) {
      // fallback: lokálne vygenerované minimalistické PDF
      const blob = buildMinimalPdf(r.name);
      downloadBlob(blob, filename);
      // voliteľne: console.info('Fallback PDF vygenerované lokálne:', r.name);
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <div className="stack">
      <h1>Tlačové zostavy</h1>

      {error && (
        <div className="error">
          Nepodarilo sa načítať zoznam. Skús to neskôr.
        </div>
      )}

      <Card>
        <div className="stack">
          {isLoading && <div className="muted">Načítavam…</div>}
          {!isLoading && data.length === 0 && (
            <div className="muted">Žiadne dostupné zostavy.</div>
          )}

          {data.map((r) => (
            <div key={r.id} className="row between" style={{ alignItems: 'center' }}>
              <div className="title">
                {r.name} <span className="muted small">({r.format ?? 'PDF'})</span>
              </div>
              <button
                className="btn"
                onClick={() => handleDownload(r)}
                disabled={downloadingId === r.id}
                title="Stiahnuť PDF"
              >
                {downloadingId === r.id ? 'Sťahujem…' : 'Stiahnuť PDF'}
              </button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
