import { FormEvent, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Eye, ExternalLink, FileText, FolderOpen, Plus, Trash2, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { SchoolDataState } from '../../hooks/useSchoolData';
import { Material, MaterialType } from '../../types/school';
import { makeSafeId, sanitizeExternalUrl } from '../../utils/integrations';
import { DrivePreviewModal } from '../DrivePreviewModal';

interface MaterialsManagerProps {
  schoolData: SchoolDataState;
}

export function MaterialsManager({ schoolData }: MaterialsManagerProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [previewMaterial, setPreviewMaterial] = useState<Material | null>(null);
  const [courseId, setCourseId] = useState(schoolData.courses[0]?.id ?? '');
  const [modulo, setModulo] = useState('Módulo 01');
  const [titulo, setTitulo] = useState('');
  const [tipo, setTipo] = useState<MaterialType>('apostila');
  const [driveUrl, setDriveUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const openModal = () => {
    setCourseId(schoolData.courses[0]?.id ?? '');
    setModulo('Módulo 01 · Fundamentos');
    setTitulo('');
    setTipo('apostila');
    setDriveUrl('https://drive.google.com/file/d/');
    setModalOpen(true);
  };

  const handleAddMaterial = async (e: FormEvent) => {
    e.preventDefault();
    if (!courseId) return;
    setSaving(true);
    const id = makeSafeId('mat');
    try {
      await setDoc(doc(db, 'materials', id), {
        courseId,
        classId: '',
        modulo: modulo.trim().slice(0, 120),
        titulo: titulo.trim().slice(0, 160),
        tipo,
        driveUrl: driveUrl.trim().slice(0, 500),
        visivel: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setModalOpen(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `materials/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'materials', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `materials/${id}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#0A1D37]">
            Materiais do Google Drive
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Vincule apostilas, PDFs, planilhas e pastas do Drive organizados por curso e módulo.
          </p>
        </div>
        <button
          type="button"
          onClick={openModal}
          disabled={schoolData.courses.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Publicar Material</span>
        </button>
      </div>

      {schoolData.materials.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-12 text-center text-sm text-[#475569]">
          Nenhum material publicado ainda. Adicione links do Google Drive para liberar no Portal do Aluno.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {schoolData.materials.map((mat) => {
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
                    <span className="truncate max-w-[60%]">{course?.titulo || 'Curso'}</span>
                  </div>
                  <p className="text-xs text-[#475569] mb-1">{mat.modulo}</p>
                  <h3 className="font-serif text-lg font-semibold text-[#0A1D37] mb-4">
                    {mat.titulo}
                  </h3>
                </div>

                <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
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
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#475569] hover:text-[#0A1D37]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Drive</span>
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDelete(mat.id)}
                    aria-label="Remover material"
                    className="p-1.5 text-[#475569] hover:text-red-700 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen ? (
        <div
          role="dialog"
          aria-label="Publicar material do Google Drive"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1D37]/40"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] mb-4">
              <h3 className="font-serif text-lg font-semibold text-[#0A1D37]">
                Novo Material (Google Drive)
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#475569] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddMaterial} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Curso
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
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Tipo
                  </label>
                  <select
                    value={tipo}
                    onChange={(e) => setTipo(e.target.value as MaterialType)}
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white"
                  >
                    <option value="apostila">Apostila</option>
                    <option value="pdf">PDF</option>
                    <option value="exercicio">Exercício</option>
                    <option value="planilha">Planilha</option>
                    <option value="pasta">Pasta do Drive</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Módulo / Aula
                  </label>
                  <input
                    type="text"
                    required
                    value={modulo}
                    onChange={(e) => setModulo(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Título do Material
                </label>
                <input
                  type="text"
                  required
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ex: Apostila de Fórmulas Financeiras"
                  className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Link de Compartilhamento do Google Drive
                </label>
                <input
                  type="url"
                  required
                  value={driveUrl}
                  onChange={(e) => setDriveUrl(e.target.value)}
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
                  {saving ? 'Publicando...' : 'Publicar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {previewMaterial ? (
        <DrivePreviewModal
          title={previewMaterial.titulo}
          modulo={previewMaterial.modulo}
          driveUrl={previewMaterial.driveUrl}
          onClose={() => setPreviewMaterial(null)}
        />
      ) : null}
    </div>
  );
}
