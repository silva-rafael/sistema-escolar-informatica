import { FormEvent, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { MessageCircle, Plus, Trash2, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { SchoolDataState } from '../../hooks/useSchoolData';
import { TemplateCategory, WhatsAppTemplate } from '../../types/school';
import {
  buildWhatsAppUrl,
  formatBRL,
  interpolateTemplate,
  makeSafeId,
} from '../../utils/integrations';

interface WhatsAppTemplatesManagerProps {
  schoolData: SchoolDataState;
}

const CATEGORY_LABELS: Record<TemplateCategory, string> = {
  aula_ao_vivo: 'Lembrete de Aula Ao Vivo',
  material_drive: 'Aviso de Material no Drive',
  mensalidade: 'Lembrete de Mensalidade',
  boas_vindas: 'Boas-Vindas Novo Aluno',
};

export function WhatsAppTemplatesManager({
  schoolData,
}: WhatsAppTemplatesManagerProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTpl, setEditingTpl] = useState<WhatsAppTemplate | null>(null);
  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState<TemplateCategory>('aula_ao_vivo');
  const [mensagem, setMensagem] = useState('');
  const [saving, setSaving] = useState(false);
  const [previewStudentId, setPreviewStudentId] = useState(
    schoolData.students[0]?.id ?? ''
  );

  const openNew = () => {
    setEditingTpl(null);
    setTitulo('');
    setCategoria('aula_ao_vivo');
    setMensagem(
      'Olá, {nome}! Lembramos que nossa aula de {curso} ({turma}) começa em breve. Link do Meet: {link_meet}'
    );
    setModalOpen(true);
  };

  const openEdit = (tpl: WhatsAppTemplate) => {
    setEditingTpl(tpl);
    setTitulo(tpl.titulo);
    setCategoria(tpl.categoria);
    setMensagem(tpl.mensagem);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const id = editingTpl ? editingTpl.id : makeSafeId('tpl');
    try {
      const payload = {
        titulo: titulo.trim().slice(0, 120),
        categoria,
        mensagem: mensagem.trim().slice(0, 1500),
      };
      if (editingTpl) {
        await updateDoc(doc(db, 'whatsappTemplates', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'whatsappTemplates', id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setModalOpen(false);
    } catch (error) {
      handleFirestoreError(
        error,
        editingTpl ? OperationType.UPDATE : OperationType.CREATE,
        `whatsappTemplates/${id}`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'whatsappTemplates', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `whatsappTemplates/${id}`);
    }
  };

  const previewStudent =
    schoolData.students.find((s) => s.id === previewStudentId) ??
    schoolData.students[0];
  const previewEnrollment = schoolData.enrollments.find(
    (e) => e.studentId === previewStudent?.id
  );
  const previewClass = schoolData.classes.find(
    (c) => c.id === previewEnrollment?.classId
  );
  const previewCourse = schoolData.courses.find(
    (c) => c.id === previewEnrollment?.courseId
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#0A1D37]">
            Central WhatsApp Web
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Personalize mensagens com variáveis dinâmicas ({'{nome}'}, {'{curso}'},{' '}
            {'{link_meet}'}, {'{valor}'}, {'{vencimento}'}) sem custos de API.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Novo Template</span>
        </button>
      </div>

      {/* Student Selector for Live Test Dispatch */}
      {schoolData.students.length > 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-[#475569]">
            <span className="font-semibold text-[#0A1D37]">Simular envio para:</span>{' '}
            escolha um aluno para testar qualquer template abaixo diretamente no WhatsApp Web.
          </div>
          <select
            value={previewStudent?.id ?? ''}
            onChange={(e) => setPreviewStudentId(e.target.value)}
            className="px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white text-[#0A1D37]"
          >
            {schoolData.students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nome} ({s.whatsapp})
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {schoolData.whatsappTemplates.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-12 text-center text-sm text-[#475569]">
          Nenhum template cadastrado ainda. Crie seu primeiro modelo de comunicação.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {schoolData.whatsappTemplates.map((tpl) => {
            const interpolated = interpolateTemplate(tpl.mensagem, {
              nome: previewStudent?.nome || 'Maria Silva',
              curso: previewCourse?.titulo || 'Excel Avançado',
              turma: previewClass?.nomeTurma || 'Turma A',
              link_meet: previewClass?.meetUrl || 'https://meet.google.com/abc-defg-hij',
              valor: formatBRL(previewEnrollment?.valorMensalidade ?? 240),
              vencimento: `dia ${previewEnrollment?.diaVencimento ?? 10}`,
            });

            return (
              <div
                key={tpl.id}
                className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between space-y-4"
              >
                <div>
                  <p className="text-xs font-semibold text-[#9B7E32] mb-1">
                    {CATEGORY_LABELS[tpl.categoria]}
                  </p>
                  <h3 className="font-serif text-lg font-semibold text-[#0A1D37] mb-3">
                    {tpl.titulo}
                  </h3>
                  <p className="text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5 leading-relaxed whitespace-pre-wrap">
                    {interpolated}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                  <a
                    href={buildWhatsAppUrl(
                      previewStudent?.whatsapp || '',
                      interpolated
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E] transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#9B7E32]" />
                    <span>Abrir no WhatsApp Web</span>
                  </a>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(tpl)}
                      className="text-xs font-semibold text-[#0A1D37] hover:underline cursor-pointer"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(tpl.id)}
                      aria-label="Excluir template"
                      className="p-1.5 text-[#475569] hover:text-red-700 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen ? (
        <div
          role="dialog"
          aria-label="Editar template WhatsApp"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1D37]/40"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] mb-4">
              <h3 className="font-serif text-lg font-semibold text-[#0A1D37]">
                {editingTpl ? 'Editar Template' : 'Novo Template WhatsApp'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#475569] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Título
                </label>
                <input
                  type="text"
                  required
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Categoria
                </label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value as TemplateCategory)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white"
                >
                  <option value="aula_ao_vivo">Lembrete de Aula Ao Vivo</option>
                  <option value="material_drive">Aviso de Material no Drive</option>
                  <option value="mensalidade">Lembrete de Mensalidade</option>
                  <option value="boas_vindas">Boas-Vindas Novo Aluno</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Mensagem (variáveis disponíveis: {'{nome}'}, {'{curso}'},{' '}
                  {'{turma}'}, {'{link_meet}'}, {'{valor}'}, {'{vencimento}'})
                </label>
                <textarea
                  rows={5}
                  required
                  value={mensagem}
                  onChange={(e) => setMensagem(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#475569] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  {saving ? 'Salvando...' : 'Salvar Template'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
