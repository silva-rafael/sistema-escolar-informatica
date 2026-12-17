export function sanitizeExternalUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '#';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Fallback for plain domain strings without scheme
    if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(trimmed)) {
      return `https://${trimmed}`;
    }
  }
  return '#';
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) {
    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  }
  const normalized =
    digits.startsWith('55') && digits.length >= 12 ? digits : `55${digits}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export interface TemplateVariables {
  nome?: string;
  curso?: string;
  turma?: string;
  link_meet?: string;
  valor?: string;
  vencimento?: string;
}

export function interpolateTemplate(template: string, vars: TemplateVariables): string {
  return template
    .replaceAll('{nome}', vars.nome ?? 'Aluno(a)')
    .replaceAll('{curso}', vars.curso ?? 'seu curso')
    .replaceAll('{turma}', vars.turma ?? 'sua turma')
    .replaceAll('{link_meet}', vars.link_meet ?? 'https://meet.google.com')
    .replaceAll('{valor}', vars.valor ?? 'R$ 0,00')
    .replaceAll('{vencimento}', vars.vencimento ?? '10');
}

export interface DrivePreviewInfo {
  canEmbed: boolean;
  embedUrl: string;
  externalUrl: string;
}

export function getDrivePreviewInfo(rawUrl: string): DrivePreviewInfo {
  const externalUrl = sanitizeExternalUrl(rawUrl);
  if (externalUrl === '#') {
    return { canEmbed: false, embedUrl: '', externalUrl: '#' };
  }

  // Google Drive file link: https://drive.google.com/file/d/<ID>/view...
  const fileMatch = externalUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch?.[1]) {
    return {
      canEmbed: true,
      embedUrl: `https://drive.google.com/file/d/${fileMatch[1]}/preview`,
      externalUrl,
    };
  }

  // Google Docs / Sheets / Slides
  const docsMatch = externalUrl.match(
    /docs\.google\.com\/(document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]+)/
  );
  if (docsMatch?.[1] && docsMatch?.[2]) {
    return {
      canEmbed: true,
      embedUrl: `https://docs.google.com/${docsMatch[1]}/d/${docsMatch[2]}/preview`,
      externalUrl,
    };
  }

  // Google Drive folder link
  const folderMatch = externalUrl.match(/drive\.google\.com\/drive\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch?.[1]) {
    return {
      canEmbed: true,
      embedUrl: `https://drive.google.com/embeddedfolderview?id=${folderMatch[1]}#list`,
      externalUrl,
    };
  }

  return { canEmbed: false, embedUrl: '', externalUrl };
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatMeetCountdown(isoDateTime?: string): {
  label: string;
  isImminent: boolean;
} {
  if (!isoDateTime) {
    return { label: 'Horário regular da turma', isImminent: false };
  }
  const target = new Date(isoDateTime);
  if (Number.isNaN(target.getTime())) {
    return { label: isoDateTime, isImminent: false };
  }
  const diffMs = target.getTime() - Date.now();
  const diffMinutes = Math.round(diffMs / 60000);

  if (diffMinutes >= -90 && diffMinutes <= 30) {
    return {
      label: diffMinutes <= 0 ? 'Aula em andamento agora' : `Começa em ${diffMinutes} min`,
      isImminent: true,
    };
  }

  if (diffMinutes > 30 && diffMinutes < 1440) {
    const hours = Math.floor(diffMinutes / 60);
    const mins = diffMinutes % 60;
    return {
      label: `Hoje em ${hours}h${mins > 0 ? ` ${mins}min` : ''}`,
      isImminent: hours <= 2,
    };
  }

  return {
    label: target.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }),
    isImminent: false,
  };
}

export function makeSafeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${random}`;
}
