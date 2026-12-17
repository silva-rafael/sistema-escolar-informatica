import { useState } from 'react';
import { AiAssistantWidget } from './components/AiAssistantWidget';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AttendanceManager } from './components/admin/AttendanceManager';
import { CoursesClassesManager } from './components/admin/CoursesClassesManager';
import { FinancialManager } from './components/admin/FinancialManager';
import { LiveClassesManager } from './components/admin/LiveClassesManager';
import { MaterialsManager } from './components/admin/MaterialsManager';
import { SchoolSettingsManager } from './components/admin/SchoolSettingsManager';
import { StudentsManager } from './components/admin/StudentsManager';
import { WhatsAppTemplatesManager } from './components/admin/WhatsAppTemplatesManager';
import { StudentPortal } from './components/student/StudentPortal';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { useSchoolData } from './hooks/useSchoolData';
import { AdminTab, StudentTab } from './types/school';

function SchoolWorkspace() {
  const { userProfile, authReady, logout } = useAuth();
  const schoolData = useSchoolData(authReady, userProfile);

  const [adminTab, setAdminTab] = useState<AdminTab>('dashboard');
  const [studentTab, setStudentTab] = useState<StudentTab>('home');
  const [previewMode, setPreviewMode] = useState<'admin' | 'student'>('admin');
  const [aiOpen, setAiOpen] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-lg bg-[#0A1D37] text-[#9B7E32] font-serif font-semibold text-xl flex items-center justify-center mx-auto">
            A
          </div>
          <p className="text-sm text-[#475569]">Carregando Asher Teck...</p>
        </div>
      </div>
    );
  }

  if (!userProfile) {
    return <LoginView />;
  }

  const effectiveMode: 'admin' | 'student' =
    userProfile.role === 'admin' ? previewMode : 'student';

  return (
    <>
      <AppShell
        userProfile={userProfile}
        schoolSettings={schoolData.schoolSettings}
        effectiveMode={effectiveMode}
        onTogglePreviewMode={
          userProfile.role === 'admin' ? setPreviewMode : undefined
        }
        activeAdminTab={adminTab}
        onSelectAdminTab={setAdminTab}
        activeStudentTab={studentTab}
        onSelectStudentTab={setStudentTab}
        onOpenAi={() => setAiOpen(true)}
        onLogout={() => void logout()}
      >
        {effectiveMode === 'admin' ? (
          <>
            {adminTab === 'dashboard' && (
              <AdminDashboard
                userProfile={userProfile}
                schoolData={schoolData}
                onNavigateTab={setAdminTab}
              />
            )}
            {adminTab === 'students' && <StudentsManager schoolData={schoolData} />}
            {adminTab === 'courses' && (
              <CoursesClassesManager schoolData={schoolData} />
            )}
            {adminTab === 'financial' && <FinancialManager schoolData={schoolData} />}
            {adminTab === 'attendance' && (
              <AttendanceManager schoolData={schoolData} />
            )}
            {adminTab === 'materials' && <MaterialsManager schoolData={schoolData} />}
            {adminTab === 'live' && <LiveClassesManager schoolData={schoolData} />}
            {adminTab === 'whatsapp' && (
              <WhatsAppTemplatesManager schoolData={schoolData} />
            )}
            {adminTab === 'settings' && (
              <SchoolSettingsManager schoolData={schoolData} />
            )}
          </>
        ) : (
          <StudentPortal
            userProfile={userProfile}
            schoolData={schoolData}
            activeTab={studentTab}
            onNavigateTab={setStudentTab}
            onOpenAi={() => setAiOpen(true)}
            isAdminPreview={userProfile.role === 'admin'}
          />
        )}
      </AppShell>

      <AiAssistantWidget
        isOpen={aiOpen}
        onClose={() => setAiOpen(false)}
        userProfile={userProfile}
        effectiveMode={effectiveMode}
        schoolData={schoolData}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SchoolWorkspace />
      </AuthProvider>
    </ErrorBoundary>
  );
}
