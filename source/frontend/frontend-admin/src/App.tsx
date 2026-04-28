// src/App.tsx
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import Topbar from './components/Topbar';
import { getUser } from './lib/session';

export default function App() {
  const u = getUser();
  const loc = useLocation();

  
const isTeacher = u?.role === 'TEACHER';
const isAdmin = u?.role === 'ADMIN';

const adminNav = (
  <>
    <NavLink to="/a/home" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
      Admin – Úvod
    </NavLink>
    <NavLink to="/a/offerings" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
      Tvorba rozvrhu
    </NavLink>
    <NavLink to="/a/teachers" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
      Učitelia
    </NavLink>
  </>
);


  const studentNav = (
    <>
      <NavLink to="/home" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Úvod
      </NavLink>

      <NavLink to="/offerings" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Ponuky
      </NavLink>
      <NavLink to="/my" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Moje zápisy
      </NavLink>
      <NavLink to="/timetable" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Rozvrh
      </NavLink>
      <NavLink to="/exams" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Skúšky
      </NavLink>
      <NavLink to="/housing" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
       Ubytovanie
    </NavLink>
    <NavLink to="/surveys" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
      Ankety
    </NavLink>
    <NavLink to="/people" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
      Ľudia
    </NavLink>
      <NavLink to="/grades" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Moje predmety
      </NavLink>
      <NavLink to="/my-exams" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Záverečné práce
      </NavLink>
      <NavLink to="/prints" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Tlačové zostavy
      </NavLink>
    </>
  );

  const teacherNav = (
    <>
      <NavLink to="/t/subjects" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Úvod
      </NavLink>
      <NavLink to="/t/offerings" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Ponuky v semestri
      </NavLink>
      <NavLink to="/t/timetable" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Môj plán
      </NavLink>
      <NavLink to="/t/exams" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Skúškové termíny
      </NavLink>
      <NavLink to="/t/grades" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Hodnotenie
      </NavLink>
      <NavLink to="/t/export" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Export študentov
      </NavLink>
    </>
  );

  return (
    <div className="shell">
      <Topbar />
      <div className="container">
        <aside className="sidebar">
          <nav>{isAdmin ? adminNav : (isTeacher ? teacherNav : studentNav)}</nav>

          <div className="hint" style={{ marginTop: 12 }}>
            <div className="pill">{u?.role ?? 'ANON'}</div>
            {u ? (
              // zobrazíme meno, ak je; inak aspoň id
              <code className="code">
                {([u.firstName, u.lastName].filter(Boolean).join(' ') || u.id)}
              </code>
            ) : null}
          </div>

          <div className="muted small">{loc.pathname}</div>
        </aside>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
