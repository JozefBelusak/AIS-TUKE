import React from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import Card from '../components/Card';
import { api } from '../lib/api';
import { T, TH, TR, TD } from '../components/Table';

type Overview = {
  windows: { subjectSelectionOpen: boolean; courseEnrollmentOpen: boolean; studyEnrollmentOpen: boolean };
  credits: { year: number; zs: number; ls: number };
  decisions: Array<{
    decisionDate: string; feeType: string; dueDate: string; amount: number;
    accountNumber: string; iban: string; vs: string; ss: string; paidAmount: number; installments: number;
  }>;
  enrollments: Array<{ id: string; code: string; name: string; credits: number; season: 'ZS'|'LS' }>;
};

export default function OnlineEnrollmentPage(){
  const q = useQuery<Overview>({
    queryKey: ['study-overview', 'full-year'],
    queryFn: async () => (await api.get('/study/enrollment/overview')).data,
  });
  const submitM = useMutation({
    mutationFn: async ()=> api.post('/study/enrollment/submit', {}),
    onSuccess: ()=> alert('Zápis na štúdium odoslaný.'),
    onError: (e:any)=> alert('❌ '+(e?.response?.data?.message || e.message)),
  });

  const zs = (q.data?.enrollments||[]).filter(e=>e.season==='ZS');
  const ls = (q.data?.enrollments||[]).filter(e=>e.season==='LS');

  return (
    <div className="stack">
      <h1>Online zápis na štúdium</h1>

      <Card>
        <div className="row gap">
          <div className="pill">Kredity za rok: {q.data?.credits.year ?? 0}</div>
          <div className="pill">ZS: {q.data?.credits.zs ?? 0}</div>
          <div className="pill">LS: {q.data?.credits.ls ?? 0}</div>
        </div>
      </Card>

      <Card>
        <div className="title">Rozhodnutia o zápisnom</div>
        <T>
          <thead>
            <TR>
              <TH>Dátum rozhodnutia</TH>
              <TH>Typ poplatku</TH>
              <TH>Dátum splatnosti</TH>
              <TH>Čiastka</TH>
              <TH>Číslo účtu / IBAN</TH>
              <TH>VS</TH>
              <TH>ŠS</TH>
              <TH>Uhradené</TH>
              <TH>Splátky</TH>
            </TR>
          </thead>
          <tbody>
            {(q.data?.decisions||[]).map((d,i)=> (
              <TR key={i}>
                <TD>{d.decisionDate}</TD>
                <TD>{d.feeType}</TD>
                <TD>{d.dueDate}</TD>
                <TD>{d.amount.toLocaleString('sk-SK', { style:'currency', currency:'EUR' })}</TD>
                <TD>
                  <div>{d.accountNumber}</div>
                  <div className="muted small">{d.iban}</div>
                </TD>
                <TD>{d.vs}</TD>
                <TD>{d.ss}</TD>
                <TD>{d.paidAmount.toLocaleString('sk-SK', { style:'currency', currency:'EUR' })}</TD>
                <TD>{d.installments}</TD>
              </TR>
            ))}
          </tbody>
        </T>
        {!q.data?.decisions?.length && <div className="muted small" style={{marginTop:8}}>Žiadne rozhodnutia zatiaľ. Vygenerujú sa po odoslaní zápisu.</div>}
      </Card>

      <Card>
        <div className="title">Zápisný list</div>
        <div className="muted" style={{marginBottom:8}}>Počet zapísaných kreditov za akademický rok: {q.data?.credits.year ?? 0}</div>

        <div className="stack">
          <div>
            <div className="title">ZS</div>
            <div className="muted small">Počet kreditov obdobia: {q.data?.credits.zs ?? 0}</div>
            <T>
              <thead>
                <TR>
                  <TH>Predmet</TH>
                  <TH>Kredity</TH>
                </TR>
              </thead>
              <tbody>
                {zs.map(e=> (
                  <TR key={e.id}><TD>{e.code} — {e.name}</TD><TD>{e.credits}</TD></TR>
                ))}
              </tbody>
            </T>
          </div>
          <div>
            <div className="title">LS</div>
            <div className="muted small">Počet kreditov obdobia: {q.data?.credits.ls ?? 0}</div>
            <T>
              <thead>
                <TR>
                  <TH>Predmet</TH>
                  <TH>Kredity</TH>
                </TR>
              </thead>
              <tbody>
                {ls.map(e=> (
                  <TR key={e.id}><TD>{e.code} — {e.name}</TD><TD>{e.credits}</TD></TR>
                ))}
              </tbody>
            </T>
          </div>
        </div>
      </Card>

      <div className="row">
        <button className="btn" disabled={!q.data?.windows.studyEnrollmentOpen || submitM.isPending || (q.data && q.data.decisions && q.data.decisions.length>0)} onClick={()=>submitM.mutate()}>
          {submitM.isPending ? 'Odosielam…' : (q.data?.decisions?.length? 'Zápis odoslaný' : 'Odoslať zápis na štúdium')}
        </button>
        {!q.data?.windows.studyEnrollmentOpen && <span className="muted small" style={{marginLeft:12}}>Zápis na štúdium nie je otvorený.</span>}
      </div>

      {q.data?.decisions?.length ? (
        <div className="row" style={{marginTop:8, gap:8}}>
          <button className="btn ghost" onClick={()=>{
            const rows = [['Kód','Názov','Kredity']].concat((q.data?.enrollments||[]).map(e=>[e.code,e.name,String(e.credits)]));
            const csv = rows.map(r=>r.map(x=>`"${String(x).replaceAll('"','""')}"`).join(',')).join('\n');
            const blob = new Blob([csv], { type:'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href=url; a.download='zapisny-list.csv'; a.click(); URL.revokeObjectURL(url);
          }}>Export CSV</button>
        </div>
      ) : null}
    </div>
  );
}
