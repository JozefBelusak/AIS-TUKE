import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUser, logout } from '../lib/session';
import { toggleTheme } from '../lib/theme';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export default function Topbar() {
  const nav = useNavigate();
  const u = getUser();

  const termQ = useQuery({
    queryKey: ['term-active'],
    queryFn: async () => (await api.get('/terms/active')).data as { id:string; year:number; season:string; isActive:boolean },
  });

  const role = u?.role;
  const studentQ = useQuery({
    enabled: role === 'STUDENT',
    queryKey: ['student-me'],
    queryFn: async () => (await api.get('/students/me')).data as { program:string; year:number },
  });
  const studentProfileQ = useQuery({
    enabled: role === 'STUDENT',
    queryKey: ['student-profile'],
    queryFn: async () => (await api.get('/students/profile')).data as any,
  });
  const teacherQ = useQuery({
    enabled: role === 'TEACHER',
    queryKey: ['teacher-me'],
    queryFn: async () => (await api.get('/teachers/me')).data as { dept:string },
  });

  const seasonLabel = useMemo(()=>{
    const s = termQ.data?.season;
    if (s === 'ZS') return 'Zimný semester';
    if (s === 'LS') return 'Letný semester';
    return s || '';
  }, [termQ.data?.season]);

  // Term switcher (global) – stores selected term in localStorage and reloads
  const termsQ = useQuery({ queryKey:['terms'], queryFn: async()=> (await api.get('/terms')).data as Array<{id:string; year:number; season:string}> });
  const [selectedTerm, setSelectedTerm] = useState<string | ''>(()=> localStorage.getItem('ais.termId') || '');
  useEffect(()=>{ if (selectedTerm) localStorage.setItem('ais.termId', selectedTerm); }, [selectedTerm]);

  // For students: show live state of registration windows for current term
  const windowsQ = useQuery<{ windows: { subjectSelectionOpen: boolean; courseEnrollmentOpen: boolean; studyEnrollmentOpen: boolean } } | null>({
    enabled: role === 'STUDENT',
    queryKey: ['tb-windows', selectedTerm],
    queryFn: async () => {
      try {
        const r = await api.get('/study/enrollment/overview', { params: selectedTerm ? { termId: selectedTerm } : {} });
        return r.data as any;
      } catch {
        return null;
      }
    },
    refetchInterval: 5000,
  });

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

  const displayTerm = useMemo(()=>{
    if (selectedTerm && termsQ.data) return termsQ.data.find(t=>t.id===selectedTerm) || termQ.data;
    return termQ.data;
  }, [selectedTerm, termsQ.data, termQ.data]);


  return (
    <header className="topbar">
      <div className="brand" onClick={() => nav('/')} style={{ cursor: 'pointer' }}>
        AIS
      </div>

      <div className="spacer" />

      <div className="row gap info-section">
        {displayTerm ? (
          <div className="pill accent">{displayTerm.year} {(displayTerm.season==='ZS'?'Zimný semester': displayTerm.season==='LS'?'Letný semester': displayTerm.season)}</div>
        ) : null}
        {role === 'STUDENT' && windowsQ.data?.windows?.subjectSelectionOpen ? (
          <div className="pill" style={{ background: 'color-mix(in oklab, var(--brand) 18%, var(--panel))' }}>
            Práve prebieha: zápis predmetov
          </div>
        ) : null}
        {role === 'STUDENT' && windowsQ.data?.windows?.courseEnrollmentOpen ? (
          <div className="pill" style={{ background: 'color-mix(in oklab, var(--brand) 30%, var(--panel))' }}>
            Práve prebieha: zápis do rozvrhu
          </div>
        ) : null}
        {role === 'STUDENT' && windowsQ.data?.windows?.studyEnrollmentOpen ? (
          <div className="pill" style={{ background: 'color-mix(in oklab, var(--ok) 18%, var(--panel))' }}>
            Práve prebieha: zápis na štúdium
          </div>
        ) : null}
        {role === 'STUDENT' && studentQ.data ? (
          <div className="pill">{studentQ.data.program} ({studentQ.data.year}. ročník)</div>
        ) : null}
        {role === 'TEACHER' && teacherQ.data ? (
          <div className="pill">{teacherQ.data.dept}</div>
        ) : null}
        {role === 'ADMIN' ? null : null}
      </div>

      <div className="spacer" />

      {/* Term switcher */}
      <div className="row gap">
        <select className="input" value={selectedTerm}
          onChange={(e)=>{ setSelectedTerm(e.target.value); window.location.reload(); }}
          title="Prepnut semester"
          style={{minWidth: 180}}>
          <option value="">Aktívny semester</option>
          {(termsQ.data||[]).map(t=> (
            <option key={t.id} value={t.id}>{t.year} {t.season}</option>
          ))}
        </select>
      </div>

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
