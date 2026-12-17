import { FormEvent, useEffect, useState } from 'react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  Building2,
  CheckCircle2,
  Globe,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Save,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { SchoolDataState } from '../../hooks/useSchoolData';
import { DEFAULT_LOGO_URL } from '../../types/school';

interface SchoolSettingsManagerProps {
  schoolData: SchoolDataState;
}

export function SchoolSettingsManager({ schoolData }: SchoolSettingsManagerProps) {
  const { schoolSettings, hasSavedSchoolSettings } = schoolData;

  const [nomeEscola, setNomeEscola] = useState(schoolSettings.nomeEscola);
  const [subtitulo, setSubtitulo] = useState(schoolSettings.subtitulo ?? '');
  const [telefone, setTelefone] = useState(schoolSettings.telefone ?? '');
  const [email, setEmail] = useState(schoolSettings.email ?? '');
  const [endereco, setEndereco] = useState(schoolSettings.endereco ?? '');
  const [cnpj, setCnpj] = useState(schoolSettings.cnpj ?? '');
  const [horarioAtendimento, setHorarioAtendimento] = useState(
    schoolSettings.horarioAtendimento ?? ''
  );
  const [siteUrl, setSiteUrl] = useState(schoolSettings.siteUrl ?? '');
  const [logoUrl, setLogoUrl] = useState(schoolSettings.logoUrl ?? DEFAULT_LOGO_URL);
  const [logoPreviewError, setLogoPreviewError] = useState(false);

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setNomeEscola(schoolSettings.nomeEscola);
    setSubtitulo(schoolSettings.subtitulo ?? '');
    setTelefone(schoolSettings.telefone ?? '');
    setEmail(schoolSettings.email ?? '');
    setEndereco(schoolSettings.endereco ?? '');
    setCnpj(schoolSettings.cnpj ?? '');
    setHorarioAtendimento(schoolSettings.horarioAtendimento ?? '');
    setSiteUrl(schoolSettings.siteUrl ?? '');
    setLogoUrl(schoolSettings.logoUrl || DEFAULT_LOGO_URL);
    setLogoPreviewError(false);
  }, [schoolSettings]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSavedNotice(null);

    const cleanName = nomeEscola.trim().slice(0, 120);
    if (cleanName.length < 2) {
      setFormError('O nome da escola precisa ter pelo menos 2 caracteres.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase().slice(0, 160);
    if (cleanEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
      setFormError('Informe um e-mail institucional válido ou deixe o campo em branco.');
      return;
    }

    setSaving(true);
    const docId = schoolSettings.id || 'school_info';
    const ref = doc(db, 'settings', docId);
    const payload = {
      nomeEscola: cleanName,
      subtitulo: subtitulo.trim().slice(0, 180),
      telefone: telefone.trim().slice(0, 30),
      email: cleanEmail,
      endereco: endereco.trim().slice(0, 240),
      cnpj: cnpj.trim().slice(0, 30),
      horarioAtendimento: horarioAtendimento.trim().slice(0, 120),
      siteUrl: siteUrl.trim().slice(0, 240),
      logoUrl: (logoUrl.trim() || DEFAULT_LOGO_URL).slice(0, 500),
      isPublic: true,
    };

    try {
      if (hasSavedSchoolSettings) {
        await updateDoc(ref, {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setSavedNotice('Informações da escola salvas e atualizadas em todo o sistema.');
    } catch (error) {
      handleFirestoreError(
        error,
        hasSavedSchoolSettings ? OperationType.UPDATE : OperationType.CREATE,
        `settings/${docId}`
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-[#E2E8F0]">
        <h1 className="font-serif text-3xl font-semibold text-[#0A1D37]">
          Dados da Escola
        </h1>
        <p className="text-sm text-[#475569] mt-1">
          Personalize o nome institucional, contatos da secretaria, endereço e logomarca
          exibidos no sistema e no Portal do Aluno.
        </p>
      </div>

      {savedNotice ? (
        <div className="p-4 bg-[#E6ECF5] border border-[#CBD5E1] rounded-lg text-xs text-[#0A1D37] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#9B7E32] shrink-0" />
          <span>{savedNotice}</span>
        </div>
      ) : null}

      {formError ? (
        <div
          role="alert"
          className="p-4 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800"
        >
          {formError}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Settings Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 space-y-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                Nome da Escola
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={nomeEscola}
                onChange={(e) => setNomeEscola(e.target.value)}
                placeholder="Asher Teck"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] focus:outline-none focus:border-[#0A1D37]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                Subtítulo / Descrição Curta
              </label>
              <input
                type="text"
                maxLength={180}
                value={subtitulo}
                onChange={(e) => setSubtitulo(e.target.value)}
                placeholder="Escola de Informática · Gestão Acadêmica & LMS"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] focus:outline-none focus:border-[#0A1D37]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                Telefone / WhatsApp da Secretaria
              </label>
              <input
                type="tel"
                maxLength={30}
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="(11) 99999-9999"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] focus:outline-none focus:border-[#0A1D37]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                E-mail Institucional
              </label>
              <input
                type="email"
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contato@asherteck.com.br"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] focus:outline-none focus:border-[#0A1D37]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                Horário de Atendimento
              </label>
              <input
                type="text"
                maxLength={120}
                value={horarioAtendimento}
                onChange={(e) => setHorarioAtendimento(e.target.value)}
                placeholder="Segunda a Sexta · 08h às 20h"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] focus:outline-none focus:border-[#0A1D37]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                CNPJ (opcional)
              </label>
              <input
                type="text"
                maxLength={30}
                value={cnpj}
                onChange={(e) => setCnpj(e.target.value)}
                placeholder="00.000.000/0001-00"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] tabular-nums focus:outline-none focus:border-[#0A1D37]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                Endereço Completo
              </label>
              <input
                type="text"
                maxLength={240}
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
                placeholder="Rua Exemplo, 120 · Centro · Cidade/UF"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] focus:outline-none focus:border-[#0A1D37]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                Site ou Rede Social
              </label>
              <input
                type="text"
                maxLength={240}
                value={siteUrl}
                onChange={(e) => setSiteUrl(e.target.value)}
                placeholder="https://asherteck.com.br"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] focus:outline-none focus:border-[#0A1D37]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                URL da Logomarca
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={500}
                  value={logoUrl}
                  onChange={(e) => {
                    setLogoUrl(e.target.value);
                    setLogoPreviewError(false);
                  }}
                  className="flex-1 px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg text-[#0A1D37] focus:outline-none focus:border-[#0A1D37]"
                />
                <button
                  type="button"
                  onClick={() => {
                    setLogoUrl(DEFAULT_LOGO_URL);
                    setLogoPreviewError(false);
                  }}
                  title="Restaurar logomarca padrão Asher Teck"
                  className="px-3 py-2 border border-[#E2E8F0] text-[#475569] hover:text-[#0A1D37] rounded-lg hover:bg-[#F8FAFC] cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4 text-[#9B7E32]" />
              <span>{saving ? 'Salvando alterações...' : 'Salvar Dados da Escola'}</span>
            </button>
          </div>
        </form>

        {/* Live Institutional Card Preview */}
        <aside className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
          <p className="text-xs font-semibold text-[#9B7E32]">
            Pré-visualização Institucional
          </p>

          <div className="flex items-center gap-3.5 pb-5 border-b border-[#E2E8F0]">
            {logoUrl && !logoPreviewError ? (
              <img
                src={logoUrl}
                alt={nomeEscola || 'Asher Teck'}
                referrerPolicy="no-referrer"
                onError={() => setLogoPreviewError(true)}
                className="w-12 h-12 rounded-xl object-cover border border-[#E2E8F0] shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-[#0A1D37] text-[#9B7E32] flex items-center justify-center font-serif font-bold text-xl shrink-0">
                {(nomeEscola || 'A').slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-serif text-xl font-semibold text-[#0A1D37] truncate">
                {nomeEscola || 'Asher Teck'}
              </h2>
              <p className="text-xs text-[#475569] truncate">
                {subtitulo || 'Escola de Informática'}
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs text-[#475569]">
            <div className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 text-[#9B7E32] shrink-0 mt-0.5" />
              <span>{telefone || 'Telefone não informado'}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#9B7E32] shrink-0 mt-0.5" />
              <span className="break-all">{email || 'E-mail não informado'}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#9B7E32] shrink-0 mt-0.5" />
              <span>{endereco || 'Endereço não informado'}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Building2 className="w-4 h-4 text-[#9B7E32] shrink-0 mt-0.5" />
              <span>
                {horarioAtendimento || 'Horário de atendimento não informado'}
                {cnpj ? ` · CNPJ ${cnpj}` : ''}
              </span>
            </div>
            {siteUrl ? (
              <div className="flex items-start gap-2.5">
                <Globe className="w-4 h-4 text-[#9B7E32] shrink-0 mt-0.5" />
                <span className="break-all">{siteUrl}</span>
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
