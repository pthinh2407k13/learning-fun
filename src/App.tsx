import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ToastProvider } from './hooks/useToast';
import { RoleProtectedRoute } from './routes/RoleProtectedRoute';
import { MainLayout } from './layouts/MainLayout';
import { LoginPage } from './pages/LoginPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { StudentAssignmentsPage } from './pages/StudentAssignmentsPage';
import { GamesHubPage } from './pages/GamesHubPage';
import { GamePlayPage } from './pages/GamePlayPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { TeacherDashboardPage } from './pages/TeacherDashboardPage';
import { QuestionBankPage } from './pages/QuestionBankPage';
import { AiQuizGeneratorPage } from './pages/AiQuizGeneratorPage';
import { TeacherAssignmentsPage } from './pages/TeacherAssignmentsPage';
import { ParentDashboardPage } from './pages/ParentDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

const HomeRedirect: React.FC = () => {
  const { userProfile, getDefaultHomePath } = useAuth();
  if (!userProfile) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getDefaultHomePath(userProfile.role)} replace />;
};

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            {/* Student Routes */}
            <Route element={<RoleProtectedRoute allowedRoles={['STUDENT', 'ADMIN']} />}>
              <Route element={<MainLayout />}>
                <Route path="/student" element={<StudentDashboardPage />} />
                <Route path="/student/assignments" element={<StudentAssignmentsPage />} />
              </Route>
            </Route>

            {/* Games & Play Room (Student, Teacher preview, Admin) */}
            <Route element={<RoleProtectedRoute allowedRoles={['STUDENT', 'TEACHER', 'ADMIN']} />}>
              <Route element={<MainLayout />}>
                <Route path="/games" element={<GamesHubPage />} />
                <Route path="/play/:gameType" element={<GamePlayPage />} />
              </Route>
            </Route>

            {/* Teacher Routes */}
            <Route element={<RoleProtectedRoute allowedRoles={['TEACHER', 'ADMIN']} />}>
              <Route element={<MainLayout />}>
                <Route path="/teacher" element={<TeacherDashboardPage />} />
                <Route path="/teacher/questions" element={<QuestionBankPage />} />
                <Route path="/teacher/ai-generator" element={<AiQuizGeneratorPage />} />
                <Route path="/teacher/assignments" element={<TeacherAssignmentsPage />} />
              </Route>
            </Route>

            {/* Parent Routes */}
            <Route element={<RoleProtectedRoute allowedRoles={['PARENT', 'ADMIN']} />}>
              <Route element={<MainLayout />}>
                <Route path="/parent" element={<ParentDashboardPage />} />
              </Route>
            </Route>

            {/* Admin Routes */}
            <Route element={<RoleProtectedRoute allowedRoles={['ADMIN']} />}>
              <Route element={<MainLayout />}>
                <Route path="/admin" element={<AdminDashboardPage />} />
              </Route>
            </Route>

            {/* Shared Authenticated Routes */}
            <Route
              element={<RoleProtectedRoute allowedRoles={['STUDENT', 'TEACHER', 'PARENT', 'ADMIN']} />}
            >
              <Route element={<MainLayout />}>
                <Route path="/leaderboard" element={<LeaderboardPage />} />
                <Route path="/profile" element={<ProfilePage />} />
              </Route>
            </Route>

            <Route path="*" element={<HomeRedirect />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
