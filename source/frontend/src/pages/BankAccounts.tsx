import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { api } from '../lib/api';
import { pushToast } from '../lib/toast';

type BankAccount = {
  id: string;
  owner: string;
  bank: string;
  account: string;
  validFrom: string;
};

export default function BankAccountsPage() {
  const qc = useQueryClient();
  const listQ = useQuery<BankAccount[]>({
    queryKey: ['bank-accounts'],
    queryFn: async () => (await api.get('/students/bank-accounts')).data,
  });

  const [form, setForm] = useState({
    owner: '',
    bank: '',
    account: '',
    validFrom: new Date().toISOString().slice(0, 10),
  });

  const createM = useMutation({
    mutationFn: async () =>
      (await api.post('/students/bank-accounts', { ...form })).data,
    onSuccess: () => {
      pushToast('Bankové spojenie pridané.', 'success');
      setForm({
        owner: '',
        bank: '',
        account: '',
        validFrom: new Date().toISOString().slice(0, 10),
      });
      qc.invalidateQueries({ queryKey: ['bank-accounts'] });
    },
  });

  const updateM = useMutation({
    mutationFn: async (payload: BankAccount) =>
      (await api.patch(`/students/bank-accounts/${payload.id}`, payload)).data,
    onSuccess: () => {
      pushToast('Bankové spojenie upravené.', 'success');
      qc.invalidateQueries({ queryKey: ['bank-accounts'] });
    },
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<BankAccount>>({});

  return (
    <div className="stack">
      <h1>Bankové spojenia</h1>

      <Card>
        <div className="stack" style={{ gap: 12 }}>
          <div className="title">Pridať nové bankové spojenie</div>
          <div className="grid two">
            <label className="stack small-gap">
              <span className="muted small">Vlastník účtu</span>
              <input
                className="input"
                placeholder="napr. Jozef Belušák"
                value={form.owner}
                onChange={(e) => setForm((prev) => ({ ...prev, owner: e.target.value }))}
              />
            </label>
            <label className="stack small-gap">
              <span className="muted small">Banka</span>
              <input
                className="input"
                placeholder="napr. Tatra banka"
                value={form.bank}
                onChange={(e) => setForm((prev) => ({ ...prev, bank: e.target.value }))}
              />
            </label>
            <label className="stack small-gap">
              <span className="muted small">Číslo účtu / IBAN</span>
              <input
                className="input"
                placeholder="IBAN"
                value={form.account}
                onChange={(e) => setForm((prev) => ({ ...prev, account: e.target.value }))}
              />
            </label>
            <label className="stack small-gap">
              <span className="muted small">Platné od</span>
              <input
                className="input"
                type="date"
                value={form.validFrom}
                onChange={(e) => setForm((prev) => ({ ...prev, validFrom: e.target.value }))}
              />
            </label>
          </div>
          <div className="row gap" style={{ justifyContent: 'flex-start' }}>
            <button
              className="btn"
              onClick={() => createM.mutate()}
              disabled={createM.isPending || !form.owner || !form.bank || !form.account}
            >
              {createM.isPending ? 'Ukladám…' : 'Pridať účet'}
            </button>
          </div>
        </div>
      </Card>

      <div className="stack" style={{ gap: 12 }}>
        <DataState loading={listQ.isLoading} error={listQ.error as any} empty={(listQ.data ?? []).length === 0}>
          {(listQ.data ?? []).map((acc) => {
            const isEditing = editingId === acc.id;
            const rowDraft = isEditing ? draft : acc;
            return (
              <Card key={acc.id}>
                <div className="grid two" style={{ gap: 12 }}>
                  <label className="stack small-gap">
                    <span className="muted tiny">Vlastník účtu</span>
                    {isEditing ? (
                      <input
                        className="input"
                        value={rowDraft.owner ?? ''}
                        onChange={(e) => setDraft((prev) => ({ ...prev, owner: e.target.value }))}
                      />
                    ) : (
                      <div className="title small">{acc.owner}</div>
                    )}
                  </label>
                  <label className="stack small-gap">
                    <span className="muted tiny">Banka</span>
                    {isEditing ? (
                      <input
                        className="input"
                        value={rowDraft.bank ?? ''}
                        onChange={(e) => setDraft((prev) => ({ ...prev, bank: e.target.value }))}
                      />
                    ) : (
                      <div>{acc.bank}</div>
                    )}
                  </label>
                  <label className="stack small-gap">
                    <span className="muted tiny">Číslo účtu</span>
                    {isEditing ? (
                      <input
                        className="input"
                        value={rowDraft.account ?? ''}
                        onChange={(e) => setDraft((prev) => ({ ...prev, account: e.target.value }))}
                      />
                    ) : (
                      <div>{acc.account}</div>
                    )}
                  </label>
                  <label className="stack small-gap">
                    <span className="muted tiny">Platné od</span>
                    {isEditing ? (
                      <input
                        className="input"
                        type="date"
                        value={(rowDraft.validFrom ?? '').slice(0, 10)}
                        onChange={(e) => setDraft((prev) => ({ ...prev, validFrom: e.target.value }))}
                      />
                    ) : (
                      <div>{new Date(acc.validFrom).toLocaleDateString()}</div>
                    )}
                  </label>
                </div>
                <div className="row gap" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
                  {isEditing ? (
                    <>
                      <button
                        className="btn"
                        onClick={() => {
                          setEditingId(null);
                          updateM.mutate({ ...acc, ...(draft as any) });
                          setDraft({});
                        }}
                      >
                        Uložiť
                      </button>
                      <button
                        className="btn ghost"
                        onClick={() => {
                          setEditingId(null);
                          setDraft({});
                        }}
                      >
                        Zrušiť
                      </button>
                    </>
                  ) : (
                    <button
                      className="btn secondary"
                      onClick={() => {
                        setEditingId(acc.id);
                        setDraft(acc);
                      }}
                    >
                      Upraviť
                    </button>
                  )}
                </div>
              </Card>
            );
          })}
        </DataState>
      </div>
    </div>
  );
}
