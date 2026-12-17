import { useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  CreditCard,
  ExternalLink,
  Eye,
  FolderOpen,
  GraduationCap,
  Sparkles,
  Video,
} from 'lucide-react';
import { SchoolDataState } from '../../hooks/useSchoolData';
import { Material, StudentTab, UserProfile } from '../../types/school';
import {
  formatBRL,
  formatMeetCountdown,
  sanitizeExternalUrl,
} from '../../utils/integrations';
import { DrivePreviewModal } from '../DrivePreviewModal';

interface StudentPortalProps {
  userProfile: UserProfile;
  schoolData: SchoolDataState;
  activeTab: StudentTab;
  onNavigateTab: (tab: StudentTab) => void;
  onOpenAi: () => void;
  isAdminPreview?: boolean;
}

export function StudentPortal({
  userProfile,
  schoolData,
  activeTab,
  onNavigateTab,
  onOpenAi,
  isAdminPreview = false,
}: StudentPortalProps) {
  const [previewMaterial, setPreviewMaterial] = useState<Material | null>(null);
  const [selectedCourseFilter, setSelectedCourseFilter] = useState<string>('all');

  // If admin is previewing Student Portal without student enrollments of their own,
  // display all active courses/classes so the admin can test the full portal experience.
  const myEnrollments = schoolData.enrollments;
  const enrolledCourseIds = new Set(myEnrollments.map((e) => e.courseId));
  const enrolledClassIds = new Set(myEnrollments.map((e) => e.classId));

  const visibleCourses =
    enrolledCourseIds.size > 0
      ? schoolData.courses.filter((c) => enrolledCourseIds.has(c.id))
      : isAdminPreview
        ? schoolData.courses
        : [];

  const visibleClasses =
    enrolledClassIds.size > 0
      ? schoolData.classes.filter((cls) => enrolledClassIds.has(cls.id))
      : isAdminPreview
        ? schoolData.classes
        : [];

  const visibleMaterials =
    enrolledCourseIds.size > 0
      ? schoolData.materials.filter((m) => enrolledCourseIds.has(m.courseId))
      : isAdminPreview
        ? schoolData.materials
        : [];

  const avgProgress =
    myEnrollments.length > 0
      ? Math.round(
          myEnrollments.reduce((acc, e) => acc + e.progressoPercentual, 0) /
            myEnrollments.length
        )
      : 0;

  const totalAttendance = schoolData.attendance.length;
  const presentAttendance = schoolData.attendance.filter((a) => a.presente).length;
  const attendanceRate =
    totalAttendance > 0 ? Math.round((presentAttendance / totalAttendance) * 100) : 100;

  const nextLiveClass = visibleClasses.find((c) => c.status === 'em_andamento');
  const nextLiveCourse = schoolData.courses.find(
    (c) => c.id === nextLiveClass?.courseId
  );

  const renderHome = () => (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <p className="text-xs font-semibold text-[#9B7E32] mb-1.5">
            Portal do Aluno · {schoolData.schoolSettings.nomeEscola}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A1D37]">
            Olá, {userProfile.nome.split(' ')[0]}
          </h1>
          <p className="text-sm text-[#475569] mt-2">
            Acompanhe seu progresso, acesse apostilas no Google Drive e entre nas aulas ao vivo.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAi}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#9B7E32]" />
          <span>Tirar Dúvida com Monitoria IA</span>
        </button>
      </section>

      {isAdminPreview && myEnrollments.length === 0 ? (
        <div className="p-4 bg-[#E6ECF5] border border-[#CBD5E1] rounded-lg text-xs text-[#0A1D37]">
          Modo pré-visualização: exibindo os cursos e materiais ativos da escola para
          inspeção da experiência do aluno.
        </div>
      ) : null}

      {/* Next Live Session Spotlight */}
      {nextLiveClass ? (
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#9B7E32]">
              <CalendarClock className="w-4 h-4" />
              <span>{formatMeetCountdown(nextLiveClass.proximaAulaInicio).label}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#475569] tabular-nums">
                {nextLiveClass.diasSemana} ({nextLiveClass.horario})
              </span>
            </div>
            <h2 className="font-serif text-2xl font-semibold text-[#0A1D37]">
              {nextLiveCourse?.titulo || 'Aula Ao Vivo'} — {nextLiveClass.nomeTurma}
            </h2>
            {nextLiveClass.proximaAulaTitulo ? (
              <p className="text-sm text-[#475569]">
                Tema previsto: {nextLiveClass.proximaAulaTitulo}
              </p>
            ) : null}
          </div>

          <a
            href={sanitizeExternalUrl(nextLiveClass.meetUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-[#0A1D37] text-white text-sm font-semibold rounded-lg hover:bg-[#132C4E] transition-colors whitespace-nowrap shrink-0"
          >
            <Video className="w-4 h-4 text-[#9B7E32]" />
            <span>Entrar na Aula Agora</span>
            <ExternalLink className="w-4 h-4 opacity-80" />
          </a>
        </section>
      ) : null}

      {/* Metrics Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
          <div className="flex items-center justify-between text-[#475569] mb-3">
            <span className="text-xs font-medium">Cursos Matriculados</span>
            <BookOpen className="w-4 h-4 text-[#9B7E32]" />
          </div>
          <p className="text-3xl font-semibold text-[#0A1D37] tabular-nums">
            {visibleCourses.length}
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
          <div className="flex items-center justify-between text-[#475569] mb-3">
            <span className="text-xs font-medium">Conclusão Média</span>
            <GraduationCap className="w-4 h-4 text-[#9B7E32]" />
          </div>
          <p className="text-3xl font-semibold text-[#0A1D37] tabular-nums">
            {avgProgress}%
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
          <div className="flex items-center justify-between text-[#475569] mb-3">
            <span className="text-xs font-medium">Frequência nas Aulas</span>
            <CalendarClock className="w-4 h-4 text-[#9B7E32]" />
          </div>
          <p className="text-3xl font-semibold text-[#0A1D37] tabular-nums">
            {attendanceRate}%
          </p>
        </div>
      </section>

      {/* Recent Materials */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#0A1D37]">
              Materiais Recentes (Google Drive)
            </h2>
            <p className="text-xs text-[#475569] mt-0.5">
              Visualize apostilas e exercícios diretamente no portal
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('materials')}
            className="text-xs font-semibold text-[#0A1D37] hover:text-[#9B7E32] cursor-pointer"
          >
            Ver biblioteca completa
          </button>
        </div>

        {visibleMaterials.length === 0 ? (
          <p className="text-sm text-[#475569] py-6 text-center">
            Nenhum material liberado para suas turmas até o momento.
          </p>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {visibleMaterials.slice(0, 4).map((mat) => (
              <div
                key={mat.id}
                className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs text-[#9B7E32] font-medium">
                    {mat.modulo} · <span className="uppercase">{mat.tipo}</span>
                  </p>
                  <p className="text-sm font-semibold text-[#0A1D37] mt-0.5">
                    {mat.titulo}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewMaterial(mat)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#E6ECF5] text-[#0A1D37] text-xs font-semibold rounded-lg hover:bg-[#0A1D37] hover:text-white transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Visualizar</span>
                  </button>
                  <a
                    href={sanitizeExternalUrl(mat.driveUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#E2E8F0] text-xs font-medium text-[#0A1D37] rounded-lg hover:bg-[#F8FAFC]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Drive</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* School Contact Summary */}
      {schoolData.schoolSettings.telefone ||
      schoolData.schoolSettings.email ||
      schoolData.schoolSettings.endereco ||
      schoolData.schoolSettings.horarioAtendimento ? (
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#9B7E32]">
              Secretaria · {schoolData.schoolSettings.nomeEscola}
            </p>
            <p className="text-xs text-[#475569] mt-1">
              {[
                schoolData.schoolSettings.horarioAtendimento,
                schoolData.schoolSettings.telefone,
                schoolData.schoolSettings.email,
                schoolData.schoolSettings.endereco,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </section>
      ) : null}
    </div>
  );

  const renderCourses = () => (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#0A1D37]">
          Meus Cursos
        </h1>
        <p className="text-sm text-[#475569] mt-1">
          Acompanhe sua carga horária, cronograma de aulas e pasta principal no Google Drive.
        </p>
      </div>

      {visibleCourses.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-12 text-center text-sm text-[#475569]">
          Você ainda não possui matrícula ativa vinculada a este e-mail ({userProfile.email}).
          Entre em contato com a secretaria da {schoolData.schoolSettings.nomeEscola}.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visibleCourses.map((course) => {
            const enr = myEnrollments.find((e) => e.courseId === course.id);
            const cls = visibleClasses.find((c) => c.courseId === course.id);
            const progress = enr?.progressoPercentual ?? 0;

            return (
              <div
                key={course.id}
                className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between space-y-5"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#475569] mb-2">
                    <span className="font-semibold text-[#9B7E32] tabular-nums">
                      {course.cargaHoraria}h de carga horária
                    </span>
                    {cls ? (
                      <span className="tabular-nums">
                        {cls.diasSemana} · {cls.horario}
                      </span>
                    ) : null}
                  </div>
                  <h2 className="font-serif text-xl font-semibold text-[#0A1D37] mb-2">
                    {course.titulo}
                  </h2>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {course.descricao}
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-[#475569]">Progresso no curso</span>
                      <span className="font-mono font-semibold text-[#0A1D37] tabular-nums">
                        {progress}%
                      </span>
                    </div>
                    <div className="h-2 bg-[#E6ECF5] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0A1D37] rounded-full transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={sanitizeExternalUrl(course.driveFolderUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1D37] hover:text-[#9B7E32]"
                    >
                      <FolderOpen className="w-4 h-4 text-[#9B7E32]" />
                      <span>Pasta do Curso no Drive</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    {cls ? (
                      <a
                        href={sanitizeExternalUrl(cls.meetUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E]"
                      >
                        <Video className="w-3.5 h-3.5 text-[#9B7E32]" />
                        <span>Sala Meet</span>
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderMaterials = () => {
    const filteredMaterials =
      selectedCourseFilter === 'all'
        ? visibleMaterials
        : visibleMaterials.filter((m) => m.courseId === selectedCourseFilter);

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#0A1D37]">
              Biblioteca Google Drive
            </h1>
            <p className="text-sm text-[#475569] mt-1">
              Apostilas, planilhas de exercício e materiais complementares organizados por módulo.
            </p>
          </div>
          {visibleCourses.length > 1 ? (
            <select
              value={selectedCourseFilter}
              onChange={(e) => setSelectedCourseFilter(e.target.value)}
              className="px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white text-[#0A1D37]"
            >
              <option value="all">Todos os cursos</option>
              {visibleCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.titulo}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        {filteredMaterials.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-12 text-center text-sm text-[#475569]">
            Nenhum material disponível nesta seleção.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredMaterials.map((mat) => {
              const course = schoolData.courses.find((c) => c.id === mat.courseId);
              return (
                <div
                  key={mat.id}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#475569] mb-2">
                      <span className="font-semibold text-[#9B7E32] uppercase">
                        {mat.tipo}
                      </span>
                      <span className="truncate max-w-[60%]">
                        {course?.titulo || 'Curso'}
                      </span>
                    </div>
                    <p className="text-xs text-[#475569] mb-1">{mat.modulo}</p>
                    <h3 className="font-serif text-lg font-semibold text-[#0A1D37] mb-5">
                      {mat.titulo}
                    </h3>
                  </div>

                  <div className="pt-4 border-t border-[#E2E8F0] flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewMaterial(mat)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E] transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Visualizar aqui</span>
                    </button>
                    <a
                      href={sanitizeExternalUrl(mat.driveUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 border border-[#E2E8F0] text-xs font-semibold text-[#0A1D37] rounded-lg hover:bg-[#E6ECF5]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Drive</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderLive = () => (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#0A1D37]">
          Aulas Ao Vivo (Google Meet)
        </h1>
        <p className="text-sm text-[#475569] mt-1">
          Acesse a sala virtual da sua turma com um clique nos horários programados.
        </p>
      </div>

      {visibleClasses.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-12 text-center text-sm text-[#475569]">
          Nenhuma aula ao vivo agendada para suas turmas no momento.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visibleClasses.map((cls) => {
            const course = schoolData.courses.find((c) => c.id === cls.courseId);
            const countdown = formatMeetCountdown(cls.proximaAulaInicio);

            return (
              <div
                key={cls.id}
                className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between space-y-5"
              >
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span
                      className={`font-semibold ${
                        countdown.isImminent ? 'text-[#9B7E32]' : 'text-[#475569]'
                      }`}
                    >
                      {countdown.label}
                    </span>
                    <span className="text-[#475569] tabular-nums">
                      {cls.diasSemana} · {cls.horario}
                    </span>
                  </div>
                  <h2 className="font-serif text-xl font-semibold text-[#0A1D37]">
                    {course?.titulo || 'Curso'} — {cls.nomeTurma}
                  </h2>
                  {cls.proximaAulaTitulo ? (
                    <p className="text-xs text-[#475569] mt-1.5">
                      Tema: {cls.proximaAulaTitulo}
                    </p>
                  ) : null}
                </div>

                <a
                  href={sanitizeExternalUrl(cls.meetUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E] transition-colors"
                >
                  <Video className="w-4 h-4 text-[#9B7E32]" />
                  <span>Entrar na Aula Agora</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderFinancial = () => (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#0A1D37]">
          Minhas Mensalidades
        </h1>
        <p className="text-sm text-[#475569] mt-1">
          Histórico de pagamentos e faturas vinculadas à sua matrícula.
        </p>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        {schoolData.payments.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#475569]">
            <CreditCard className="w-8 h-8 text-[#9B7E32] mx-auto mb-3" />
            Nenhuma mensalidade registrada para o seu usuário até o momento.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                  <th className="py-3.5 px-5">Referência</th>
                  <th className="py-3.5 px-5">Vencimento</th>
                  <th className="py-3.5 px-5">Valor</th>
                  <th className="py-3.5 px-5">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {schoolData.payments.map((pay) => (
                  <tr key={pay.id}>
                    <td className="py-3.5 px-5 font-semibold text-[#0A1D37] tabular-nums">
                      {pay.referenciaMes}
                    </td>
                    <td className="py-3.5 px-5 text-xs text-[#475569] tabular-nums">
                      {pay.vencimentoData}
                    </td>
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#0A1D37] tabular-nums">
                      {formatBRL(pay.valor)}
                    </td>
                    <td className="py-3.5 px-5">
                      <span
                        className={`text-xs font-semibold capitalize ${
                          pay.status === 'pago'
                            ? 'text-emerald-700'
                            : pay.status === 'atrasado'
                              ? 'text-red-700'
                              : 'text-[#9B7E32]'
                        }`}
                      >
                        {pay.status}
                        {pay.pagoEm ? ` (${pay.pagoEm})` : ''}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {activeTab === 'home' && renderHome()}
      {activeTab === 'courses' && renderCourses()}
      {activeTab === 'materials' && renderMaterials()}
      {activeTab === 'live' && renderLive()}
      {activeTab === 'financial' && renderFinancial()}

      {previewMaterial ? (
        <DrivePreviewModal
          title={previewMaterial.titulo}
          modulo={previewMaterial.modulo}
          driveUrl={previewMaterial.driveUrl}
          onClose={() => setPreviewMaterial(null)}
        />
      ) : null}
    </>
  );
}
