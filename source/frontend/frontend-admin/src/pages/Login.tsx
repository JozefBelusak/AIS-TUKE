// src/pages/Login.tsx
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { setAuth, setActiveStudentId } from '../lib/session';

export default function LoginPage() {
  const [email, setEmail] = useState('student@ais.tuke.sk');
  const [password, setPassword] = useState('dev-only');
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const loc = useLocation() as any;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      const { accessToken, user } = res.data; // { accessToken, user:{id,role,firstName,lastName} }
      setAuth(accessToken, user);
      // ak je to študent, môžeme rovno nastaviť aktívneho študenta na jeho user.id (MVP)
      if (user.role === 'STUDENT') setActiveStudentId(user.id);
      nav(loc.state?.from?.pathname || '/offerings', { replace: true });
    } catch (e: any) {
      alert('Prihlásenie zlyhalo: ' + (e?.response?.data?.message || e.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="stack" style={{ maxWidth: 400, margin: '40px auto' }}>
      <h1>Prihlásenie</h1>
      <form onSubmit={onSubmit} className="stack">
        <input className="input" value={email} onChange={e=>setEmail(e.target.value)} placeholder="email" />
        <input className="input" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="heslo" />
        <button className="btn" disabled={loading}>{loading ? 'Prihlasujem…' : 'Prihlásiť'}</button>
      </form>
      <p className="muted small">Tip: v seed-e je <code>student@ais.tuke.sk / dev-only</code> a učitelia <code>teacher1…</code></p>
    </div>
  );
}
