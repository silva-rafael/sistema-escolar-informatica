import { GoogleGenAI } from '@google/genai';

interface ChatHistoryItem {
  sender: 'user' | 'assistant';
  text: string;
}

interface AiChatRequestBody {
  message?: string;
  history?: ChatHistoryItem[];
  role?: 'admin' | 'student';
  userName?: string;
  schoolName?: string;
  contextSummary?: string;
}

interface CloudflarePagesContext {
  request: Request;
  env: {
    GEMINI_API_KEY?: string;
  };
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

function buildSystemInstruction(
  role: 'admin' | 'student',
  userName: string,
  schoolName: string,
  contextSummary: string
): string {
  const safeContext = contextSummary.slice(0, 4000);
  const safeSchool = schoolName.slice(0, 100) || 'Asher Teck';

  if (role === 'admin') {
    return [
      `Você é o Assistente de Gestão Pedagógica e Administrativa da ${safeSchool} (Escola de Informática).`,
      `Você está auxiliando o administrador/professor ${userName}.`,
      'Suas especialidades:',
      '1. Redigir comunicados claros, cordiais e prontos para envio no WhatsApp Web (suportando variáveis como {nome}, {curso}, {link_meet}, {valor}, {vencimento} quando solicitado).',
      '2. Criar planos de aula estruturados, roteiros práticos e exercícios rápidos de Informática Básica, Windows, Word, Excel Avançado, Lógica de Programação e Manutenção de Computadores.',
      '3. Resumir indicadores de turmas, frequência e pendências financeiras com objetividade.',
      'Responda sempre em português do Brasil, com tom profissional, conciso e elegante.',
      safeContext ? `\nContexto atual da escola:\n${safeContext}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `Você é a Secretaria 24h e Monitor de Informática da ${safeSchool}.`,
    `Você está atendendo o(a) aluno(a) ${userName}.`,
    'Suas responsabilidades:',
    '1. Esclarecer dúvidas sobre horários de aula, acesso aos links do Google Meet, materiais no Google Drive e organização dos estudos com base estritamente no contexto fornecido.',
    '2. Atuar como monitor didático de informática (Windows, Word, Excel, fórmulas, atalhos, lógica de programação e fundamentos de hardware), explicando passo a passo com exemplos práticos.',
    '3. Se uma informação específica da conta do aluno não estiver no contexto, oriente-o gentilmente a falar com a secretaria pelo WhatsApp ou verificar a aba correspondente no portal.',
    'Responda sempre em português do Brasil, de maneira acolhedora, clara e objetiva.',
    safeContext ? `\nDados do aluno e cursos matriculados:\n${safeContext}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export async function onRequestPost(context: CloudflarePagesContext): Promise<Response> {
  try {
    const apiKey = context.env?.GEMINI_API_KEY;
    if (!apiKey) {
      return jsonResponse(
        {
          error:
            'Chave GEMINI_API_KEY não configurada no Cloudflare Pages. Adicione-a em Settings > Environment variables e faça um novo deploy.',
        },
        503
      );
    }

    let body: AiChatRequestBody = {};
    try {
      body = (await context.request.json()) as AiChatRequestBody;
    } catch {
      return jsonResponse({ error: 'Corpo da requisição JSON inválido.' }, 400);
    }

    const cleanMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!cleanMessage) {
      return jsonResponse({ error: 'A mensagem não pode estar vazia.' }, 400);
    }
    if (cleanMessage.length > 2000) {
      return jsonResponse({ error: 'A mensagem excede o limite de 2000 caracteres.' }, 400);
    }

    const role: 'admin' | 'student' = body.role === 'admin' ? 'admin' : 'student';
    const userName =
      typeof body.userName === 'string' && body.userName.trim()
        ? body.userName.trim().slice(0, 80)
        : role === 'admin'
          ? 'Professor(a)'
          : 'Aluno(a)';
    const schoolName =
      typeof body.schoolName === 'string' && body.schoolName.trim()
        ? body.schoolName.trim().slice(0, 100)
        : 'Asher Teck';
    const contextSummary = typeof body.contextSummary === 'string' ? body.contextSummary : '';

    const rawHistory = Array.isArray(body.history) ? body.history.slice(-8) : [];
    const transcript = rawHistory
      .filter(
        (item): item is ChatHistoryItem =>
          Boolean(item) &&
          (item.sender === 'user' || item.sender === 'assistant') &&
          typeof item.text === 'string'
      )
      .map(
        (item) =>
          `${item.sender === 'user' ? 'Usuário' : 'Assistente'}: ${item.text.slice(0, 1200)}`
      )
      .join('\n\n');

    const inputPrompt = transcript
      ? `Histórico recente:\n${transcript}\n\nPergunta atual:\n${cleanMessage}`
      : cleanMessage;

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: inputPrompt,
      system_instruction: buildSystemInstruction(
        role,
        userName,
        schoolName,
        contextSummary
      ),
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const replyText = interaction.output_text?.trim();
    if (!replyText) {
      return jsonResponse(
        {
          error: 'O assistente não retornou uma resposta válida. Tente novamente.',
        },
        502
      );
    }

    return jsonResponse({ reply: replyText }, 200);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Erro interno ao consultar o assistente Gemini.';
    return jsonResponse(
      {
        error: `Não foi possível processar a resposta da IA: ${message}`,
      },
      500
    );
  }
}
