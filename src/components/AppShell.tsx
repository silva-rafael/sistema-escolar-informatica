import React, { useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  CreditCard,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Settings,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  AdminTab,
  DEFAULT_LOGO_URL,
  SchoolSettings,
  StudentTab,
  UserProfile,
} from '../types/school';

interface NavItem<T extends string> {
  id: T;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ADMIN_NAV: NavItem<AdminTab>[] = [
  { id: 'dashboard', label: 'Início', icon: LayoutDashboard },
  { id: 'students', label: 'Alunos & Matrículas', icon: Users },
  { id: 'courses', label: 'Cursos & Turmas', icon: BookOpen },
  { id: 'financial', label: 'Financeiro', icon: CreditCard },
  { id: 'attendance', label: 'Chamada & Progresso', icon: CalendarCheck },
  { id: 'materials', label: 'Materiais (Drive)', icon: FolderOpen },
  { id: 'live', label: 'Aulas Ao Vivo (Meet)', icon: Video },
  { id: 'whatsapp', label: 'WhatsApp Web', icon: MessageCircle },
  { id: 'settings', label: 'Dados da Escola', icon: Settings },
];

const STUDENT_NAV: NavItem<StudentTab>[] = [
  { id: 'home', label: 'Início', icon: LayoutDashboard },
  { id: 'courses', label: 'Meus Cursos', icon: BookOpen },
  { id: 'materials', label: 'Biblioteca Drive', icon: FolderOpen },
  { id: 'live', label: 'Aulas Ao Vivo', icon: Video },
  { id: 'financial', label: 'Mensalidades', icon: CreditCard },
];

interface AppShellProps {
  userProfile: UserProfile;
  schoolSettings: SchoolSettings;
  effectiveMode: 'admin' | 'student';
  onTogglePreviewMode?: (mode: 'admin' | 'student') => void;
  activeAdminTab: AdminTab;
  onSelectAdminTab: (tab: AdminTab) => void;
  activeStudentTab: StudentTab;
  onSelectStudentTab: (tab: StudentTab) => void;
  onOpenAi: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export function AppShell({
  userProfile,
  schoolSettings,
  effectiveMode,
  onTogglePreviewMode,
  activeAdminTab,
  onSelectAdminTab,
  activeStudentTab,
  onSelectStudentTab,
  onOpenAi,
  onLogout,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [crestError, setCrestError] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const brandName = schoolSettings.nomeEscola || 'Asher Teck';
  const brandLogo = schoolSettings.logoUrl || DEFAULT_LOGO_URL;

  const isAdminAccount = userProfile.role === 'admin';
  const currentTabTitle =
    effectiveMode === 'admin'
      ? ADMIN_NAV.find((i) => i.id === activeAdminTab)?.label ?? 'Início'
      : STUDENT_NAV.find((i) => i.id === activeStudentTab)?.label ?? 'Início';

  const renderSidebarNav = () => (
    <nav aria-label="Navegação principal" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {effectiveMode === 'admin'
        ? ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = activeAdminTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectAdminTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#E6ECF5] text-[#0A1D37]'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0A1D37]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#0A1D37]' : 'text-[#9B7E32]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })
        : STUDENT_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = activeStudentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectStudentTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#E6ECF5] text-[#0A1D37]'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0A1D37]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#0A1D37]' : 'text-[#9B7E32]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-[#E2E8F0] sticky top-0 h-screen">
        {/* Brand Block */}
        <div className="h-16 px-5 flex items-center gap-3 border-b border-[#E2E8F0] shrink-0">
          {!crestError ? (
            <img
              src={brandLogo}
              alt={brandName}
              referrerPolicy="no-referrer"
              onError={() => setCrestError(true)}
              className="w-8 h-8 rounded-md object-cover border border-[#E2E8F0] shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-md bg-[#0A1D37] text-[#9B7E32] flex items-center justify-center font-serif font-semibold shrink-0">
              {brandName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <span className="font-serif text-lg font-semibold text-[#0A1D37] truncate">
            {brandName}
          </span>
        </div>

        {renderSidebarNav()}

        {/* Admin Mode Switcher + User Footer */}
        <div className="p-4 border-t border-[#E2E8F0] space-y-3 shrink-0">
          {isAdminAccount && onTogglePreviewMode ? (
            <div className="p-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => onTogglePreviewMode('admin')}
                className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  effectiveMode === 'admin'
                    ? 'bg-[#0A1D37] text-white'
                    : 'text-[#475569] hover:text-[#0A1D37]'
                }`}
              >
                Gestão
              </button>
              <button
                type="button"
                onClick={() => onTogglePreviewMode('student')}
                className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  effectiveMode === 'student'
                    ? 'bg-[#0A1D37] text-white'
                    : 'text-[#475569] hover:text-[#0A1D37]'
                }`}
              >
                Portal Aluno
              </button>
            </div>
          ) : null}

          <div className="flex items-center gap-3">
            {userProfile.avatarUrl && !avatarError ? (
              <img
                src={userProfile.avatarUrl}
                alt={userProfile.nome}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-9 h-9 rounded-full object-cover border border-[#E2E8F0] shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-[#E6ECF5] text-[#0A1D37] flex items-center justify-center text-xs font-semibold shrink-0">
                {userProfile.nome.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#0A1D37] truncate">
                {userProfile.nome}
              </p>
              <p className="text-[11px] text-[#475569] truncate">
                {userProfile.role === 'admin' ? 'Diretor / Professor' : 'Aluno'}
              </p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sair da conta"
              aria-label="Sair da conta"
              className="p-2 text-[#475569] hover:text-[#0A1D37] hover:bg-[#E6ECF5] rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0A1D37]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-white h-full flex flex-col border-r border-[#E2E8F0] z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#E2E8F0]">
              <span className="font-serif text-lg font-semibold text-[#0A1D37] truncate">
                {brandName}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
                className="p-2 text-[#475569] hover:text-[#0A1D37] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarNav()}
            <div className="p-4 border-t border-[#E2E8F0] space-y-3">
              {isAdminAccount && onTogglePreviewMode ? (
                <div className="p-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onTogglePreviewMode('admin');
                      setMobileMenuOpen(false);
                    }}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md cursor-pointer ${
                      effectiveMode === 'admin'
                        ? 'bg-[#0A1D37] text-white'
                        : 'text-[#475569]'
                    }`}
                  >
                    Gestão
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onTogglePreviewMode('student');
                      setMobileMenuOpen(false);
                    }}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md cursor-pointer ${
                      effectiveMode === 'student'
                        ? 'bg-[#0A1D37] text-white'
                        : 'text-[#475569]'
                    }`}
                  >
                    Portal Aluno
                  </button>
                </div>
              ) : null}
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 border border-[#E2E8F0] rounded-lg text-xs font-medium text-[#0A1D37] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sair da conta
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Top Header Bar (3-zone contract: Breadcrumb/Title — Spacer — Primary AI Action) */}
        <header className="h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir navegação"
              className="lg:hidden p-2 -ml-2 text-[#0A1D37] hover:bg-[#E6ECF5] rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#475569] whitespace-nowrap">
                {effectiveMode === 'admin' ? 'Administração' : 'Portal do Aluno'}
              </span>
              <span className="hidden sm:inline text-[#CBD5E1]" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#0A1D37] truncate">
                {currentTabTitle}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAi}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#9B7E32]" />
            <span>{effectiveMode === 'admin' ? 'Assistente IA' : 'Monitoria IA 24h'}</span>
          </button>
        </header>

        {/* Viewport */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
