import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import { T, TH, TR, TD } from '../components/Table';
import DataState from '../components/DataState';
import { api, getOrMock } from '../lib/api';
import { mockAdminUsers } from '../lib/mock';
import { pushToast } from '../lib/toast';

type Role = 'STUDENT' | 'TEACHER' | 'ADMIN' | 'DEPT_ADMIN';
type Status = 'ACTIVE' | 'BLOCKED';
type AdminUser = {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role: Role;
  status: Status;
  twoFAEnabled?: boolean;
  createdAt: string;
  lastLoginAt?: string;
  mustChangePassword?: boolean;
  passwordResetRequested?: boolean;
};
type AdminUserCreateResult = { user: AdminUser; temporaryPassword?: string };

export default function AdminUsers() {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [role, setRole] = useState<Role | ''>('');
  const [status, setStatus] = useState<Status | ''>('');
  const [showCreate, setShowCreate] = useState(false);
  const [newUser, setNewUser] = useState<{ firstName: string; lastName: string; role: Role; departmentId?: string }>(
    { firstName: '', lastName: '', role: 'STUDENT', departmentId: '' }
  );
  const [tempNotices, setTempNotices] = useState<Array<{ email: string; password: string }>>([]);

  const slugify = (value?: string) =>
    (value || '')
      .normalize('NFD')
      .replace(/\p{Diacritic}+/gu, '')
      .replace(/[^a-zA-Z0-9]+/g, '.')
      .replace(/\.+/g, '.')
      .replace(/^\.|\.$/g, '')
      .toLowerCase();
  const emailPreview = (() => {
    const first = slugify(newUser.firstName);
    const last = slugify(newUser.lastName);
    const local = [first, last].filter(Boolean).join('.') || 'user';
    return `${local}@ais.tuke.sk`;
  })();

  const usersQ = useQuery<AdminUser[]>({
    queryKey: ['admin-users'],
    queryFn: async () => await getOrMock('/admin/users', mockAdminUsers),
  });

  // Departments for DeptAdmin assignment
  type Department = { id:string; code:string; name:string };
  const taxQ = useQuery<{ departments: Department[] }>({ queryKey:['taxonomy'], queryFn: async()=> (await api.get('/admin/taxonomy')).data });

  // Current DeptAdmin mapping
  type DepAdminRow = { user: { id:string }, department: { id:string; code:string; name:string } };
  const depAdminsQ = useQuery<DepAdminRow[]>({ queryKey:['admin-depadmins'], queryFn: async()=> (await api.get('/admin/department-admins')).data });
  const depAdminByUser = useMemo(()=> {
    const m = new Map<string, { id:string; code:string; name:string }>();
    (depAdminsQ.data||[]).forEach(r=> m.set(r.user.id, r.department));
    return m;
  }, [depAdminsQ.data]);

  const filtered = useMemo(() => {
    const items = usersQ.data ?? [];
    return items.filter(u => {
      if (q) {
        const s = `${u.email} ${u.firstName||''} ${u.lastName||''}`.toLowerCase();
        if (!s.includes(q.toLowerCase())) return false;
      }
      if (role && u.role !== role) return false;
      if (status && u.status !== status) return false;
      return true;
    });
  }, [usersQ.data, q, role, status]);

  const createM = useMutation<AdminUserCreateResult>({
    mutationFn: async () => {
      if (newUser.role === 'DEPT_ADMIN') {
        if (!newUser.departmentId) throw new Error('Vyberte katedru pre Dept Admina');
        const res = await api.post('/admin/department-admins', { firstName: newUser.firstName, lastName: newUser.lastName, departmentId: newUser.departmentId });
        return res.data as AdminUserCreateResult;
      } else {
        const res = await api.post('/admin/users', { firstName: newUser.firstName, lastName: newUser.lastName, role: newUser.role });
        return res.data as AdminUserCreateResult;
      }
    },
    onSuccess: (payload) => {
      const created = payload.user;
      qc.setQueryData<AdminUser[] | undefined>(['admin-users'], (prev) => [created, ...(prev || [])]);
      if (payload.temporaryPassword) {
        setTempNotices((prev) => [{ email: created.email, password: payload.temporaryPassword! }, ...prev].slice(0, 5));
        pushToast(`Dočasné heslo pre ${created.email}: ${payload.temporaryPassword}`, 'info');
      }
      setShowCreate(false);
      setNewUser({ firstName: '', lastName: '', role: 'STUDENT', departmentId: '' });
      qc.invalidateQueries({ queryKey:['admin-depadmins'] });
    },
    onError: () => {
      // Optimistic mock add when backend not present
      const mock: AdminUser = {
        id: 'tmp-' + Math.random().toString(36).slice(2),
        email: emailPreview,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        role: newUser.role,
        status: 'ACTIVE',
        twoFAEnabled: false,
        createdAt: new Date().toISOString(),
        mustChangePassword: true,
      };
      qc.setQueryData<AdminUser[] | undefined>(['admin-users'], (prev) => [mock, ...(prev || [])]);
      setShowCreate(false);
      setNewUser({ firstName: '', lastName: '', role: 'STUDENT', departmentId: '' });
      pushToast('Backend nedostupný – vytvorený len v mock dátach.', 'warn');
    },
  });

  const patchUser = useMutation({
    mutationFn: async (payload: { id: string; patch: Partial<AdminUser> }) => {
      const { id, patch } = payload;
      const res = await api.patch(`/admin/users/${id}`, patch);
      return res.data as AdminUser;
    },
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: ['admin-users'] });
      const prev = qc.getQueryData<AdminUser[]>(['admin-users']);
      qc.setQueryData<AdminUser[] | undefined>(['admin-users'], (curr) => (curr || []).map(u => u.id === id ? { ...u, ...patch } : u));
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(['admin-users'], ctx.prev);
      // error toast handled globally
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  const resetPasswordM = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.post(`/admin/users/${id}/reset-password`, {});
      return res.data as AdminUserCreateResult;
    },
    onSuccess: (payload) => {
      const updated = payload.user;
      qc.setQueryData<AdminUser[] | undefined>(['admin-users'], (prev) =>
        (prev || []).map((u) => (u.id === updated.id ? { ...u, ...updated } : u)),
      );
      if (payload.temporaryPassword) {
        setTempNotices((prev) => [{ email: updated.email, password: payload.temporaryPassword! }, ...prev].slice(0, 5));
        pushToast(`Dočasné heslo pre ${updated.email}: ${payload.temporaryPassword}`, 'info');
      }
    },
    onError: () => pushToast('Reset hesla zlyhal.', 'error'),
  });

  // Assign department to DeptAdmin
  const assignDeptM = useMutation({
    mutationFn: async (p: { userId:string; departmentId: string }) => (await api.patch(`/admin/department-admins/${p.userId}`, { departmentId: p.departmentId })).data,
    onSuccess: ()=> qc.invalidateQueries({ queryKey:['admin-depadmins'] }),
  });

  const [confirmDelete, setConfirmDelete] = useState<{ id: string; email: string; name: string } | null>(null);
  const deleteM = useMutation({
    mutationFn: async (p: { id: string }) => {
      await api.delete(`/admin/users/${p.id}`);
      return p.id;
    },
    onSuccess: (id) => {
      qc.setQueryData<AdminUser[] | undefined>(['admin-users'], (prev) => (prev || []).filter(u => u.id !== id));
      pushToast('Používateľ odstránený.', 'success');
      setConfirmDelete(null);
    },
  });

  return (
    <div className="stack">
      <h1>Používatelia</h1>
      <div className="row gap" style={{ alignItems: 'center' }}>
        <input className="input" placeholder="Hľadať meno/email" value={q} onChange={(e)=>setQ(e.target.value)} style={{ maxWidth: 260 }} />
        <select className="input" value={role} onChange={(e)=>setRole((e.target.value||'') as Role | '')} style={{ maxWidth: 160 }}>
          <option value="">— Rola —</option>
          <option value="STUDENT">STUDENT</option>
          <option value="TEACHER">TEACHER</option>
          <option value="ADMIN">ADMIN</option>
          <option value="DEPT_ADMIN">DEPT_ADMIN</option>
        </select>
        <select className="input" value={status} onChange={(e)=>setStatus((e.target.value||'') as Status | '')} style={{ maxWidth: 160 }}>
          <option value="">— Status —</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="BLOCKED">BLOCKED</option>
        </select>
        <div className="spacer" />
        <button className="btn" onClick={()=>setShowCreate(v=>!v)}>{showCreate ? 'Zrušiť' : '+ Nový používateľ'}</button>
      </div>

      {showCreate && (
        <Card>
          <div className="stack">
            <div className="row gap">
              <input className="input" placeholder="Meno" value={newUser.firstName} onChange={e=>setNewUser(v=>({ ...v, firstName: e.target.value }))} />
              <input className="input" placeholder="Priezvisko" value={newUser.lastName} onChange={e=>setNewUser(v=>({ ...v, lastName: e.target.value }))} />
              <select
                className="input"
                value={newUser.role === 'DEPT_ADMIN' ? `DEPT_ADMIN:${newUser.departmentId || ''}` : newUser.role}
                onChange={e=>{
                  const val = e.target.value;
                  if (val.startsWith('DEPT_ADMIN:')) {
                    const depId = val.split(':')[1] || '';
                    setNewUser(v=>({ ...v, role: 'DEPT_ADMIN', departmentId: depId }));
                  } else {
                    setNewUser(v=>({ ...v, role: val as Role, departmentId: '' }));
                  }
                }}
              >
                <option value="STUDENT">STUDENT</option>
                <option value="TEACHER">TEACHER</option>
                <option value="ADMIN">ADMIN</option>
                {(taxQ.data?.departments||[]).map(d=> (
                  <option key={d.id} value={`DEPT_ADMIN:${d.id}`}>{d.code}-ADMIN</option>
                ))}
              </select>
            </div>
            <div className="muted small">Email bude vytvorený automaticky: <strong>{emailPreview}</strong></div>
            <div className="row">
              <button className="btn" disabled={!newUser.firstName || !newUser.lastName || (newUser.role === 'DEPT_ADMIN' && !newUser.departmentId)} onClick={()=>createM.mutate()}>
                {createM.isPending ? 'Ukladám…' : 'Vytvoriť používateľa'}
              </button>
            </div>
          </div>
        </Card>
      )}

      {tempNotices.length > 0 && (
        <Card>
          <div className="stack">
            {tempNotices.map((info, idx) => (
              <div key={`${info.email}-${idx}`} className="notice info" role="status">
                Dočasné heslo pre <strong>{info.email}</strong>: <code>{info.password}</code>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <DataState loading={usersQ.isLoading} error={usersQ.error} empty={!filtered.length}>
          <T className="compact">
            <colgroup>
              <col style={{ width: '18%' }} />
              <col style={{ width: '22%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '6%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '8%' }} />
            </colgroup>
            <thead>
              <TR>
                <TH>Meno</TH>
                <TH>E-mail</TH>
                <TH>Rola</TH>
                <TH>Katedra</TH>
                <TH>Status</TH>
                <TH>2FA</TH>
                <TH>Posledné prihlásenie</TH>
                <TH>Akcie</TH>
              </TR>
            </thead>
            <tbody>
              {filtered.map(u => (
                <TR key={u.id} className={u.passwordResetRequested ? 'row-highlight' : undefined}>
                  <TD>{[u.firstName, u.lastName].filter(Boolean).join(' ') || '—'}</TD>
                  <TD>{u.email}</TD>
                  <TD>
                    <select
                      className="input compact"
                      value={u.role === 'DEPT_ADMIN' ? `DEPT_ADMIN:${depAdminByUser.get(u.id)?.id || ''}` : u.role}
                      onChange={(e)=>{
                        const val = e.target.value;
                        if (val.startsWith('DEPT_ADMIN:')) {
                          const depId = val.split(':')[1] || '';
                          assignDeptM.mutate({ userId: u.id, departmentId: depId });
                        } else {
                          patchUser.mutate({ id: u.id, patch: { role: val as Role } });
                        }
                      }}
                    >
                      <option value="STUDENT">STUDENT</option>
                      <option value="TEACHER">TEACHER</option>
                      <option value="ADMIN">ADMIN</option>
                      {(taxQ.data?.departments||[]).map(d=> (
                        <option key={d.id} value={`DEPT_ADMIN:${d.id}`}>{d.code}-ADMIN</option>
                      ))}
                    </select>
                  </TD>
                  <TD>
                    {u.role === 'DEPT_ADMIN' ? (
                      <span className="muted tiny">{depAdminByUser.get(u.id)?.code || '–'}</span>
                    ) : (
                      <span className="muted tiny">–</span>
                    )}
                  </TD>
                  <TD>
                    <select className="input compact" value={u.status} onChange={(e)=>patchUser.mutate({ id: u.id, patch: { status: e.target.value as Status }})}>
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="BLOCKED">BLOCKED</option>
                    </select>
                  </TD>
                  <TD>{u.twoFAEnabled ? 'Áno' : 'Nie'}</TD>
                  <TD>{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : '—'}</TD>
                  <TD className="nowrap">
                    <div className="row gap" style={{ justifyContent: 'flex-end', alignItems: 'center' }}>
                      <button className="btn ghost slim" onClick={()=>resetPasswordM.mutate(u.id)} disabled={resetPasswordM.isPending}>
                        {resetPasswordM.isPending ? 'Resetujem…' : 'Reset hesla'}
                      </button>
                      <button
                        className="btn danger slim"
                        onClick={()=> setConfirmDelete({ id: u.id, email: u.email, name: [u.firstName, u.lastName].filter(Boolean).join(' ') }) }
                        disabled={deleteM.isPending}
                      >
                        Odstrániť
                      </button>
                    </div>
                  </TD>
                </TR>
              ))}
            </tbody>
          </T>
        </DataState>
      </Card>
      {confirmDelete && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h3>Odstránenie používateľa</h3>
            <p className="muted small">Naozaj chceš odstrániť používateľa <strong>{confirmDelete.name || confirmDelete.email}</strong> ({confirmDelete.email})?</p>
            <div className="row gap" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
              <button className="btn ghost" onClick={()=> setConfirmDelete(null)} disabled={deleteM.isPending}>Zrušiť</button>
              <button className="btn danger" onClick={()=> deleteM.mutate({ id: confirmDelete.id })} disabled={deleteM.isPending}>
                {deleteM.isPending ? 'Odstraňujem…' : 'Potvrdiť odstránenie'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

