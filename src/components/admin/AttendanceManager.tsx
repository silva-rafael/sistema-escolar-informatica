import { FormEvent, useEffect, useState } from 'react';
import { doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { CalendarCheck, CheckCircle2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { SchoolDataState } from '../../hooks/useSchoolData';
import { makeSafeId } from '../../utils/integrations';

interface AttendanceManagerProps {
  schoolData: SchoolDataState;
}

export function AttendanceManager({ schoolData }: AttendanceManagerProps) {
  const [selectedClassId, setSelectedClassId] = useState(
    schoolData.classes[0]?.id ?? ''
  );
  const [dataAula, setDataAula] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [conteudoAula, setConteudoAula] = useState('');
  const [presenceMap, setPresenceMap] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedClassId && schoolData.classes[0]?.id) {
      setSelectedClassId(schoolData.classes[0].id);
    }
  }, [schoolData.classes, selectedClassId]);

  const classEnrollments = schoolData.enrollments.filter(
    (e) => e.classId === selectedClassId && e.status === 'ativo'
  );

  useEffect(() => {
    const defaults: Record<string, boolean> = {};
    for (const enr of classEnrollments) {
      defaults[enr.studentId] = true;
    }
    setPresenceMap(defaults);
  }, [selectedClassId, schoolData.enrollments.length]);

  const handleSaveAttendance = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || classEnrollments.length === 0) return;

    setSaving(true);
    setSavedNotice(null);
    const batch = writeBatch(db);
    const now = serverTimestamp();

    for (const enr of classEnrollments) {
      const recordId = makeSafeId('att');
      batch.set(doc(db, 'attendance', recordId), {
        classId: selectedClassId,
        studentId: enr.studentId,
        studentEmail: enr.studentEmail,
        studentName: enr.studentName,
        dataAula,
        presente: presenceMap[enr.studentId] ?? true,
        conteudoAula: conteudoAula.trim().slice(0, 240),
        createdAt: now,
        updatedAt: now,
      });
    }

    try {
      await batch.commit();
      setConteudoAula('');
      setSavedNotice('Chamada registrada e salva no histórico dos alunos.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'attendance');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateProgress = async (enrollmentId: string, progress: number) => {
    const clamped = Math.min(100, Math.max(0, Math.round(progress)));
    try {
      await updateDoc(doc(db, 'enrollments', enrollmentId), {
        progressoPercentual: clamped,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `enrollments/${enrollmentId}`);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#0A1D37]">
          Chamada e Progresso Acadêmico
        </h1>
        <p className="text-sm text-[#475569] mt-1">
          Registre a presença diária da turma e atualize o percentual de conclusão do curso.
        </p>
      </div>

      {savedNotice ? (
        <div className="p-4 bg-[#E6ECF5] border border-[#CBD5E1] rounded-lg text-xs text-[#0A1D37] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#9B7E32]" />
          <span>{savedNotice}</span>
        </div>
      ) : null}

      <form
        onSubmit={handleSaveAttendance}
        className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">
              Turma
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white text-[#0A1D37]"
            >
              {schoolData.classes.map((cls) => {
                const course = schoolData.courses.find((c) => c.id === cls.courseId);
                return (
                  <option key={cls.id} value={cls.id}>
                    {cls.nomeTurma} ({course?.titulo || 'Curso'})
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">
              Data da Aula
            </label>
            <input
              type="date"
              required
              value={dataAula}
              onChange={(e) => setDataAula(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">
              Conteúdo Ministrado
            </label>
            <input
              type="text"
              value={conteudoAula}
              onChange={(e) => setConteudoAula(e.target.value)}
              placeholder="Ex: Funções SE e PROCV no Excel"
              className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
            />
          </div>
        </div>

        {classEnrollments.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#475569] border-t border-[#E2E8F0]">
            Nenhum aluno ativo matriculado nesta turma.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0]">
            {classEnrollments.map((enr) => {
              const isPresent = presenceMap[enr.studentId] ?? true;
              const studentHistory = schoolData.attendance.filter(
                (a) => a.studentId === enr.studentId && a.classId === selectedClassId
              );
              const totalSessions = studentHistory.length;
              const presentSessions = studentHistory.filter((a) => a.presente).length;

              return (
                <div
                  key={enr.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#0A1D37]">
                      {enr.studentName}
                    </p>
                    <p className="text-xs text-[#475569] tabular-nums">
                      Frequência histórica:{' '}
                      {totalSessions > 0
                        ? `${presentSessions}/${totalSessions} aulas (${Math.round((presentSessions / totalSessions) * 100)}%)`
                        : 'Primeira chamada'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-6">
                    {/* Completion Progress Control */}
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-[#475569]">Progresso:</label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={enr.progressoPercentual}
                        onChange={(e) =>
                          void handleUpdateProgress(enr.id, Number(e.target.value))
                        }
                        className="w-24 accent-[#0A1D37]"
                      />
                      <span className="text-xs font-mono font-semibold text-[#0A1D37] w-9 tabular-nums">
                        {enr.progressoPercentual}%
                      </span>
                    </div>

                    {/* Present / Absent Toggle */}
                    <div className="flex items-center gap-1 p-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                      <button
                        type="button"
                        onClick={() =>
                          setPresenceMap((prev) => ({
                            ...prev,
                            [enr.studentId]: true,
                          }))
                        }
                        className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                          isPresent
                            ? 'bg-[#0A1D37] text-white'
                            : 'text-[#475569]'
                        }`}
                      >
                        Presente
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPresenceMap((prev) => ({
                            ...prev,
                            [enr.studentId]: false,
                          }))
                        }
                        className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                          !isPresent
                            ? 'bg-red-700 text-white'
                            : 'text-[#475569]'
                        }`}
                      >
                        Falta
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving || classEnrollments.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E] disabled:opacity-50 cursor-pointer"
          >
            <CalendarCheck className="w-4 h-4 text-[#9B7E32]" />
            <span>{saving ? 'Registrando...' : 'Salvar Chamada da Aula'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
