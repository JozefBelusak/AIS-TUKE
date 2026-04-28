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
import SubjectSelectionPage from './pages/SubjectSelection';
import ExamsPage from './pages/Exams';
import ThesisPage from './pages/Thesis';
import ProfilePage from './pages/Profile';
import BankAccountsPage from './pages/BankAccounts';
import GradesPage from './pages/Grades';
import MyTimetablePage from './pages/MyTimetable';
import PrintsPage from './pages/Prints';
import HousingPage from './pages/Housing';
import OnlineEnrollmentPage from './pages/OnlineEnrollment';
import ChangePasswordPage from './pages/ChangePassword';
import SurveysPage from './pages/Surveys';
import PeoplePage from './pages/People';
import StudentHomePage from './pages/Home';

import './styles.css';
import { initTheme, initZoom } from './lib/theme';
import { getUser } from './lib/session';
initTheme();
initZoom(1.25);

// Teacher pages
import TeacherHome from './teacher/Home';
import TeacherOfferings from './teacher/OfferingsManage';
import TeacherTimetable from './teacher/TimetableManage';
import TeacherExams from './teacher/ExamsManage';
import TeacherGrades from './teacher/GradesManage';
import TeacherExport from './teacher/ExportStudents';
import TeacherThesis from './teacher/ThesisManage';
import TeacherAttendance from './teacher/Attendance';

// Admin pages
import AdminHome from './admin/Home';
import AdminOfferings from './admin/Offerings';
import AdminTeachers from './admin/Teachers';
import AdminUsers from './admin/Users';
import AdminAudit from './admin/AuditLog';
import AdminStudents from './admin/Students';
import AdminThesis from './admin/Thesis';

// Housing Office pages
import HousingOfficeHome from './housingoffice/Home';
import HousingOfficeHousing from './housingoffice/HousingReview';
import StudyOfficeAnnouncements from './studyoffice/Announcements';

// Department Admin pages
import DepAdminHome from './depadmin/Home';
import DepAdminTeachers from './depadmin/Teachers';
import DepAdminStudents from './depadmin/Students';
import DepAdminSurveys from './depadmin/Surveys';

const qc = new QueryClient();

// Smart index redirect podľa roly (už aj s ADMIN)
function HomeRedirect() {
  const u = getUser();
  if (!u) return <Navigate to="/login" replace />;
  if (u.role === 'ADMIN') return <Navigate to="/a/home" replace />;
  if (u.role === 'HOUSINGOFFICE') return <Navigate to="/ho" replace />;
  if (u.role === 'STUDYOFFICE') return <Navigate to="/so" replace />;
  if (u.role === 'DEPT_ADMIN') return <Navigate to="/da" replace />;
  if (u.role === 'TEACHER') return <Navigate to="/t" replace />;
  return <Navigate to="/home" replace />;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/change-password"
            element={
              <RequireAuth>
                <ChangePasswordPage />
              </RequireAuth>
            }
          />

          {/* Private shell (layout v App podľa roly) */}
          <Route
            path="/"
            element={
              <RequireAuth>
                <App />
              </RequireAuth>
            }
          >
            {/* Index */}
            <Route index element={<HomeRedirect />} />

            {/* Študent */}
            <Route
              element={
                <RequireRole role="STUDENT">
                  <Outlet />
                </RequireRole>
              }
            >
              <Route path="home" element={<StudentHomePage />} />
              <Route path="subjects" element={<SubjectSelectionPage />} />
              <Route path="offerings" element={<OfferingsPage />} />
              <Route path="my" element={<MyEnrollmentsPage />} />
              <Route path="timetable" element={<MyTimetablePage />} />
              <Route path="exams" element={<ExamsPage />} />
              <Route path="grades" element={<GradesPage />} />
              <Route path="housing" element={<HousingPage />} />
              <Route path="surveys" element={<SurveysPage />} />
              <Route path="people" element={<PeoplePage />} />
              <Route path="prints" element={<PrintsPage />} />
              <Route path="study-enroll" element={<OnlineEnrollmentPage />} />
              <Route path="thesis" element={<ThesisPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="bank-accounts" element={<BankAccountsPage />} />
            </Route>

            {/* Učiteľ */}
            <Route
              path="t"
              element={
                <RequireRole role="TEACHER">
                  <Outlet />
                </RequireRole>
              }
            >
              <Route index element={<TeacherHome />} />
              <Route path="home" element={<TeacherHome />} />
              <Route path="offerings" element={<TeacherOfferings />} />
              <Route path="timetable" element={<TeacherTimetable />} />
              <Route path="exams" element={<TeacherExams />} />
              <Route path="grades" element={<TeacherGrades />} />
              <Route path="attendance" element={<TeacherAttendance />} />
              <Route path="thesis" element={<TeacherThesis />} />
              <Route path="export" element={<TeacherExport />} />
            </Route>

            {/* Admin — ⬅️ teraz je to pod App shellom */}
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
              <Route path="users" element={<AdminUsers />} />
              <Route path="audit" element={<AdminAudit />} />
              <Route path="teachers" element={<AdminTeachers />} />
              <Route path="students" element={<AdminStudents />} />
              <Route path="thesis" element={<AdminThesis />} />
            </Route>

            {/* Department Admin */}
            <Route
              path="da"
              element={
                <RequireRole role="DEPT_ADMIN">
                  <Outlet />
                </RequireRole>
              }
            >
            <Route index element={<DepAdminHome />} />
            <Route path="home" element={<DepAdminHome />} />
            <Route path="teachers" element={<DepAdminTeachers />} />
            <Route path="students" element={<DepAdminStudents />} />
            <Route path="surveys" element={<DepAdminSurveys />} />
          </Route>

            {/* Housing Office */}
            <Route
              path="ho"
              element={
                <RequireRole role="HOUSINGOFFICE">
                  <Outlet />
                </RequireRole>
              }
            >
              <Route index element={<HousingOfficeHome />} />
              <Route path="home" element={<HousingOfficeHome />} />
              <Route path="housing" element={<HousingOfficeHousing />} />
            </Route>

            {/* Study Office */}
            <Route
              path="so"
              element={
                <RequireRole role="STUDYOFFICE">
                  <Outlet />
                </RequireRole>
              }
            >
              <Route index element={<StudyOfficeHome />} />
              <Route path="home" element={<StudyOfficeHome />} />
              <Route path="windows" element={<StudyOfficeWindows />} />
              <Route path="announcements" element={<StudyOfficeAnnouncements />} />
            </Route>
          </Route>

          {/* 404 */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);
// Study Office pages
import StudyOfficeHome from './studyoffice/Home';
import StudyOfficeWindows from './studyoffice/Windows';
