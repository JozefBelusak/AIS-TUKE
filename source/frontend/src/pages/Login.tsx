import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { setAuth, setActiveStudentId } from '../lib/session';
import { pushToast } from '../lib/toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetState, setResetState] = useState<'idle' | 'sent'>('idle');
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const loc = useLocation() as any;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      const { accessToken, user } = res.data;
      setAuth(accessToken, user);
      if (user.role === 'STUDENT') setActiveStudentId(user.id);
      if (user.mustChangePassword) {
        nav('/change-password', { replace: true });
      } else {
        nav(loc.state?.from?.pathname || '/offerings', { replace: true });
      }
    } catch (e: any) {
      pushToast('Prihlásenie zlyhalo: ' + (e?.response?.data?.message || e.message), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="stack" style={{ maxWidth: 400, margin: '40px auto' }}>
      <div className="row" style={{ justifyContent: 'center', marginBottom: 8 }}>
        <div
          className="brand hero"
          style={{ cursor: 'pointer' }}
          onClick={() => nav('/')}
          aria-label="AIS domov"
          title="AIS"
        >
          AIS | TUKE
        </div>
      </div>
      <h1>Prihlásenie</h1>
      <form onSubmit={onSubmit} className="stack" autoComplete="off">
        <input
          className="input"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="email"
          autoComplete="username"
        />
        <div style={{ position: 'relative' }}>
          <input
            className="input"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="heslo"
            autoComplete="new-password"
            style={{ paddingRight: 96 }}
          />
          <button
            type="button"
            className="btn ghost slim"
            style={{ position: 'absolute', top: '50%', right: 8, transform: 'translateY(-50%)' }}
            onClick={() => setShowPassword((v) => !v)}
          >
            {showPassword ? 'Skryť' : 'Zobraziť'}
          </button>
        </div>
        <button className="btn" disabled={loading}>{loading ? 'Prihlasujem…' : 'Prihlásiť'}</button>
      </form>
      <button
        className="btn ghost slim"
        type="button"
        onClick={async () => {
          if (!email) {
            pushToast('Zadaj najprv email, aby sme vedeli, komu resetovať heslo.', 'error');
            return;
          }
          try {
            await api.post('/auth/forgot-password', { email });
            setResetState('sent');
          } catch (err: any) {
            pushToast('Nepodarilo sa odoslať požiadavku.', 'error');
          }
        }}
      >
        Zabudol som heslo
      </button>
      {resetState === 'sent' && (
        <div className="notice info">
          Admin bol upozornený. Po resetovaní ti príde nové jednorazové heslo.
        </div>
      )}
      <p className="muted small">Tip: v seed-e je <code>student@ais.tuke.sk / dev-only</code> a učitelia <code>teacher1…</code></p>
    </div>
  );
}
