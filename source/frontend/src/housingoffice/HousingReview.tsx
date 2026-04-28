import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import { T, TH, TR, TD } from '../components/Table';
import DataState from '../components/DataState';
import { api } from '../lib/api';
import { pushToast } from '../lib/toast';

type AppRow = {
  id: string;
  createdAt: string;
  status: 'PENDING'|'APPROVED'|'REJECTED';
  student: { id:string; email:string; firstName:string; lastName:string };
  dorm?: { id:string; name:string; address:string };
  inputs: {
    degreeStage: string;
    weightedScoreBc?: number;
    representation?: boolean;
    asMembership?: boolean;
    studentOrg?: boolean;
    studentCouncil?: boolean;
    studentPolice?: boolean;
    writtenPraise?: boolean;
    disciplinaryPunish?: boolean;
    orphanStatus?: string;
    previousStudyIssue?: boolean;
    distanceKm?: number;
  };
  computedScore: number;
  decisionReason?: string;
};

export default function HousingOfficeHousing(){
  const qc = useQueryClient();
  const [status, setStatus] = useState<'PENDING'|'APPROVED'|'REJECTED'>('PENDING');
  const appsQ = useQuery<AppRow[]>({ queryKey:['ho-housing', status], queryFn: async()=> (await api.get('/housingoffice/housing/applications', { params: { status } })).data });

  const [rejectModal, setRejectModal] = useState<{ id: string; name: string; email: string; reason: string } | null>(null);
  const decideM = useMutation({
    mutationFn: async (p: { id: string; decision: 'APPROVE'|'REJECT'; reason?: string }) => {
      await api.post(`/housingoffice/housing/applications/${p.id}/decision`, { decision: p.decision, reason: p.reason || '' });
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey:['ho-housing'] });
      if (variables.decision === 'APPROVE') pushToast('Žiadosť schválená.', 'success');
      if (variables.decision === 'REJECT') pushToast('Žiadosť zamietnutá.', 'warn');
      setRejectModal(null);
    },
    onError: (e:any)=> pushToast('❌ '+(e?.response?.data?.message || e.message || 'Akcia zlyhala.'), 'error'),
  });

  const sorted = useMemo(()=> (appsQ.data||[]).slice().sort((a,b)=> b.computedScore - a.computedScore), [appsQ.data]);

  return (
    <div className="stack">
      <h1>Žiadosti o ubytovanie</h1>

      <div className="row gap" style={{alignItems:'center'}}>
        <select className="input" value={status} onChange={(e)=>setStatus(e.target.value as any)}>
          <option value="PENDING">Čakajúce</option>
          <option value="APPROVED">Schválené</option>
          <option value="REJECTED">Zamietnuté</option>
        </select>
      </div>

      <Card>
        <DataState loading={appsQ.isLoading} error={appsQ.error} empty={!sorted.length}>
          <T>
            <thead>
              <TR>
                <TH>Študent</TH>
                <TH>Internát</TH>
                <TH>Punkty</TH>
                <TH>Vzdialenosť</TH>
                <TH>Detaily</TH>
                <TH>Akcie</TH>
              </TR>
            </thead>
            <tbody>
              {sorted.map(a => (
                <TR key={a.id}>
                  <TD>
                    <div className="title">{a.student.firstName} {a.student.lastName}</div>
                    <div className="muted small">{a.student.email}</div>
                  </TD>
                  <TD>{a.dorm?.name || '—'}</TD>
                  <TD><strong>{a.computedScore}</strong></TD>
                  <TD>{a.inputs.distanceKm ?? 0} km</TD>
                  <TD>
                    <details>
                      <summary>Zobraziť</summary>
                      <ul className="muted small">
                        <li>Stupeň: {a.inputs.degreeStage}</li>
                        <li>Vážené body (Bc): {a.inputs.weightedScoreBc ?? 0}</li>
                        <li>Reprezentácia: {a.inputs.representation ? 'Áno' : 'Nie'}</li>
                        <li>AS členstvo: {a.inputs.asMembership ? 'Áno' : 'Nie'}</li>
                        <li>Štud. org.: {a.inputs.studentOrg ? 'Áno' : 'Nie'}</li>
                        <li>Štud. rady: {a.inputs.studentCouncil ? 'Áno' : 'Nie'}</li>
                        <li>Štud. polícia: {a.inputs.studentPolice ? 'Áno' : 'Nie'}</li>
                        <li>Pochvala: {a.inputs.writtenPraise ? 'Áno' : 'Nie'}</li>
                        <li>Disciplinárne: {a.inputs.disciplinaryPunish ? 'Áno' : 'Nie'}</li>
                        <li>Sirota: {a.inputs.orphanStatus}</li>
                        <li>Predch. štúdium problém: {a.inputs.previousStudyIssue ? 'Áno' : 'Nie'}</li>
                        {a.decisionReason && <li>Dôvod: {a.decisionReason}</li>}
                      </ul>
                    </details>
                  </TD>
                  <TD>
                    {a.status === 'PENDING' ? (
                      <div className="row gap">
                        <button className="btn" onClick={()=>decideM.mutate({ id:a.id, decision:'APPROVE' })} disabled={decideM.isPending}>Schváliť</button>
                        <button className="btn ghost" onClick={()=>{
                          setRejectModal({ id: a.id, name: `${a.student.firstName} ${a.student.lastName}`.trim(), email: a.student.email, reason: '' });
                        }} disabled={decideM.isPending}>Zamietnuť</button>
                      </div>
                    ) : (
                      <span className="pill">{a.status}</span>
                    )}
                  </TD>
                </TR>
              ))}
            </tbody>
          </T>
        </DataState>
      </Card>
      {rejectModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card" style={{ width: 'min(480px, 100%)' }}>
            <h3>Zamietnuť žiadosť</h3>
            <p className="muted small">Študent: <strong>{rejectModal.name}</strong> ({rejectModal.email})</p>
            <textarea
              className="input"
              rows={4}
              placeholder="Dôvod zamietnutia (voliteľné)"
              value={rejectModal.reason}
              onChange={(e)=> setRejectModal((prev) => prev ? ({ ...prev, reason: e.target.value }) : prev)}
              style={{ width: '100%', resize: 'vertical', marginTop: 12 }}
            />
            <div className="row gap" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
              <button className="btn ghost" onClick={()=> setRejectModal(null)} disabled={decideM.isPending}>Zrušiť</button>
              <button className="btn danger" onClick={()=> rejectModal && decideM.mutate({ id: rejectModal.id, decision:'REJECT', reason: rejectModal.reason })} disabled={decideM.isPending}>
                {decideM.isPending ? 'Spracúvam…' : 'Potvrdiť zamietnutie'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
