import { FormEvent, useState } from 'react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  BookOpen,
  ExternalLink,
  FolderOpen,
  Plus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { SchoolDataState } from '../../hooks/useSchoolData';
import { ClassStatus, Course, SchoolClass } from '../../types/school';
import { makeSafeId, sanitizeExternalUrl } from '../../utils/integrations';

interface CoursesClassesManagerProps {
  schoolData: SchoolDataState;
}

export function CoursesClassesManager({ schoolData }: CoursesClassesManagerProps) {
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [editingClass, setEditingClass] = useState<SchoolClass | null>(null);
  const [saving, setSaving] = useState(false);

  // Course fields
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [cargaHoraria, setCargaHoraria] = useState('40');
  const [driveFolderUrl, setDriveFolderUrl] = useState('');

  // Class fields
  const [courseId, setCourseId] = useState('');
  const [nomeTurma, setNomeTurma] = useState('');
  const [diasSemana, setDiasSemana] = useState('');
  const [horario, setHorario] = useState('');
  const [meetUrl, setMeetUrl] = useState('');
  const [proximaAulaTitulo, setProximaAulaTitulo] = useState('');
  const [proximaAulaInicio, setProximaAulaInicio] = useState('');
  const [classStatus, setClassStatus] = useState<ClassStatus>('em_andamento');

  const openNewCourse = () => {
    setEditingCourse(null);
    setTitulo('');
    setDescricao('');
    setCargaHoraria('40');
    setDriveFolderUrl('https://drive.google.com/drive/folders/');
    setCourseModalOpen(true);
  };

  const openEditCourse = (c: Course) => {
    setEditingCourse(c);
    setTitulo(c.titulo);
    setDescricao(c.descricao);
    setCargaHoraria(String(c.cargaHoraria));
    setDriveFolderUrl(c.driveFolderUrl);
    setCourseModalOpen(true);
  };

  const openNewClass = (defaultCourseId?: string) => {
    setEditingClass(null);
    setCourseId(defaultCourseId || schoolData.courses[0]?.id || '');
    setNomeTurma('');
    setDiasSemana('Segunda e Quarta');
    setHorario('19:00 - 21:00');
    setMeetUrl('https://meet.google.com/');
    setProximaAulaTitulo('');
    setProximaAulaInicio('');
    setClassStatus('em_andamento');
    setClassModalOpen(true);
  };

  const openEditClass = (cls: SchoolClass) => {
    setEditingClass(cls);
    setCourseId(cls.courseId);
    setNomeTurma(cls.nomeTurma);
    setDiasSemana(cls.diasSemana);
    setHorario(cls.horario);
    setMeetUrl(cls.meetUrl);
    setProximaAulaTitulo(cls.proximaAulaTitulo ?? '');
    setProximaAulaInicio(cls.proximaAulaInicio ?? '');
    setClassStatus(cls.status);
    setClassModalOpen(true);
  };

  const handleSaveCourse = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const id = editingCourse ? editingCourse.id : makeSafeId('course');
    try {
      if (editingCourse) {
        await updateDoc(doc(db, 'courses', id), {
          titulo: titulo.trim().slice(0, 120),
          descricao: descricao.trim().slice(0, 600),
          cargaHoraria: Math.max(1, Number(cargaHoraria) || 40),
          driveFolderUrl: driveFolderUrl.trim().slice(0, 500),
          ativo: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'courses', id), {
          titulo: titulo.trim().slice(0, 120),
          descricao: descricao.trim().slice(0, 600),
          cargaHoraria: Math.max(1, Number(cargaHoraria) || 40),
          driveFolderUrl: driveFolderUrl.trim().slice(0, 500),
          ativo: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setCourseModalOpen(false);
    } catch (error) {
      handleFirestoreError(
        error,
        editingCourse ? OperationType.UPDATE : OperationType.CREATE,
        `courses/${id}`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveClass = async (e: FormEvent) => {
    e.preventDefault();
    if (!courseId) return;
    setSaving(true);
    const id = editingClass ? editingClass.id : makeSafeId('class');
    try {
      const payload = {
        courseId,
        nomeTurma: nomeTurma.trim().slice(0, 120),
        diasSemana: diasSemana.trim().slice(0, 80),
        horario: horario.trim().slice(0, 60),
        meetUrl: meetUrl.trim().slice(0, 500),
        proximaAulaTitulo: proximaAulaTitulo.trim().slice(0, 140),
        proximaAulaInicio: proximaAulaInicio.trim().slice(0, 40),
        status: classStatus,
      };
      if (editingClass) {
        await updateDoc(doc(db, 'classes', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'classes', id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setClassModalOpen(false);
    } catch (error) {
      handleFirestoreError(
        error,
        editingClass ? OperationType.UPDATE : OperationType.CREATE,
        `classes/${id}`
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#0A1D37]">
            Cursos e Turmas
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Estruture a grade curricular, pastas do Google Drive e salas fixas do Google Meet.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={openNewCourse}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#E2E8F0] text-[#0A1D37] text-xs font-semibold rounded-lg hover:bg-[#E6ECF5] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Curso</span>
          </button>
          <button
            type="button"
            onClick={() => openNewClass()}
            disabled={schoolData.courses.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Turma</span>
          </button>
        </div>
      </div>

      {/* Courses List */}
      <section className="space-y-4">
        <h2 className="font-serif text-xl font-semibold text-[#0A1D37]">
          Catálogo de Cursos
        </h2>

        {schoolData.courses.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 text-center text-sm text-[#475569]">
            Nenhum curso cadastrado. Crie o primeiro curso para organizar suas turmas.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {schoolData.courses.map((course) => {
              const linkedClasses = schoolData.classes.filter(
                (cls) => cls.courseId === course.id
              );
              return (
                <div
                  key={course.id}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#475569] mb-2">
                      <span className="font-medium text-[#9B7E32] tabular-nums">
                        {course.cargaHoraria} horas
                      </span>
                      <span className="tabular-nums">
                        {linkedClasses.length} turma(s)
                      </span>
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-[#0A1D37] mb-2">
                      {course.titulo}
                    </h3>
                    <p className="text-xs text-[#475569] leading-relaxed mb-5">
                      {course.descricao}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                    <a
                      href={sanitizeExternalUrl(course.driveFolderUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1D37] hover:text-[#9B7E32] transition-colors"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-[#9B7E32]" />
                      <span>Pasta Drive</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openNewClass(course.id)}
                        className="text-xs font-medium text-[#475569] hover:text-[#0A1D37] cursor-pointer"
                      >
                        + Turma
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditCourse(course)}
                        className="text-xs font-semibold text-[#0A1D37] hover:underline cursor-pointer"
                      >
                        Editar
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Classes Table */}
      <section className="space-y-4">
        <h2 className="font-serif text-xl font-semibold text-[#0A1D37]">
          Turmas e Salas Google Meet
        </h2>

        <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          {schoolData.classes.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#475569]">
              Nenhuma turma criada ainda.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                    <th className="py-3.5 px-5">Turma &amp; Curso</th>
                    <th className="py-3.5 px-5">Horário</th>
                    <th className="py-3.5 px-5">Alunos</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {schoolData.classes.map((cls) => {
                    const course = schoolData.courses.find((c) => c.id === cls.courseId);
                    const enrolledCount = schoolData.enrollments.filter(
                      (e) => e.classId === cls.id && e.status === 'ativo'
                    ).length;

                    return (
                      <tr key={cls.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3.5 px-5">
                          <p className="font-semibold text-[#0A1D37]">{cls.nomeTurma}</p>
                          <p className="text-xs text-[#475569] flex items-center gap-1 mt-0.5">
                            <BookOpen className="w-3 h-3 text-[#9B7E32]" />
                            <span>{course?.titulo || cls.courseId}</span>
                          </p>
                        </td>
                        <td className="py-3.5 px-5 text-xs text-[#0A1D37] tabular-nums">
                          <p className="font-medium">{cls.diasSemana}</p>
                          <p className="text-[#475569]">{cls.horario}</p>
                        </td>
                        <td className="py-3.5 px-5 text-xs text-[#0A1D37] tabular-nums">
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-[#9B7E32]" />
                            {enrolledCount} ativo(s)
                          </span>
                        </td>
                        <td className="py-3.5 px-5">
                          <span className="text-xs font-semibold text-[#0A1D37]">
                            {cls.status === 'em_andamento'
                              ? 'Em andamento'
                              : cls.status === 'planejada'
                                ? 'Planejada'
                                : 'Concluída'}
                          </span>
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-2">
                            <a
                              href={sanitizeExternalUrl(cls.meetUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#E6ECF5] text-[#0A1D37] text-xs font-semibold rounded-lg hover:bg-[#0A1D37] hover:text-white transition-colors whitespace-nowrap"
                            >
                              <Video className="w-3.5 h-3.5" />
                              <span>Meet</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => openEditClass(cls)}
                              className="px-3 py-1.5 text-xs font-semibold text-[#475569] hover:text-[#0A1D37] cursor-pointer"
                            >
                              Editar
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Course Modal */}
      {courseModalOpen ? (
        <div
          role="dialog"
          aria-label="Formulário de curso"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1D37]/40"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] mb-4">
              <h3 className="font-serif text-lg font-semibold text-[#0A1D37]">
                {editingCourse ? 'Editar Curso' : 'Novo Curso'}
              </h3>
              <button
                type="button"
                onClick={() => setCourseModalOpen(false)}
                className="p-1 text-[#475569] hover:text-[#0A1D37] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Título do Curso
                </label>
                <input
                  type="text"
                  required
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ex: Excel Avançado & Dashboards"
                  className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Carga Horária (horas)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={cargaHoraria}
                  onChange={(e) => setCargaHoraria(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Link da Pasta no Google Drive
                </label>
                <input
                  type="url"
                  required
                  value={driveFolderUrl}
                  onChange={(e) => setDriveFolderUrl(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Ementa / Descrição
                </label>
                <textarea
                  rows={3}
                  required
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCourseModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#475569] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  {saving ? 'Salvando...' : 'Salvar Curso'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Class Modal */}
      {classModalOpen ? (
        <div
          role="dialog"
          aria-label="Formulário de turma"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1D37]/40"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] mb-4">
              <h3 className="font-serif text-lg font-semibold text-[#0A1D37]">
                {editingClass ? 'Editar Turma' : 'Nova Turma'}
              </h3>
              <button
                type="button"
                onClick={() => setClassModalOpen(false)}
                className="p-1 text-[#475569] hover:text-[#0A1D37] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveClass} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Curso Vinculado
                </label>
                <select
                  required
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white"
                >
                  {schoolData.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.titulo}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Nome da Turma
                  </label>
                  <input
                    type="text"
                    required
                    value={nomeTurma}
                    onChange={(e) => setNomeTurma(e.target.value)}
                    placeholder="Ex: Turma A — Noturno"
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Status
                  </label>
                  <select
                    value={classStatus}
                    onChange={(e) => setClassStatus(e.target.value as ClassStatus)}
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white"
                  >
                    <option value="em_andamento">Em andamento</option>
                    <option value="planejada">Planejada</option>
                    <option value="concluida">Concluída</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Dias da Semana
                  </label>
                  <input
                    type="text"
                    required
                    value={diasSemana}
                    onChange={(e) => setDiasSemana(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Horário
                  </label>
                  <input
                    type="text"
                    required
                    value={horario}
                    onChange={(e) => setHorario(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Link Fixo da Sala Google Meet
                </label>
                <input
                  type="url"
                  required
                  value={meetUrl}
                  onChange={(e) => setMeetUrl(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Tema da Próxima Aula
                  </label>
                  <input
                    type="text"
                    value={proximaAulaTitulo}
                    onChange={(e) => setProximaAulaTitulo(e.target.value)}
                    placeholder="Opcional"
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Data/Hora Próxima Aula
                  </label>
                  <input
                    type="datetime-local"
                    value={proximaAulaInicio ? proximaAulaInicio.slice(0, 16) : ''}
                    onChange={(e) => setProximaAulaInicio(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setClassModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#475569] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  {saving ? 'Salvando...' : 'Salvar Turma'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
