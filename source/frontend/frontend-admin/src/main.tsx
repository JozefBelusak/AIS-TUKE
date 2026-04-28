// src/main.tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import RequireAuth from './components/RequireAuth';
import RequireRole from './components/RequireRole';
import App from './App';

import OfferingsPage from './pages/Offerings';
import LoginPage from './pages/Login';
import MyEnrollmentsPage from './pages/MyEnrollments';
import ExamsPage from './pages/Exams';
import MyExamsPage from './pages/Thesis';
import GradesPage from './pages/Grades';
import MyTimetablePage from './pages/MyTimetable';
import PrintsPage from './pages/Prints';
import HousingPage from './pages/Housing';
import SurveysPage from './pages/Surveys';
import PeoplePage from './pages/People';
import StudentHomePage from './pages/Home';



import './styles.css';
import { initTheme } from './lib/theme';
import { getUser } from './lib/session';
initTheme();

// Teacher pages
import TeacherHome from './teacher/Home';
import TeacherOfferings from './teacher/OfferingsManage';
import TeacherTimetable from './teacher/TimetableManage';
import TeacherExams from './teacher/ExamsManage';
import TeacherGrades from './teacher/GradesManage';
import TeacherExport from './teacher/ExportStudents';
import AdminHome from './admin/Home';
import AdminOfferings from './admin/Offerings';
import AdminTeachers from './admin/Teachers';

const qc = new QueryClient();

// Smart index redirect podľa roly
function HomeRedirect() {
  const u = getUser();
  if (!u) return <Navigate to="/login" replace />;
  return u.role === 'TEACHER'
    ? <Navigate to="/t" replace />
    : <Navigate to="/offerings" replace />;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />

          {/* Private shell (layout sa mení podľa roly vnútri App) */}
          <Route
            path="/"
            element={
              <RequireAuth>
                <App />
              </RequireAuth>
            }
          >
            {/* Index rozhodne podľa roly */}
            <Route index element={<HomeRedirect />} />

            {/* Študent sekcia */}
            <Route
              element={
                <RequireRole role="STUDENT">
                  <Outlet />
                </RequireRole>
              }
            >
              <Route path="home" element={<StudentHomePage />} />
              <Route path="offerings" element={<OfferingsPage />} />
              <Route path="my" element={<MyEnrollmentsPage />} />
              <Route path="timetable" element={<MyTimetablePage />} />
              <Route path="exams" element={<ExamsPage />} />
              <Route path="my-exams" element={<MyExamsPage />} />
              <Route path="grades" element={<GradesPage />} />
              <Route path="prints" element={<PrintsPage />} />
              <Route path="housing" element={<HousingPage />} />
              <Route path="surveys" element={<SurveysPage />} />
              <Route path="people" element={<PeoplePage />} />
              <Route path="prints" element={<PrintsPage />} />
            </Route>

            {/* Učiteľ sekcia */}
            <Route
              path="t"
              element={
                <RequireRole role="TEACHER">
                  <Outlet />
                </RequireRole>
              }
            >
              {/* Landing: dashboard */}
              <Route index element={<TeacherHome />} />
              <Route path="home" element={<TeacherHome />} />
              <Route path="offerings" element={<TeacherOfferings />} />
              <Route path="timetable" element={<TeacherTimetable />} />
              <Route path="exams" element={<TeacherExams />} />
              <Route path="grades" element={<TeacherGrades />} />
              <Route path="export" element={<TeacherExport />} />
            </Route>
          </Route>

          {/* 404 */}
          <Route path="*" element={<Navigate to="/" replace />} />
        
  {/* Admin sekcia */}
  <Route
    path="a"
    element={
      <RequireRole role="ADMIN">
        <Outlet />
      </RequireRole>
    }
  >
    <Route index element={<AdminHome />} />
    <Route path="home" element={<AdminHome />} />
    <Route path="offerings" element={<AdminOfferings />} />
    <Route path="teachers" element={<AdminTeachers />} />
  </Route>
</Routes>

      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);
