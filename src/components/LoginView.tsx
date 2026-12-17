import { useState } from 'react';
import { BookOpen, GraduationCap, MonitorCheck, ShieldCheck, Video } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function LoginView() {
  const { signInWithGoogle, isSigningIn, authError } = useAuth();
  const [heroImgError, setHeroImgError] = useState(false);
  const [crestImgError, setCrestImgError] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Left Editorial Image & Identity Panel */}
      <div className="relative lg:w-1/2 min-h-[320px] lg:min-h-screen bg-[#0A1D37] overflow-hidden flex flex-col justify-between p-8 lg:p-14 text-white">
        {!heroImgError ? (
          <img
            src="/src/assets/images/login_academy_studio_1797514815910.jpg"
            alt="Sala de estudos moderna do Instituto Lumen com alunos utilizando notebooks"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgError(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
        ) : null}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0A1D37] via-[#0A1D37]/75 to-[#0A1D37]/50"
        />

        <div className="relative z-10 flex items-center gap-3">
          {!crestImgError ? (
            <img
              src="/src/assets/images/academy_emblem_mark_1797514815289.jpg"
              alt="Brasão Instituto Lumen"
              referrerPolicy="no-referrer"
              onError={() => setCrestImgError(true)}
              className="w-10 h-10 rounded-lg object-cover bg-white p-0.5 border border-white/20"
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-white text-[#0A1D37] flex items-center justify-center font-serif font-bold text-lg">
              L
            </div>
          )}
          <span className="font-serif text-xl font-semibold tracking-tight text-white">
            Instituto Lumen
          </span>
        </div>

        <div className="relative z-10 max-w-xl my-12 lg:my-0">
          <p className="text-xs font-medium tracking-wider uppercase text-[#E6ECF5] mb-4">
            Escola de Informática · Gestão Acadêmica &amp; LMS
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold leading-tight text-white mb-6">
            Ensino técnico de excelência com gestão clara e acolhedora.
          </h1>
          <p className="text-sm sm:text-base text-[#E6ECF5]/90 leading-relaxed max-w-md">
            Ambiente integrado para professores acompanharem turmas, frequência e
            mensalidades, e para alunos acessarem aulas ao vivo no Google Meet,
            apostilas no Drive e monitoria inteligente.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-white/15 text-xs text-[#E6ECF5]">
          <div className="flex items-center gap-2">
            <Video className="w-4 h-4 text-[#9B7E32] shrink-0" />
            <span>Aulas Google Meet</span>
          </div>
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#9B7E32] shrink-0" />
            <span>Biblioteca Drive</span>
          </div>
          <div className="flex items-center gap-2">
            <MonitorCheck className="w-4 h-4 text-[#9B7E32] shrink-0" />
            <span>Monitoria 24h</span>
          </div>
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-[#9B7E32] shrink-0" />
            <span>Portal do Aluno</span>
          </div>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 lg:p-16">
        <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-xl p-8 sm:p-10">
          <div className="mb-8">
            <p className="text-xs font-semibold text-[#9B7E32] mb-2">
              Acesso Unificado
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#0A1D37] mb-3">
              Bem-vindo ao Portal
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              Entre com sua conta Google institucional ou pessoal. O sistema
              identifica automaticamente o perfil de{' '}
              <span className="font-medium text-[#0A1D37]">Diretor / Professor</span>{' '}
              ou <span className="font-medium text-[#0A1D37]">Aluno</span>.
            </p>
          </div>

          {authError ? (
            <div
              role="alert"
              className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed"
            >
              {authError}
            </div>
          ) : null}

          <button
            type="button"
            onClick={signInWithGoogle}
            disabled={isSigningIn}
            className="w-full flex items-center justify-center gap-3 px-6 py-3.5 bg-[#0A1D37] text-white text-sm font-semibold rounded-lg hover:bg-[#132C4E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A1D37] transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#FFFFFF"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            <span>{isSigningIn ? 'Conectando ao Google...' : 'Entrar com Google'}</span>
          </button>

          <div className="mt-8 pt-6 border-t border-[#E2E8F0] space-y-3 text-xs text-[#475569]">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#9B7E32] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Autenticação segura via Firebase Auth. Alunos visualizam apenas
                suas matrículas, mensalidades e materiais autorizados.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
