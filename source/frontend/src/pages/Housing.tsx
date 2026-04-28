// src/pages/Housing.tsx
import React, { useMemo, useState } from 'react';
import Card from '../components/Card';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { pushToast } from '../lib/toast';
import { T, TH, TR, TD } from '../components/Table';
import DataState from '../components/DataState';

type AppRow = {
  id: string;
  createdAt: string;
  status: 'PENDING'|'APPROVED'|'REJECTED';
  degreeStage: 'BC'|'ING'|'PHD';
  preferredDormId?: string;
  weightedScoreBc?: number;
  representation?: boolean;
  asMembership?: boolean;
  studentOrg?: boolean;
  studentCouncil?: boolean;
  studentPolice?: boolean;
  writtenPraise?: boolean;
  disciplinaryPunish?: boolean;
  orphanStatus?: 'NONE'|'HALF'|'FULL';
  previousStudyIssue?: boolean;
  distanceKm?: number;
  computedScore?: number;
  decisionReason?: string;
};

function computeScore(input: Partial<AppRow>): number {
  let score = 0;
  const stage = (input.degreeStage || 'BC').toUpperCase();
  if (stage === 'BC') score += 70;
  if (typeof input.weightedScoreBc === 'number') score += Math.max(0, Math.min(100, Math.floor(input.weightedScoreBc)));
  if (input.representation) score += 30;
  if (input.asMembership) score += 50;
  if (input.studentOrg) score += 20;
  if (input.studentCouncil) score += 50;
  if (input.studentPolice) score += 50;
  if (input.writtenPraise) score += 50;
  if (input.disciplinaryPunish) score -= 50;
  const orphan = (input.orphanStatus || 'NONE').toUpperCase();
  if (orphan === 'FULL' || orphan === 'HALF') score += 999;
  if (input.previousStudyIssue) score -= 999;
  const dist = Math.max(0, Math.min(100, Math.floor(input.distanceKm || 0)));
  score += dist;
  return score;
}

export default function HousingPage() {
  const qc = useQueryClient();
  const myQ = useQuery<AppRow[]>({ queryKey:['my-housing'], queryFn: async()=> (await api.get('/housing/my-applications')).data });
  type Dorm = { id:string; name:string; address:string; capacity?:number };
  const dormsQ = useQuery<Dorm[]>({ queryKey:['housing-dorms'], queryFn: async()=> (await api.get('/housing/dorms')).data });
  const myApps = myQ.data || [];
  const hasApproved = myApps.some(a => a.status === 'APPROVED');
  const hasPending = !hasApproved && myApps.some(a => a.status === 'PENDING');
  const lockReason = hasApproved
    ? 'Ubytovanie ti už bolo schválené. Novú žiadosť nie je možné podať.'
    : hasPending
      ? 'Žiadosť je v procese posudzovania. Počkaj na rozhodnutie ubytovacieho oddelenia.'
      : null;

  const [form, setForm] = useState<AppRow>({
    id: '',
    createdAt: '',
    status: 'PENDING',
    degreeStage: 'BC',
    preferredDormId: '',
    weightedScoreBc: 0,
    representation: false,
    asMembership: false,
    studentOrg: false,
    studentCouncil: false,
    studentPolice: false,
    writtenPraise: false,
    disciplinaryPunish: false,
    orphanStatus: 'NONE',
    previousStudyIssue: false,
    distanceKm: 0,
  });

  const previewScore = useMemo(()=> computeScore(form), [form]);

  const submitM = useMutation({
    mutationFn: async ()=>{
      const body = {
        degreeStage: form.degreeStage,
        preferredDormId: form.preferredDormId!,
        weightedScoreBc: form.weightedScoreBc,
        representation: form.representation,
        asMembership: form.asMembership,
        studentOrg: form.studentOrg,
        studentCouncil: form.studentCouncil,
        studentPolice: form.studentPolice,
        writtenPraise: form.writtenPraise,
        disciplinaryPunish: form.disciplinaryPunish,
        orphanStatus: form.orphanStatus,
        previousStudyIssue: form.previousStudyIssue,
        distanceKm: form.distanceKm,
      };
      if (!form.preferredDormId) throw new Error('Vyberte internát');
      await api.post('/housing/applications', body);
    },
    onSuccess: ()=>{
      qc.invalidateQueries({ queryKey:['my-housing'] });
      pushToast('Žiadosť odoslaná na posúdenie.', 'success');
    },
    onError: (e:any)=> pushToast('❌ ' + (e?.response?.data?.message || e.message || 'Chyba pri odoslaní.'), 'error')
  });

  const disableFields = !!lockReason;

  return (
    <div className="stack">
      <h1>Ubytovanie</h1>

      <Card>
        <div className="stack">
          <div className="title">Nová žiadosť</div>
          {lockReason && <div className="notice warn">{lockReason}</div>}

          <div className="row gap" style={{flexWrap:'wrap'}}>
            <label>
              <div className="muted small">Internát</div>
              <select className="input" value={form.preferredDormId}
                onChange={e=>setForm(f=>({...f, preferredDormId: e.target.value}))}
                disabled={disableFields}
                style={{ minWidth: 260 }}>
                <option value="">— Vyber internát —</option>
                {(dormsQ.data||[]).map(d=> <option key={d.id} value={d.id}>{d.name} — {d.address}</option>)}
              </select>
            </label>
            <label>
              <div className="muted small">Stupeň</div>
              <select className="input" value={form.degreeStage} onChange={e=>setForm(f=>({...f, degreeStage: e.target.value as any}))} disabled={disableFields}>
                <option value="BC">Bc.</option>
                <option value="ING">Ing.</option>
                <option value="PHD">PhD.</option>
              </select>
            </label>
            <label>
              <div className="muted small">Vážené body (Bc) 0–100</div>
              <input className="input" type="number" min={0} max={100} value={form.weightedScoreBc}
                onChange={e=>setForm(f=>({...f, weightedScoreBc: Number(e.target.value)}))} disabled={disableFields} style={{maxWidth:120}} />
            </label>
            <label>
              <div className="muted small">Vzdialenosť (km) 0–100</div>
              <input className="input" type="number" min={0} max={100} value={form.distanceKm}
                onChange={e=>setForm(f=>({...f, distanceKm: Number(e.target.value)}))} disabled={disableFields} style={{maxWidth:120}} />
            </label>
            <label>
              <div className="muted small">Sirotstvo</div>
              <select className="input" value={form.orphanStatus}
                onChange={e=>setForm(f=>({...f, orphanStatus: e.target.value as any}))} disabled={disableFields}>
                <option value="NONE">Žiadne</option>
                <option value="HALF">Polosirota</option>
                <option value="FULL">Sirota</option>
              </select>
            </label>
          </div>

          <div className="stack" style={{ gap: 8 }}>
            {([
              ['representation','Reprezentácia TUKE/fakulty'],
              ['asMembership','Členstvo v AS TUKE/fakulty'],
              ['studentOrg','Členstvo v štud. organizácií (BEST/IAESTE/...)'],
              ['studentCouncil','Členstvo v štud. radách'],
              ['studentPolice','Členstvo v štud. polícii'],
              ['writtenPraise','Písomná pochvala'],
              ['disciplinaryPunish','Disciplinárny priestupok/napomenutie'],
              ['previousStudyIssue','Predch. štúdium neukončené / nadštandardná dĺžka'],
            ] as const).map(([key,label])=> (
              <label key={key} className="row" style={{gap:8, alignItems:'center'}}>
                <input type="checkbox" checked={(form as any)[key] || false} onChange={e=>setForm(f=>({...f, [key]: e.target.checked } as any))} disabled={disableFields} />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div className="row between" style={{alignItems:'center'}}>
            <div className="pill accent">Predbežné body: {previewScore}</div>
            <button className="btn" onClick={()=>submitM.mutate()} disabled={submitM.isPending || disableFields} title={lockReason || undefined}>
              {submitM.isPending ? 'Odosielam…' : 'Odoslať žiadosť'}
            </button>
          </div>

          <p className="muted small">Poznámka: Pre niektoré nároky (reprezentácia, členstvá, pochvala) je potrebné doručiť potvrdenia na ubytovací referát, inak môže byť žiadosť zamietnutá.</p>
        </div>
      </Card>

      <Card>
        <div className="title">Moje žiadosti</div>
        <DataState loading={myQ.isLoading} error={myQ.error} empty={!myQ.data?.length}>
          <T>
            <thead>
              <TR>
                <TH>Internát</TH>
                <TH>Dátum</TH>
                <TH>Stupeň</TH>
                <TH>Body</TH>
                <TH>Status</TH>
                <TH>Poznámka</TH>
              </TR>
            </thead>
            <tbody>
              {(myQ.data || []).map(a => (
                <TR key={a.id}>
                  <TD>{(() => {
                    const d = (dormsQ.data||[]).find(x=>x.id===a.preferredDormId);
                    return d ? d.name : '—';
                  })()}</TD>
                  <TD>{new Date(a.createdAt).toLocaleString()}</TD>
                  <TD>{a.degreeStage}</TD>
                  <TD>{typeof a.computedScore === 'number' ? a.computedScore : computeScore(a)}</TD>
                  <TD>
                    <span className="pill">{a.status}</span>
                  </TD>
                  <TD>{a.decisionReason || '—'}</TD>
                </TR>
              ))}
            </tbody>
          </T>
        </DataState>
      </Card>
    </div>
  );
}
