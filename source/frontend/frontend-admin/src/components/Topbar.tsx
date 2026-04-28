import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUser, logout } from '../lib/session';
import { toggleTheme } from '../lib/theme';
import { mockMe, mockTerm } from '../lib/mock';

export default function Topbar() {
  const nav = useNavigate();
  const u = getUser();

  const term = mockTerm;
  const meInfo = mockMe();

  const [theme, setTheme] = useState<'light' | 'dark'>(
    (document.documentElement.dataset.theme as 'light' | 'dark') || 'light'
  );

  useEffect(() => {
    const t = (document.documentElement.dataset.theme as 'light' | 'dark') || 'light';
    setTheme(t);
  }, []);

  const onToggleTheme = () => {
    const next = toggleTheme();
    setTheme(next);
  };

  return (
    <header className="topbar">
      <div className="brand" onClick={() => nav('/')} style={{ cursor: 'pointer' }}>
        AIS
      </div>

      <div className="spacer" />

      <div className="row gap info-section">
        <div className="pill accent">{term.year} {term.season}</div>
        <div className="pill">{meInfo.program}</div>
      </div>

      <div className="spacer" />

      <div className="topbar-right">
        <button
          className="btn ghost theme-toggle"
          onClick={onToggleTheme}
          title="Prepnúť tému"
          aria-label="Prepnúť tému"
        >
          {theme === 'dark' ? '🌙' : '☀️'}
        </button>

        {u ? (
          <>
            <div className="user-info">
              <span className="user-name">
                {u.firstName ?? ''} {u.lastName ?? ''}
              </span>
              <span className="user-role">{u.role}</span>
            </div>
            <button
              className="btn strong"
              onClick={() => {
                logout();
                nav('/login', { replace: true });
              }}
            >
              Odhlásiť
            </button>
          </>
        ) : (
          <button className="btn strong" onClick={() => nav('/login')}>
            Prihlásiť
          </button>
        )}
      </div>
    </header>
  );
}
