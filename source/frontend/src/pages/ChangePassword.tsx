import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { getUser, setActiveStudentId, setAuth } from '../lib/session';
import { pushToast } from '../lib/toast';

export default function ChangePasswordPage() {
  const nav = useNavigate();
  const user = getUser();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      pushToast('Vyplň všetky polia', 'error');
      return;
    }
    if (newPassword.length < 8) {
      pushToast('Nové heslo musí mať aspoň 8 znakov.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      pushToast('Heslá sa nezhodujú.', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/change-password', { currentPassword, newPassword });
      const { accessToken, user: updatedUser } = res.data;
      setAuth(accessToken, updatedUser);
      if (updatedUser.role === 'STUDENT') {
        setActiveStudentId(updatedUser.id);
      }
      pushToast('Heslo bolo zmenené.', 'success');
      nav('/', { replace: true });
    } catch (err: any) {
      pushToast('Zmena hesla zlyhala: ' + (err?.response?.data?.message || err?.message), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="stack" style={{ maxWidth: 420, margin: '40px auto' }}>
      <h1>Zmena hesla</h1>
      <p className="muted small">
        {user?.mustChangePassword
          ? 'Pred pokračovaním je potrebné nastaviť nové heslo.'
          : 'Tu si môžeš kedykoľvek aktualizovať svoje heslo.'}
      </p>
      <form onSubmit={onSubmit} className="stack">
        <input
          className="input"
          type="password"
          placeholder="Aktuálne heslo"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
        <input
          className="input"
          type="password"
          placeholder="Nové heslo (min. 8 znakov)"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
        <input
          className="input"
          type="password"
          placeholder="Potvrď nové heslo"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
        <button className="btn" disabled={loading}>
          {loading ? 'Ukladám…' : 'Uložiť nové heslo'}
        </button>
      </form>
    </div>
  );
}
