import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import MarksEntry from './pages/MarksEntry';
import AttendanceEntry from './pages/AttendanceEntry';
import StudentReport from './pages/StudentReport';
import type { Page } from './types/database';

function AppContent() {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [reportStudentId, setReportStudentId] = useState<string | undefined>(undefined);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 text-sm">Loading EduAssess AI...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Login />;

  function handleNavigate(page: Page) {
    setCurrentPage(page);
  }

  function handleViewReport(studentId: string) {
    setReportStudentId(studentId);
    setCurrentPage('report');
  }

  return (
    <Layout currentPage={currentPage} onNavigate={handleNavigate}>
      {currentPage === 'dashboard' && <Dashboard onViewReport={handleViewReport} />}
      {currentPage === 'students' && <Students />}
      {currentPage === 'marks' && <MarksEntry />}
      {currentPage === 'attendance' && <AttendanceEntry />}
      {currentPage === 'report' && <StudentReport initialStudentId={reportStudentId} />}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
