// src/teacher/TeacherShell.tsx
import { NavLink, Outlet } from 'react-router-dom';

export default function TeacherShell() {
  return (
    <div className="container" style={{ minHeight: 0 }}>
      <aside className="sidebar">
        <nav>
          <NavLink to="/teacher/subjects"  className={({isActive})=>isActive?'nav active':'nav'}>Moje predmety</NavLink>
          <NavLink to="/teacher/offerings" className={({isActive})=>isActive?'nav active':'nav'}>Ponuky</NavLink>
          <NavLink to="/teacher/timetable" className={({isActive})=>isActive?'nav active':'nav'}>Rozvrh</NavLink>
          <NavLink to="/teacher/exams"     className={({isActive})=>isActive?'nav active':'nav'}>Skúšky</NavLink>
          <NavLink to="/teacher/grades"    className={({isActive})=>isActive?'nav active':'nav'}>Hodnotenie</NavLink>
          <NavLink to="/teacher/export"    className={({isActive})=>isActive?'nav active':'nav'}>Export</NavLink>
        </nav>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
