import { FormEvent, useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { CalendarClock, ExternalLink, MessageCircle, Video, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { SchoolDataState } from '../../hooks/useSchoolData';
import { SchoolClass } from '../../types/school';
import {
  buildWhatsAppUrl,
  formatMeetCountdown,
  interpolateTemplate,
  sanitizeExternalUrl,
} from '../../utils/integrations';

interface LiveClassesManagerProps {
  schoolData: SchoolDataState;
}

export function LiveClassesManager({ schoolData }: LiveClassesManagerProps) {
  const [editingClass, setEditingClass] = useState<SchoolClass | null>(null);
  const [meetUrl, setMeetUrl] = useState('');
  const [proximaAulaTitulo, setProximaAulaTitulo] = useState('');
  const [proximaAulaInicio, setProximaAulaInicio] = useState('');
  const [saving, setSaving] = useState(false);

  const openScheduleModal = (cls: SchoolClass) => {
    setEditingClass(cls);
    setMeetUrl(cls.meetUrl);
    setProximaAulaTitulo(cls.proximaAulaTitulo ?? '');
    setProximaAulaInicio(cls.proximaAulaInicio ?? '');
  };

  const handleSaveSchedule = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingClass) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'classes', editingClass.id), {
        meetUrl: meetUrl.trim().slice(0, 500),
        proximaAulaTitulo: proximaAulaTitulo.trim().slice(0, 140),
        proximaAulaInicio: proximaAulaInicio.trim().slice(0, 40),
        updatedAt: serverTimestamp(),
      });
      setEditingClass(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `classes/${editingClass.id}`);
    } finally {
      setSaving(false);
    }
  };

  const liveTemplate =
    schoolData.whatsappTemplates.find((t) => t.categoria === 'aula_ao_vivo')?.mensagem ??
    'Olá, {nome}! Nossa aula ao vivo de {curso} ({turma}) vai começar. Link do Google Meet: {link_meet}';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#0A1D37]">
          Aulas Ao Vivo (Google Meet)
        </h1>
        <p className="text-sm text-[#475569] mt-1">
          Agende o próximo encontro de cada turma, acesse a sala imediatamente e envie convites via WhatsApp Web.
        </p>
      </div>

      {schoolData.classes.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-12 text-center text-sm text-[#475569]">
          Nenhuma turma cadastrada para agendar aulas ao vivo.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {schoolData.classes.map((cls) => {
            const course = schoolData.courses.find((c) => c.id === cls.courseId);
            const countdown = formatMeetCountdown(cls.proximaAulaInicio);
            const classEnrollments = schoolData.enrollments.filter(
              (e) => e.classId === cls.id && e.status === 'ativo'
            );

            return (
              <div
                key={cls.id}
                className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between space-y-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs mb-2">
                    <span
                      className={`inline-flex items-center gap-1.5 font-semibold ${
                        countdown.isImminent ? 'text-[#9B7E32]' : 'text-[#475569]'
                      }`}
                    >
                      <CalendarClock className="w-3.5 h-3.5" />
                      {countdown.label}
                    </span>
                    <span className="text-[#475569] tabular-nums">
                      {cls.diasSemana} · {cls.horario}
                    </span>
                  </div>

                  <h2 className="font-serif text-xl font-semibold text-[#0A1D37]">
                    {course?.titulo || 'Curso'} — {cls.nomeTurma}
                  </h2>

                  <p className="text-xs text-[#475569] mt-1.5">
                    {cls.proximaAulaTitulo
                      ? `Próximo tema: ${cls.proximaAulaTitulo}`
                      : 'Sala fixa configurada para os horários regulares da turma.'}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <a
                      href={sanitizeExternalUrl(cls.meetUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E] transition-colors whitespace-nowrap"
                    >
                      <Video className="w-3.5 h-3.5 text-[#9B7E32]" />
                      <span>Entrar na Aula Agora</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => openScheduleModal(cls)}
                      className="px-3.5 py-2 border border-[#E2E8F0] text-xs font-semibold text-[#0A1D37] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      Agendar / Link
                    </button>
                  </div>

                  {classEnrollments.length > 0 ? (
                    <div className="flex items-center gap-1.5">
                      {classEnrollments.slice(0, 2).map((enr) => {
                        const stu = schoolData.students.find(
                          (s) => s.id === enr.studentId
                        );
                        const msg = interpolateTemplate(liveTemplate, {
                          nome: enr.studentName.split(' ')[0],
                          curso: course?.titulo || 'Informática',
                          turma: cls.nomeTurma,
                          link_meet: cls.meetUrl,
                        });
                        return (
                          <a
                            key={enr.id}
                            href={buildWhatsAppUrl(stu?.whatsapp || '', msg)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Avisar ${enr.studentName} no WhatsApp`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#E6ECF5] text-[#0A1D37] text-xs font-medium rounded-lg hover:bg-[#0A1D37] hover:text-white transition-colors"
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>{enr.studentName.split(' ')[0]}</span>
                          </a>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editingClass ? (
        <div
          role="dialog"
          aria-label="Agendar aula ao vivo"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1D37]/40"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] mb-4">
              <h3 className="font-serif text-lg font-semibold text-[#0A1D37]">
                Agendar Aula — {editingClass.nomeTurma}
              </h3>
              <button
                type="button"
                onClick={() => setEditingClass(null)}
                className="p-1 text-[#475569] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveSchedule} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Link do Google Meet
                </label>
                <input
                  type="url"
                  required
                  value={meetUrl}
                  onChange={(e) => setMeetUrl(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Título da Aula Ao Vivo
                </label>
                <input
                  type="text"
                  value={proximaAulaTitulo}
                  onChange={(e) => setProximaAulaTitulo(e.target.value)}
                  placeholder="Ex: Revisão Prática e Tira-Dúvidas"
                  className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Data e Hora de Início
                </label>
                <input
                  type="datetime-local"
                  value={proximaAulaInicio ? proximaAulaInicio.slice(0, 16) : ''}
                  onChange={(e) => setProximaAulaInicio(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingClass(null)}
                  className="px-4 py-2 text-xs font-semibold text-[#475569] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  {saving ? 'Salvando...' : 'Atualizar Sala'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
