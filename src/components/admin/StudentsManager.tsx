import { FormEvent, useState } from 'react';
import {
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  Edit3,
  MessageCircle,
  Plus,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { SchoolDataState } from '../../hooks/useSchoolData';
import { Student, StudentStatus } from '../../types/school';
import {
  buildWhatsAppUrl,
  formatBRL,
  interpolateTemplate,
  makeSafeId,
} from '../../utils/integrations';

interface StudentsManagerProps {
  schoolData: SchoolDataState;
}

export function StudentsManager({ schoolData }: StudentsManagerProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | StudentStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Student + initial enrollment form fields
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [status, setStatus] = useState<StudentStatus>('ativo');
  const [observacoes, setObservacoes] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [valorMensalidade, setValorMensalidade] = useState('240');
  const [diaVencimento, setDiaVencimento] = useState('10');

  // WhatsApp Template Modal state
  const [waTargetStudent, setWaTargetStudent] = useState<Student | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');

  const openCreateModal = () => {
    setEditingStudent(null);
    setNome('');
    setEmail('');
    setWhatsapp('');
    setStatus('ativo');
    setObservacoes('');
    setSelectedClassId(schoolData.classes[0]?.id ?? '');
    setValorMensalidade('240');
    setDiaVencimento('10');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setNome(student.nome);
    setEmail(student.email);
    setWhatsapp(student.whatsapp);
    setStatus(student.status);
    setObservacoes(student.observacoes ?? '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveStudent = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = nome.trim().slice(0, 120);
    const cleanEmail = email.trim().toLowerCase().slice(0, 160);
    const cleanPhone = whatsapp.trim().slice(0, 30);
    const cleanObs = observacoes.trim().slice(0, 1000);

    if (cleanName.length < 2) {
      setFormError('Informe o nome completo do aluno.');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
      setFormError('Informe um e-mail Google válido.');
      return;
    }
    if (cleanPhone.length < 8) {
      setFormError('Informe um número de WhatsApp válido com DDD.');
      return;
    }

    setSaving(true);
    try {
      if (editingStudent) {
        const ref = doc(db, 'students', editingStudent.id);
        await updateDoc(ref, {
          nome: cleanName,
          email: cleanEmail,
          whatsapp: cleanPhone,
          status,
          observacoes: cleanObs,
          updatedAt: serverTimestamp(),
        });
      } else {
        const studentId = makeSafeId('stu');
        const batch = writeBatch(db);
        const now = serverTimestamp();

        batch.set(doc(db, 'students', studentId), {
          nome: cleanName,
          email: cleanEmail,
          whatsapp: cleanPhone,
          status,
          observacoes: cleanObs,
          createdAt: now,
          updatedAt: now,
        });

        if (selectedClassId) {
          const cls = schoolData.classes.find((c) => c.id === selectedClassId);
          if (cls) {
            const enrollmentId = makeSafeId('enr');
            const parsedTuition = Math.max(0, Number(valorMensalidade) || 0);
            const parsedDue = Math.min(31, Math.max(1, Number(diaVencimento) || 10));

            batch.set(doc(db, 'enrollments', enrollmentId), {
              studentId,
              studentEmail: cleanEmail,
              studentName: cleanName,
              classId: cls.id,
              courseId: cls.courseId,
              status,
              valorMensalidade: parsedTuition,
              diaVencimento: parsedDue,
              progressoPercentual: 0,
              createdAt: now,
              updatedAt: now,
            });
          }
        }

        await batch.commit();
      }
      setModalOpen(false);
    } catch (error) {
      handleFirestoreError(
        error,
        editingStudent ? OperationType.UPDATE : OperationType.CREATE,
        'students'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuickEnroll = async (student: Student, classId: string) => {
    const cls = schoolData.classes.find((c) => c.id === classId);
    if (!cls) return;
    const enrollmentId = makeSafeId('enr');
    try {
      await setDoc(doc(db, 'enrollments', enrollmentId), {
        studentId: student.id,
        studentEmail: student.email,
        studentName: student.nome,
        classId: cls.id,
        courseId: cls.courseId,
        status: student.status,
        valorMensalidade: 240,
        diaVencimento: 10,
        progressoPercentual: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `enrollments/${enrollmentId}`);
    }
  };

  const filteredStudents = schoolData.students.filter((s) => {
    const matchesSearch =
      s.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const buildStudentWaLink = (student: Student, customTemplate?: string) => {
    const enrollment = schoolData.enrollments.find((e) => e.studentId === student.id);
    const cls = schoolData.classes.find((c) => c.id === enrollment?.classId);
    const course = schoolData.courses.find((c) => c.id === enrollment?.courseId);

    const baseTemplate =
      customTemplate ||
      schoolData.whatsappTemplates[0]?.mensagem ||
      `Olá, {nome}! Tudo bem? Aqui é a coordenação da ${schoolData.schoolSettings.nomeEscola} sobre o curso {curso}.`;

    const message = interpolateTemplate(baseTemplate, {
      nome: student.nome,
      curso: course?.titulo || 'Informática',
      turma: cls?.nomeTurma || 'Turma Regular',
      link_meet: cls?.meetUrl || 'https://meet.google.com',
      valor: formatBRL(enrollment?.valorMensalidade ?? 240),
      vencimento: `dia ${enrollment?.diaVencimento ?? 10}`,
    });

    return {
      url: buildWhatsAppUrl(student.whatsapp, message),
      preview: message,
    };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#0A1D37]">
            Alunos e Matrículas
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Cadastre alunos com o e-mail Google para liberar o Portal do Aluno e vincule às turmas.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Cadastrar Aluno</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#475569] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome ou e-mail Google..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] focus:outline-none focus:border-[#0A1D37]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'ativo', label: 'Ativos' },
              { id: 'trancado', label: 'Trancados' },
              { id: 'inativo', label: 'Inativos' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-white text-[#0A1D37] shadow-xs'
                  : 'text-[#475569] hover:text-[#0A1D37]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        {filteredStudents.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-serif text-lg font-semibold text-[#0A1D37] mb-1">
              Nenhum aluno encontrado
            </p>
            <p className="text-sm text-[#475569] mb-5">
              Cadastre um novo aluno ou ajuste os filtros da pesquisa.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Aluno</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                  <th className="py-3.5 px-5">Aluno</th>
                  <th className="py-3.5 px-5">Curso / Turma</th>
                  <th className="py-3.5 px-5">Vencimento &amp; Valor</th>
                  <th className="py-3.5 px-5">Situação</th>
                  <th className="py-3.5 px-5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {filteredStudents.map((student) => {
                  const studentEnrollments = schoolData.enrollments.filter(
                    (e) => e.studentId === student.id
                  );
                  const primaryEnr = studentEnrollments[0];
                  const cls = schoolData.classes.find((c) => c.id === primaryEnr?.classId);
                  const course = schoolData.courses.find(
                    (c) => c.id === primaryEnr?.courseId
                  );

                  return (
                    <tr key={student.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-[#0A1D37]">{student.nome}</p>
                        <p className="text-xs text-[#475569] mt-0.5">
                          {student.email} · {student.whatsapp}
                        </p>
                      </td>
                      <td className="py-3.5 px-5">
                        {primaryEnr ? (
                          <div>
                            <p className="text-xs font-semibold text-[#0A1D37]">
                              {course?.titulo || 'Curso'}
                            </p>
                            <p className="text-xs text-[#475569]">
                              {cls?.nomeTurma || 'Turma'} · Progresso{' '}
                              <span className="tabular-nums">
                                {primaryEnr.progressoPercentual}%
                              </span>
                            </p>
                          </div>
                        ) : schoolData.classes.length > 0 ? (
                          <select
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value) {
                                void handleQuickEnroll(student, e.target.value);
                              }
                            }}
                            className="text-xs border border-[#E2E8F0] rounded-md px-2 py-1.5 text-[#475569] bg-white"
                          >
                            <option value="" disabled>
                              Vincular à turma...
                            </option>
                            {schoolData.classes.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.nomeTurma}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-xs text-[#475569]">Sem matrícula</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 tabular-nums">
                        {primaryEnr ? (
                          <div>
                            <p className="font-mono text-xs font-semibold text-[#0A1D37]">
                              {formatBRL(primaryEnr.valorMensalidade)}
                            </p>
                            <p className="text-xs text-[#475569]">
                              Todo dia {primaryEnr.diaVencimento}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-[#475569]">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5">
                        <span
                          className={`text-xs font-semibold capitalize ${
                            student.status === 'ativo'
                              ? 'text-emerald-700'
                              : student.status === 'trancado'
                                ? 'text-[#9B7E32]'
                                : 'text-[#475569]'
                          }`}
                        >
                          {student.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setWaTargetStudent(student);
                              setSelectedTemplateId(
                                schoolData.whatsappTemplates[0]?.id ?? ''
                              );
                            }}
                            title="Enviar mensagem via WhatsApp Web"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#E6ECF5] text-[#0A1D37] text-xs font-semibold rounded-lg hover:bg-[#0A1D37] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(student)}
                            aria-label={`Editar ${student.nome}`}
                            className="p-2 text-[#475569] hover:text-[#0A1D37] hover:bg-[#E6ECF5] rounded-lg transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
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

      {/* Create / Edit Student Modal */}
      {modalOpen ? (
        <div
          role="dialog"
          aria-label={editingStudent ? 'Editar aluno' : 'Cadastrar aluno'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1D37]/40"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0] mb-5">
              <h2 className="font-serif text-xl font-semibold text-[#0A1D37]">
                {editingStudent ? 'Editar Dados do Aluno' : 'Novo Aluno e Matrícula'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-[#475569] hover:text-[#0A1D37] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError ? (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            ) : null}

            <form onSubmit={handleSaveStudent} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Nome Completo
                </label>
                <input
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] focus:outline-none focus:border-[#0A1D37]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    E-mail Google
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="aluno@gmail.com"
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] focus:outline-none focus:border-[#0A1D37]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    WhatsApp (com DDD)
                  </label>
                  <input
                    type="tel"
                    required
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="11999999999"
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] focus:outline-none focus:border-[#0A1D37]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Status da Matrícula
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as StudentStatus)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] bg-white focus:outline-none focus:border-[#0A1D37]"
                >
                  <option value="ativo">Ativo</option>
                  <option value="trancado">Trancado</option>
                  <option value="inativo">Inativo</option>
                </select>
              </div>

              {!editingStudent ? (
                <div className="pt-3 border-t border-[#E2E8F0] space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#475569] mb-1">
                      Turma Inicial (opcional)
                    </label>
                    <select
                      value={selectedClassId}
                      onChange={(e) => setSelectedClassId(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] bg-white focus:outline-none focus:border-[#0A1D37]"
                    >
                      <option value="">Sem turma no momento</option>
                      {schoolData.classes.map((cls) => {
                        const c = schoolData.courses.find((cr) => cr.id === cls.courseId);
                        return (
                          <option key={cls.id} value={cls.id}>
                            {c?.titulo ? `${c.titulo} — ` : ''}
                            {cls.nomeTurma}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {selectedClassId ? (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#475569] mb-1">
                          Mensalidade (R$)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={valorMensalidade}
                          onChange={(e) => setValorMensalidade(e.target.value)}
                          className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#475569] mb-1">
                          Dia do Vencimento
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="31"
                          value={diaVencimento}
                          onChange={(e) => setDiaVencimento(e.target.value)}
                          className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] tabular-nums"
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Observações Pedagógicas
                </label>
                <textarea
                  rows={3}
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] focus:outline-none focus:border-[#0A1D37]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#475569] hover:text-[#0A1D37] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Salvando...' : 'Salvar Cadastro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* WhatsApp Smart Dispatch Modal */}
      {waTargetStudent ? (
        <div
          role="dialog"
          aria-label="Enviar WhatsApp Web"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1D37]/40"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
              <h3 className="font-serif text-lg font-semibold text-[#0A1D37]">
                WhatsApp para {waTargetStudent.nome}
              </h3>
              <button
                type="button"
                onClick={() => setWaTargetStudent(null)}
                className="p-1.5 text-[#475569] hover:text-[#0A1D37] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">
                Escolha um template pronto
              </label>
              <select
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white text-[#0A1D37]"
              >
                {schoolData.whatsappTemplates.length === 0 ? (
                  <option value="">Mensagem padrão de contato</option>
                ) : (
                  schoolData.whatsappTemplates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.titulo}
                    </option>
                  ))
                )}
              </select>
            </div>

            {(() => {
              const tpl = schoolData.whatsappTemplates.find(
                (t) => t.id === selectedTemplateId
              );
              const waData = buildStudentWaLink(waTargetStudent, tpl?.mensagem);
              return (
                <>
                  <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs text-[#0A1D37] leading-relaxed whitespace-pre-wrap">
                    {waData.preview}
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setWaTargetStudent(null)}
                      className="px-4 py-2 text-xs font-semibold text-[#475569] cursor-pointer"
                    >
                      Fechar
                    </button>
                    <a
                      href={waData.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setWaTargetStudent(null)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E]"
                    >
                      <MessageCircle className="w-4 h-4 text-[#9B7E32]" />
                      <span>Abrir WhatsApp Web</span>
                    </a>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      ) : null}
    </div>
  );
}
