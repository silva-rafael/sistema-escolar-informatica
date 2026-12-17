import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Database,
  ExternalLink,
  MessageCircle,
  Users,
  Video,
} from 'lucide-react';
import { SchoolDataState } from '../../hooks/useSchoolData';
import { seedInitialSchoolData } from '../../services/seedService';
import { AdminTab, UserProfile } from '../../types/school';
import {
  buildWhatsAppUrl,
  formatBRL,
  formatMeetCountdown,
  interpolateTemplate,
  sanitizeExternalUrl,
} from '../../utils/integrations';

interface AdminDashboardProps {
  userProfile: UserProfile;
  schoolData: SchoolDataState;
  onNavigateTab: (tab: AdminTab) => void;
}

export function AdminDashboard({
  userProfile,
  schoolData,
  onNavigateTab,
}: AdminDashboardProps) {
  const [seeding, setSeeding] = useState(false);
  const [seedFeedback, setSeedFeedback] = useState<string | null>(null);
  const [seedError, setSeedError] = useState<string | null>(null);

  const activeStudents = schoolData.students.filter((s) => s.status === 'ativo').length;
  const activeClasses = schoolData.classes.filter((c) => c.status === 'em_andamento');
  const paidPayments = schoolData.payments.filter((p) => p.status === 'pago');
  const pendingPayments = schoolData.payments.filter((p) => p.status !== 'pago');

  const paidTotal = paidPayments.reduce((acc, p) => acc + p.valor, 0);
  const pendingTotal = pendingPayments.reduce((acc, p) => acc + p.valor, 0);

  const isEmptySchool =
    schoolData.courses.length === 0 &&
    schoolData.students.length === 0 &&
    schoolData.classes.length === 0;

  const handleSeed = async () => {
    setSeeding(true);
    setSeedFeedback(null);
    setSeedError(null);
    try {
      await seedInitialSchoolData();
      setSeedFeedback('Dados iniciais carregados com sucesso.');
    } catch (error: unknown) {
      setSeedError(
        error instanceof Error ? error.message : 'Não foi possível popular os dados.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const todayFormatted = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  const paymentTemplate =
    schoolData.whatsappTemplates.find((t) => t.categoria === 'mensalidade')?.mensagem ??
    'Olá, {nome}! Lembrete cordial sobre a mensalidade ({valor}) com vencimento em {vencimento}.';

  return (
    <div className="space-y-8">
      {/* Editorial Greeting Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <p className="text-xs font-medium text-[#9B7E32] capitalize mb-1.5">
            {todayFormatted}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A1D37]">
            Painel da Diretoria
          </h1>
          <p className="text-sm text-[#475569] mt-2">
            Visão geral de matrículas, turmas em andamento, cobranças e aulas ao vivo
            de {userProfile.nome}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {isEmptySchool ? (
            <button
              type="button"
              onClick={handleSeed}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#9B7E32] text-white text-xs font-semibold rounded-lg hover:opacity-90 transition-opacity disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              <Database className="w-4 h-4" />
              <span>
                {seeding ? 'Carregando escola...' : 'Popular Dados de Demonstração'}
              </span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onNavigateTab('students')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Users className="w-4 h-4" />
            <span>Nova Matrícula</span>
          </button>
        </div>
      </section>

      {seedFeedback ? (
        <div className="p-4 bg-[#E6ECF5] border border-[#CBD5E1] rounded-lg text-xs text-[#0A1D37] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#9B7E32] shrink-0" />
          <span>{seedFeedback}</span>
        </div>
      ) : null}

      {seedError ? (
        <div
          role="alert"
          className="p-4 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-start gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
          <span className="break-all">{seedError}</span>
        </div>
      ) : null}

      {/* 4 KPI Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#475569] mb-4">
            <span className="text-xs font-medium">Alunos Ativos</span>
            <Users className="w-4 h-4 text-[#9B7E32]" />
          </div>
          <div>
            <p className="text-3xl font-semibold text-[#0A1D37] tabular-nums">
              {activeStudents}
            </p>
            <p className="text-xs text-[#475569] mt-1 tabular-nums">
              {schoolData.students.length} cadastrados no total
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#475569] mb-4">
            <span className="text-xs font-medium">Turmas em Andamento</span>
            <BookOpen className="w-4 h-4 text-[#9B7E32]" />
          </div>
          <div>
            <p className="text-3xl font-semibold text-[#0A1D37] tabular-nums">
              {activeClasses.length}
            </p>
            <p className="text-xs text-[#475569] mt-1 tabular-nums">
              {schoolData.courses.length} cursos disponíveis
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#475569] mb-4">
            <span className="text-xs font-medium">Recebido no Mês</span>
            <CreditCard className="w-4 h-4 text-[#9B7E32]" />
          </div>
          <div>
            <p className="text-3xl font-semibold text-[#0A1D37] font-mono tabular-nums">
              {formatBRL(paidTotal)}
            </p>
            <p className="text-xs text-[#475569] mt-1 tabular-nums">
              {paidPayments.length} mensalidades quitadas
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#475569] mb-4">
            <span className="text-xs font-medium">A Receber / Pendentes</span>
            <CalendarClock className="w-4 h-4 text-[#9B7E32]" />
          </div>
          <div>
            <p className="text-3xl font-semibold text-[#0A1D37] font-mono tabular-nums">
              {formatBRL(pendingTotal)}
            </p>
            <p className="text-xs text-[#475569] mt-1 tabular-nums">
              {pendingPayments.length} faturas em aberto
            </p>
          </div>
        </div>
      </section>

      {/* Main Split: Live Meet Sessions + Pending Collections */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upcoming Live Classes */}
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#0A1D37]">
                Próximas Aulas Ao Vivo
              </h2>
              <p className="text-xs text-[#475569] mt-0.5">
                Salas fixas do Google Meet organizadas por turma
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('live')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1D37] hover:text-[#9B7E32] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Gerenciar</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {schoolData.loading ? (
            <div className="space-y-3">
              <div className="h-16 bg-[#F8FAFC] rounded-lg animate-pulse" />
              <div className="h-16 bg-[#F8FAFC] rounded-lg animate-pulse" />
            </div>
          ) : activeClasses.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#475569]">
              Nenhuma turma ativa no momento. Cadastre um curso e turma para iniciar.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {activeClasses.map((cls) => {
                const course = schoolData.courses.find((c) => c.id === cls.courseId);
                const countdown = formatMeetCountdown(cls.proximaAulaInicio);
                const meetHref = sanitizeExternalUrl(cls.meetUrl);

                return (
                  <div
                    key={cls.id}
                    className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-[#475569] mb-1">
                        <span className="font-medium text-[#9B7E32]">
                          {countdown.label}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {cls.diasSemana} ({cls.horario})
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#0A1D37] truncate">
                        {course?.titulo || 'Curso'} — {cls.nomeTurma}
                      </p>
                      {cls.proximaAulaTitulo ? (
                        <p className="text-xs text-[#475569] mt-0.5 truncate">
                          Tema: {cls.proximaAulaTitulo}
                        </p>
                      ) : null}
                    </div>

                    <a
                      href={meetHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                        countdown.isImminent
                          ? 'bg-[#9B7E32] text-white hover:opacity-90'
                          : 'bg-[#0A1D37] text-white hover:bg-[#132C4E]'
                      }`}
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Entrar na Aula Agora</span>
                      <ExternalLink className="w-3 h-3 opacity-80" />
                    </a>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pending Tuition & WhatsApp Quick Follow-up */}
        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#0A1D37]">
                Cobranças em Aberto
              </h2>
              <p className="text-xs text-[#475569] mt-0.5">
                Envio direto via WhatsApp Web sem custo de API
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('financial')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1D37] hover:text-[#9B7E32] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Ver todas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {pendingPayments.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#475569]">
              Todas as mensalidades lançadas estão em dia.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {pendingPayments.slice(0, 5).map((pay) => {
                const student = schoolData.students.find((s) => s.id === pay.studentId);
                const enrollment = schoolData.enrollments.find(
                  (e) => e.id === pay.enrollmentId
                );
                const course = schoolData.courses.find(
                  (c) => c.id === enrollment?.courseId
                );
                const msg = interpolateTemplate(paymentTemplate, {
                  nome: pay.studentName,
                  curso: course?.titulo || 'Informática',
                  valor: formatBRL(pay.valor),
                  vencimento: pay.vencimentoData,
                });
                const waUrl = buildWhatsAppUrl(student?.whatsapp || '', msg);

                return (
                  <div
                    key={pay.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0A1D37] truncate">
                        {pay.studentName}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-[#475569] mt-0.5 tabular-nums">
                        <span
                          className={
                            pay.status === 'atrasado'
                              ? 'text-red-700 font-semibold'
                              : 'text-[#9B7E32] font-medium'
                          }
                        >
                          {pay.status === 'atrasado' ? 'Atrasado' : 'Pendente'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Venc. {pay.vencimentoData}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[#0A1D37]">
                          {formatBRL(pay.valor)}
                        </span>
                      </div>
                    </div>

                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Cobrar amigavelmente no WhatsApp Web"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#E6ECF5] text-[#0A1D37] text-xs font-semibold rounded-lg hover:bg-[#0A1D37] hover:text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
