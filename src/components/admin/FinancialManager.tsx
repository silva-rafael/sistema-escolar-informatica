import { FormEvent, useState } from 'react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { CheckCircle2, MessageCircle, Plus, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { SchoolDataState } from '../../hooks/useSchoolData';
import { Payment, PaymentStatus } from '../../types/school';
import {
  buildWhatsAppUrl,
  formatBRL,
  interpolateTemplate,
  makeSafeId,
} from '../../utils/integrations';

interface FinancialManagerProps {
  schoolData: SchoolDataState;
}

export function FinancialManager({ schoolData }: FinancialManagerProps) {
  const [filter, setFilter] = useState<'all' | PaymentStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [enrollmentId, setEnrollmentId] = useState('');
  const [referenciaMes, setReferenciaMes] = useState('12/2026');
  const [vencimentoData, setVencimentoData] = useState('10/12/2026');
  const [valor, setValor] = useState('240');
  const [status, setStatus] = useState<PaymentStatus>('pendente');
  const [saving, setSaving] = useState(false);

  const openNewPayment = () => {
    const firstEnr = schoolData.enrollments[0];
    setEnrollmentId(firstEnr?.id ?? '');
    setValor(String(firstEnr?.valorMensalidade ?? 240));
    setStatus('pendente');
    setModalOpen(true);
  };

  const handleCreatePayment = async (e: FormEvent) => {
    e.preventDefault();
    const enr = schoolData.enrollments.find((item) => item.id === enrollmentId);
    if (!enr) return;

    setSaving(true);
    const id = makeSafeId('pay');
    try {
      await setDoc(doc(db, 'payments', id), {
        enrollmentId: enr.id,
        studentId: enr.studentId,
        studentEmail: enr.studentEmail,
        studentName: enr.studentName,
        referenciaMes: referenciaMes.trim().slice(0, 20),
        vencimentoData: vencimentoData.trim().slice(0, 20),
        valor: Math.max(0, Number(valor) || 0),
        status,
        pagoEm: status === 'pago' ? new Date().toLocaleDateString('pt-BR') : '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setModalOpen(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `payments/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async (payment: Payment, nextStatus: PaymentStatus) => {
    try {
      await updateDoc(doc(db, 'payments', payment.id), {
        status: nextStatus,
        pagoEm:
          nextStatus === 'pago' ? new Date().toLocaleDateString('pt-BR') : '',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `payments/${payment.id}`);
    }
  };

  const filtered = schoolData.payments.filter(
    (p) => filter === 'all' || p.status === filter
  );

  const totalPaid = schoolData.payments
    .filter((p) => p.status === 'pago')
    .reduce((acc, p) => acc + p.valor, 0);
  const totalOpen = schoolData.payments
    .filter((p) => p.status !== 'pago')
    .reduce((acc, p) => acc + p.valor, 0);

  const billingTemplate =
    schoolData.whatsappTemplates.find((t) => t.categoria === 'mensalidade')?.mensagem ??
    'Olá, {nome}! Lembrete cordial da mensalidade de {curso} ({valor}), com vencimento em {vencimento}.';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#0A1D37]">
            Controle Financeiro
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Gerencie mensalidades por aluno/mês, dê baixa rápida e envie lembretes via WhatsApp Web.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewPayment}
          disabled={schoolData.enrollments.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Lançar Mensalidade</span>
        </button>
      </div>

      {/* Financial Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#475569]">Total Recebido</p>
          <p className="text-2xl font-semibold text-emerald-700 font-mono tabular-nums mt-1">
            {formatBRL(totalPaid)}
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#475569]">Total em Aberto</p>
          <p className="text-2xl font-semibold text-[#9B7E32] font-mono tabular-nums mt-1">
            {formatBRL(totalOpen)}
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#475569]">Filtrar Situação</p>
            <div className="flex items-center gap-1 mt-2">
              {(['all', 'pago', 'pendente', 'atrasado'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                    filter === tab
                      ? 'bg-[#0A1D37] text-white'
                      : 'bg-[#F8FAFC] text-[#475569] hover:text-[#0A1D37]'
                  }`}
                >
                  {tab === 'all' ? 'Todos' : tab}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#475569]">
            Nenhuma mensalidade encontrada neste filtro.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                  <th className="py-3.5 px-5">Aluno</th>
                  <th className="py-3.5 px-5">Referência</th>
                  <th className="py-3.5 px-5">Vencimento</th>
                  <th className="py-3.5 px-5">Valor</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {filtered.map((pay) => {
                  const student = schoolData.students.find((s) => s.id === pay.studentId);
                  const enr = schoolData.enrollments.find((e) => e.id === pay.enrollmentId);
                  const course = schoolData.courses.find((c) => c.id === enr?.courseId);
                  const msg = interpolateTemplate(billingTemplate, {
                    nome: pay.studentName,
                    curso: course?.titulo || 'Informática',
                    valor: formatBRL(pay.valor),
                    vencimento: pay.vencimentoData,
                  });

                  return (
                    <tr key={pay.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-[#0A1D37]">{pay.studentName}</p>
                        <p className="text-xs text-[#475569]">{course?.titulo || 'Curso'}</p>
                      </td>
                      <td className="py-3.5 px-5 text-xs text-[#0A1D37] tabular-nums">
                        {pay.referenciaMes}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-[#475569] tabular-nums">
                        {pay.vencimentoData}
                        {pay.pagoEm ? (
                          <span className="block text-[11px] text-emerald-700">
                            Pago em {pay.pagoEm}
                          </span>
                        ) : null}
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
                        </span>
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center justify-end gap-2">
                          {pay.status !== 'pago' ? (
                            <>
                              <a
                                href={buildWhatsAppUrl(student?.whatsapp || '', msg)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#E6ECF5] text-[#0A1D37] text-xs font-semibold rounded-lg hover:bg-[#0A1D37] hover:text-white transition-colors whitespace-nowrap"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>Cobrar</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => void handleUpdateStatus(pay, 'pago')}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E] transition-colors whitespace-nowrap cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#9B7E32]" />
                                <span>Dar Baixa</span>
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleUpdateStatus(pay, 'pendente')}
                              className="text-xs font-medium text-[#475569] hover:text-[#0A1D37] cursor-pointer"
                            >
                              Reabrir
                            </button>
                          )}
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

      {/* Modal New Payment */}
      {modalOpen ? (
        <div
          role="dialog"
          aria-label="Lançar mensalidade"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1D37]/40"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] mb-4">
              <h3 className="font-serif text-lg font-semibold text-[#0A1D37]">
                Lançar Nova Mensalidade
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#475569] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreatePayment} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Aluno / Matrícula
                </label>
                <select
                  required
                  value={enrollmentId}
                  onChange={(e) => {
                    setEnrollmentId(e.target.value);
                    const enr = schoolData.enrollments.find(
                      (item) => item.id === e.target.value
                    );
                    if (enr) setValor(String(enr.valorMensalidade));
                  }}
                  className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white"
                >
                  {schoolData.enrollments.map((enr) => (
                    <option key={enr.id} value={enr.id}>
                      {enr.studentName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Mês de Referência
                  </label>
                  <input
                    type="text"
                    required
                    value={referenciaMes}
                    onChange={(e) => setReferenciaMes(e.target.value)}
                    placeholder="12/2026"
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Vencimento
                  </label>
                  <input
                    type="text"
                    required
                    value={vencimentoData}
                    onChange={(e) => setVencimentoData(e.target.value)}
                    placeholder="10/12/2026"
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Valor (R$)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={valor}
                    onChange={(e) => setValor(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Status Inicial
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as PaymentStatus)}
                    className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white"
                  >
                    <option value="pendente">Pendente</option>
                    <option value="pago">Pago</option>
                    <option value="atrasado">Atrasado</option>
                  </select>
                </div>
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
                  {saving ? 'Salvando...' : 'Salvar Lançamento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
