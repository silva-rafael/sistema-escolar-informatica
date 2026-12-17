import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Bot, Send, Sparkles, Trash2, X } from 'lucide-react';
import { SchoolDataState } from '../hooks/useSchoolData';
import { UserProfile } from '../types/school';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
}

interface AiAssistantWidgetProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  effectiveMode: 'admin' | 'student';
  schoolData: SchoolDataState;
}

const ADMIN_PROMPTS = [
  'Redija um aviso cordial para WhatsApp lembrando da aula ao vivo de hoje com {nome}, {curso} e {link_meet}.',
  'Crie um plano de aula de 90 minutos para Excel Avançado sobre Tabela Dinâmica e PROCX.',
  'Monte 5 exercícios práticos rápidos de Informática Básica sobre organização de pastas e nuvem.',
  'Resuma a situação atual das turmas e mensalidades pendentes da escola.',
];

const STUDENT_PROMPTS = [
  'Quais são os horários das minhas aulas e como acesso o Google Meet?',
  'Como faço para visualizar as apostilas no Google Drive?',
  'Me explique de forma simples como usar a função PROCV no Excel.',
  'Qual a diferença entre atalhos Ctrl+C, Ctrl+X e Ctrl+Shift+V no Windows?',
];

export function AiAssistantWidget({
  isOpen,
  onClose,
  userProfile,
  effectiveMode,
  schoolData,
}: AiAssistantWidgetProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  const quickPrompts = effectiveMode === 'admin' ? ADMIN_PROMPTS : STUDENT_PROMPTS;

  const contextSummary = useMemo(() => {
    if (effectiveMode === 'admin') {
      const activeStudents = schoolData.students.filter((s) => s.status === 'ativo').length;
      const activeClasses = schoolData.classes.filter((c) => c.status === 'em_andamento');
      const pendingPayments = schoolData.payments.filter((p) => p.status !== 'pago');
      const coursesText = schoolData.courses
        .map((c) => `- ${c.titulo} (${c.cargaHoraria}h)`)
        .join('\n');
      const classesText = activeClasses
        .map((c) => `- ${c.nomeTurma}: ${c.diasSemana} (${c.horario}) | Meet: ${c.meetUrl}`)
        .join('\n');

      return [
        `Total de alunos cadastrados: ${schoolData.students.length} (ativos: ${activeStudents})`,
        `Total de cursos: ${schoolData.courses.length}`,
        `Turmas em andamento (${activeClasses.length}):\n${classesText || 'Nenhuma turma cadastrada'}`,
        `Cursos cadastrados:\n${coursesText || 'Nenhum curso cadastrado'}`,
        `Mensalidades pendentes/atrasadas: ${pendingPayments.length}`,
      ].join('\n\n');
    }

    const myEnrollments = schoolData.enrollments;
    const myCoursesText = myEnrollments
      .map((enr) => {
        const course = schoolData.courses.find((c) => c.id === enr.courseId);
        const cls = schoolData.classes.find((c) => c.id === enr.classId);
        return `- Curso: ${course?.titulo || enr.courseId} | Turma: ${cls?.nomeTurma || enr.classId} | Horário: ${cls?.diasSemana || ''} ${cls?.horario || ''} | Meet: ${cls?.meetUrl || 'N/D'} | Progresso: ${enr.progressoPercentual}%`;
      })
      .join('\n');

    const materialsText = schoolData.materials
      .slice(0, 12)
      .map((m) => `- [${m.tipo}] ${m.titulo} (${m.modulo}) -> ${m.driveUrl}`)
      .join('\n');

    const schoolContact = [
      `Escola: ${schoolData.schoolSettings.nomeEscola}`,
      schoolData.schoolSettings.telefone
        ? `Telefone/WhatsApp: ${schoolData.schoolSettings.telefone}`
        : '',
      schoolData.schoolSettings.email ? `E-mail: ${schoolData.schoolSettings.email}` : '',
      schoolData.schoolSettings.horarioAtendimento
        ? `Horário de atendimento: ${schoolData.schoolSettings.horarioAtendimento}`
        : '',
      schoolData.schoolSettings.endereco
        ? `Endereço: ${schoolData.schoolSettings.endereco}`
        : '',
    ]
      .filter(Boolean)
      .join(' | ');

    return [
      `Informações da escola: ${schoolContact}`,
      `Matrículas do aluno:\n${myCoursesText || 'Nenhuma matrícula vinculada ainda.'}`,
      `Materiais disponíveis no Drive:\n${materialsText || 'Nenhum material publicado ainda.'}`,
    ].join('\n\n');
  }, [effectiveMode, schoolData]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || isSending) return;

    setErrorMsg(null);
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      sender: 'user',
      text: clean,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsSending(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          history: messages.slice(-6).map((m) => ({
            sender: m.sender,
            text: m.text,
          })),
          role: effectiveMode,
          userName: userProfile.nome,
          schoolName: schoolData.schoolSettings.nomeEscola,
          contextSummary,
        }),
      });

      const rawText = await response.text();
      let payload: { reply?: string; error?: string } = {};
      if (rawText) {
        try {
          payload = JSON.parse(rawText) as { reply?: string; error?: string };
        } catch {
          payload = {};
        }
      }

      if (!response.ok || !payload.reply) {
        if (payload.error) {
          throw new Error(payload.error);
        }
        if (response.status === 404 || response.status === 405 || !rawText.trim()) {
          throw new Error(
            'O endpoint da IA (/api/ai/chat) não está ativo nesta hospedagem. No Cloudflare Pages, conecte o repositório completo (com a pasta functions) e defina a variável GEMINI_API_KEY.'
          );
        }
        throw new Error(`Falha ao obter resposta do assistente (HTTP ${response.status}).`);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          sender: 'assistant',
          text: payload.reply!,
        },
      ]);
    } catch (error: unknown) {
      const errText =
        error instanceof Error ? error.message : 'Erro inesperado ao consultar a IA.';
      setErrorMsg(errText);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-label={`Atendimento Inteligente ${schoolData.schoolSettings.nomeEscola}`}
      className="fixed inset-0 z-50 flex justify-end bg-[#0A1D37]/30 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-lg bg-white h-full border-l border-[#E2E8F0] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#0A1D37] text-white flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5 text-[#9B7E32]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-lg font-semibold text-[#0A1D37] truncate">
                {effectiveMode === 'admin'
                  ? 'Assistente Pedagógico IA'
                  : 'Secretaria & Monitoria 24h'}
              </h2>
              <p className="text-xs text-[#475569] truncate">
                {effectiveMode === 'admin'
                  ? 'Planos de aula, avisos WhatsApp e análises'
                  : 'Dúvidas de informática, horários e materiais'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setErrorMsg(null);
                }}
                title="Limpar conversa"
                aria-label="Limpar conversa"
                className="p-2 text-[#475569] hover:text-[#0A1D37] hover:bg-[#F8FAFC] rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar assistente"
              className="p-2 text-[#475569] hover:text-[#0A1D37] hover:bg-[#F8FAFC] rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#F8FAFC]">
          {messages.length === 0 ? (
            <div className="space-y-6">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
                <div className="flex items-center gap-2 text-[#9B7E32] text-xs font-semibold mb-2">
                  <Sparkles className="w-4 h-4" />
                  <span>Atendimento Contextualizado</span>
                </div>
                <p className="text-sm text-[#475569] leading-relaxed">
                  {effectiveMode === 'admin'
                    ? `Olá, ${userProfile.nome}. Posso ajudar a redigir mensagens para o WhatsApp, estruturar planos de aula, elaborar exercícios ou resumir dados das turmas.`
                    : `Olá, ${userProfile.nome}! Sou a monitoria 24h da ${schoolData.schoolSettings.nomeEscola}. Pergunte sobre horários, links do Meet, materiais no Drive ou tire dúvidas de Word, Excel, Windows e Lógica.`}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#475569]">
                  Sugestões rápidas
                </p>
                <div className="grid gap-2">
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="text-left p-3.5 bg-white border border-[#E2E8F0] rounded-lg text-xs text-[#0A1D37] hover:bg-[#E6ECF5] transition-colors leading-relaxed cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.sender === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.sender === 'user'
                      ? 'bg-[#0A1D37] text-white'
                      : 'bg-white border border-[#E2E8F0] text-[#0A1D37]'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))
          )}

          {isSending ? (
            <div className="flex justify-start">
              <div className="bg-white border border-[#E2E8F0] rounded-xl px-4 py-3 text-xs text-[#475569]">
                Elaborando resposta...
              </div>
            </div>
          ) : null}

          {errorMsg ? (
            <div
              role="alert"
              className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800"
            >
              {errorMsg}
            </div>
          ) : null}

          <div ref={listEndRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="p-4 bg-white border-t border-[#E2E8F0] flex items-end gap-2"
        >
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage(input);
              }
            }}
            placeholder={
              effectiveMode === 'admin'
                ? 'Peça um plano de aula, aviso para WhatsApp ou exercício...'
                : 'Pergunte sobre aulas, Drive ou dúvidas de informática...'
            }
            className="flex-1 resize-none rounded-lg border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0A1D37] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0A1D37]"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            aria-label="Enviar mensagem"
            className="px-4 py-3 bg-[#0A1D37] text-white rounded-lg hover:bg-[#132C4E] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
