import { NavLink, Outlet, useLocation } from 'react-router-dom';
import Topbar from './components/Topbar';
import Toaster from './components/Toaster';
import { getUser } from './lib/session';

export default function App() {
  const u = getUser();
  const loc = useLocation();

  const isTeacher = u?.role === 'TEACHER';
  const isAdmin = u?.role === 'ADMIN';
  const isHousingOffice = u?.role === 'HOUSINGOFFICE';
  const isStudyOffice = u?.role === 'STUDYOFFICE';
  const isDeptAdmin = u?.role === 'DEPT_ADMIN';

  const adminNav = (
    <>
      <NavLink to="/a/home" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Admin – Úvod
      </NavLink>
      <NavLink to="/a/offerings" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Tvorba rozvrhu
      </NavLink>
      <NavLink to="/a/users" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Používatelia
      </NavLink>
      <NavLink to="/a/audit" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Audit log
      </NavLink>
      <NavLink to="/a/teachers" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Učitelia
      </NavLink>
      <NavLink to="/a/students" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Študenti
      </NavLink>
      <NavLink to="/a/thesis" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Záverečné práce
      </NavLink>
    </>
  );

  const studentNav = (
    <>
      <NavLink to="/home" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Úvod
      </NavLink>
      <NavLink to="/subjects" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Zápis predmetov
      </NavLink>
      <NavLink to="/offerings" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Zápis do rozvrhu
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
      <NavLink to="/thesis" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Záverečné práce
      </NavLink>
      <NavLink to="/prints" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Tlačové zostavy
      </NavLink>
      <NavLink to="/study-enroll" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Zápis na štúdium
      </NavLink>
    </>
  );

  const studyOfficeNav = (
    <>
      <NavLink to="/ho/home" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Uvod
      </NavLink>
      <NavLink to="/ho/housing" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Ubytovanie – žiadosti
      </NavLink>
    </>
  );

  const soNav = (
    <>
      <NavLink to="/so/home" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Úvod
      </NavLink>
      <NavLink to="/so/windows" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Registračné okná
      </NavLink>
      <NavLink to="/so/announcements" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Oznamy
      </NavLink>
    </>
  );

  const teacherNav = (
    <>
      <NavLink to="/t/home" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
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
      <NavLink to="/t/attendance" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Dochádzka
      </NavLink>
      <NavLink to="/t/thesis" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Záverečné práce
      </NavLink>
      <NavLink to="/t/export" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Export študentov
      </NavLink>
    </>
  );

  const deptAdminNav = (
    <>
      <NavLink to="/da/home" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Katedra – Úvod
      </NavLink>
      <NavLink to="/da/teachers" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Učitelia
      </NavLink>
      <NavLink to="/da/students" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Študenti
      </NavLink>
      <NavLink to="/da/surveys" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
        Ankety
      </NavLink>
    </>
  );

  return (
    <div className="shell">
      <Topbar />
      <div className="container">
        <aside className="sidebar">
          <nav>{isAdmin ? adminNav : isDeptAdmin ? deptAdminNav : isHousingOffice ? studyOfficeNav : isStudyOffice ? soNav : isTeacher ? teacherNav : studentNav}</nav>

          <div className="hint" style={{ marginTop: 12 }}>
            <div className="pill">{u?.role ?? 'ANON'}</div>
            {u ? (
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
        <Toaster />
      </div>
    </div>
  );
}
