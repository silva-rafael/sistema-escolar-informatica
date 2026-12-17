import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

/**
 * Popula dados iniciais realistas de demonstração em lote atômico (idempotente).
 * Executado apenas por ação explícita do administrador.
 */
export async function seedInitialSchoolData(): Promise<void> {
  const batch = writeBatch(db);
  const now = serverTimestamp();

  // 1. Cursos
  const courses = [
    {
      id: 'course_info_basica',
      titulo: 'Informática Essencial & Windows 11',
      descricao:
        'Domínio prático de sistema operacional, organização de arquivos na nuvem, Word corporativo e produtividade digital.',
      cargaHoraria: 40,
      driveFolderUrl: 'https://drive.google.com/drive/folders/1AsherTeckInfoBasicaDemo',
      ativo: true,
    },
    {
      id: 'course_excel_pro',
      titulo: 'Excel Avançado & Dashboards',
      descricao:
        'PROCV, PROCX, tabelas dinâmicas, fórmulas financeiras, automação de relatórios e painéis executivos.',
      cargaHoraria: 36,
      driveFolderUrl: 'https://drive.google.com/drive/folders/1AsherTeckExcelProDemo',
      ativo: true,
    },
    {
      id: 'course_dev_python',
      titulo: 'Lógica de Programação & Python',
      descricao:
        'Fundamentos de algoritmos, estruturas de dados, automação de tarefas e desenvolvimento de projetos reais.',
      cargaHoraria: 60,
      driveFolderUrl: 'https://drive.google.com/drive/folders/1AsherTeckPythonDemo',
      ativo: true,
    },
  ];

  for (const c of courses) {
    batch.set(doc(db, 'courses', c.id), {
      titulo: c.titulo,
      descricao: c.descricao,
      cargaHoraria: c.cargaHoraria,
      driveFolderUrl: c.driveFolderUrl,
      ativo: c.ativo,
      createdAt: now,
      updatedAt: now,
    });
  }

  // 2. Turmas com Google Meet
  const nextSession = new Date(Date.now() + 45 * 60 * 1000).toISOString();
  const tomorrowSession = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const classes = [
    {
      id: 'class_info_noturno',
      courseId: 'course_info_basica',
      nomeTurma: 'Turma A — Noturno',
      horario: '19:00 - 21:00',
      diasSemana: 'Segunda e Quarta',
      meetUrl: 'https://meet.google.com/abc-defg-hij',
      proximaAulaTitulo: 'Edição Profissional de Documentos no Word',
      proximaAulaInicio: nextSession,
      status: 'em_andamento',
    },
    {
      id: 'class_excel_sabado',
      courseId: 'course_excel_pro',
      nomeTurma: 'Turma B — Executiva',
      horario: '09:00 - 12:00',
      diasSemana: 'Sábados',
      meetUrl: 'https://meet.google.com/klm-nopq-rst',
      proximaAulaTitulo: 'Construção de Dashboards com Tabela Dinâmica',
      proximaAulaInicio: tomorrowSession,
      status: 'em_andamento',
    },
    {
      id: 'class_python_terca',
      courseId: 'course_dev_python',
      nomeTurma: 'Turma C — Programação',
      horario: '19:30 - 21:30',
      diasSemana: 'Terça e Quinta',
      meetUrl: 'https://meet.google.com/uvw-xyza-bcd',
      proximaAulaTitulo: 'Laços de Repetição e Listas em Python',
      proximaAulaInicio: tomorrowSession,
      status: 'em_andamento',
    },
  ];

  for (const cls of classes) {
    batch.set(doc(db, 'classes', cls.id), {
      courseId: cls.courseId,
      nomeTurma: cls.nomeTurma,
      horario: cls.horario,
      diasSemana: cls.diasSemana,
      meetUrl: cls.meetUrl,
      proximaAulaTitulo: cls.proximaAulaTitulo,
      proximaAulaInicio: cls.proximaAulaInicio,
      status: cls.status,
      createdAt: now,
      updatedAt: now,
    });
  }

  // 3. Alunos
  const students = [
    {
      id: 'stu_mariana',
      nome: 'Mariana Costa Almeida',
      email: 'mariana.almeida@gmail.com',
      whatsapp: '11987654321',
      status: 'ativo',
      observacoes: 'Aluna dedicada; foco em recolocação administrativa.',
    },
    {
      id: 'stu_lucas',
      nome: 'Lucas Henrique Ferreira',
      email: 'lucas.ferreira@gmail.com',
      whatsapp: '11991234567',
      status: 'ativo',
      observacoes: 'Interesse em automação de planilhas financeiras.',
    },
    {
      id: 'stu_beatriz',
      nome: 'Beatriz Oliveira Santos',
      email: 'beatriz.santos@gmail.com',
      whatsapp: '21982345678',
      status: 'ativo',
      observacoes: 'Primeira experiência com lógica de programação.',
    },
  ];

  for (const s of students) {
    batch.set(doc(db, 'students', s.id), {
      nome: s.nome,
      email: s.email,
      whatsapp: s.whatsapp,
      status: s.status,
      observacoes: s.observacoes,
      createdAt: now,
      updatedAt: now,
    });
  }

  // 4. Matrículas
  const enrollments = [
    {
      id: 'enr_mariana_info',
      studentId: 'stu_mariana',
      studentEmail: 'mariana.almeida@gmail.com',
      studentName: 'Mariana Costa Almeida',
      classId: 'class_info_noturno',
      courseId: 'course_info_basica',
      status: 'ativo',
      valorMensalidade: 220,
      diaVencimento: 10,
      progressoPercentual: 65,
    },
    {
      id: 'enr_lucas_excel',
      studentId: 'stu_lucas',
      studentEmail: 'lucas.ferreira@gmail.com',
      studentName: 'Lucas Henrique Ferreira',
      classId: 'class_excel_sabado',
      courseId: 'course_excel_pro',
      status: 'ativo',
      valorMensalidade: 280,
      diaVencimento: 10,
      progressoPercentual: 48,
    },
    {
      id: 'enr_beatriz_python',
      studentId: 'stu_beatriz',
      studentEmail: 'beatriz.santos@gmail.com',
      studentName: 'Beatriz Oliveira Santos',
      classId: 'class_python_terca',
      courseId: 'course_dev_python',
      status: 'ativo',
      valorMensalidade: 320,
      diaVencimento: 15,
      progressoPercentual: 30,
    },
  ];

  for (const enr of enrollments) {
    batch.set(doc(db, 'enrollments', enr.id), {
      ...enr,
      createdAt: now,
      updatedAt: now,
    });
  }

  // 5. Materiais no Google Drive
  const materials = [
    {
      id: 'mat_word_guia',
      courseId: 'course_info_basica',
      classId: 'class_info_noturno',
      modulo: 'Módulo 02 · Processadores de Texto',
      titulo: 'Apostila Completa: Formatação ABNT e Sumário Automático',
      tipo: 'apostila',
      driveUrl: 'https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view',
      visivel: true,
    },
    {
      id: 'mat_excel_planilha',
      courseId: 'course_excel_pro',
      classId: 'class_excel_sabado',
      modulo: 'Módulo 03 · Análise de Dados',
      titulo: 'Planilha Prática: Controle de Fluxo de Caixa com PROCX',
      tipo: 'planilha',
      driveUrl: 'https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit',
      visivel: true,
    },
    {
      id: 'mat_python_exercicios',
      courseId: 'course_dev_python',
      classId: 'class_python_terca',
      modulo: 'Módulo 01 · Fundamentos',
      titulo: 'Caderno de Exercícios: Estruturas Condicionais e Loops',
      tipo: 'exercicio',
      driveUrl: 'https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view',
      visivel: true,
    },
  ];

  for (const mat of materials) {
    batch.set(doc(db, 'materials', mat.id), {
      ...mat,
      createdAt: now,
      updatedAt: now,
    });
  }

  // 6. Mensalidades
  const payments = [
    {
      id: 'pay_mariana_atual',
      enrollmentId: 'enr_mariana_info',
      studentId: 'stu_mariana',
      studentEmail: 'mariana.almeida@gmail.com',
      studentName: 'Mariana Costa Almeida',
      referenciaMes: '12/2026',
      vencimentoData: '10/12/2026',
      valor: 220,
      status: 'pago',
      pagoEm: '09/12/2026',
    },
    {
      id: 'pay_lucas_atual',
      enrollmentId: 'enr_lucas_excel',
      studentId: 'stu_lucas',
      studentEmail: 'lucas.ferreira@gmail.com',
      studentName: 'Lucas Henrique Ferreira',
      referenciaMes: '12/2026',
      vencimentoData: '10/12/2026',
      valor: 280,
      status: 'atrasado',
      pagoEm: '',
    },
    {
      id: 'pay_beatriz_atual',
      enrollmentId: 'enr_beatriz_python',
      studentId: 'stu_beatriz',
      studentEmail: 'beatriz.santos@gmail.com',
      studentName: 'Beatriz Oliveira Santos',
      referenciaMes: '12/2026',
      vencimentoData: '15/12/2026',
      valor: 320,
      status: 'pendente',
      pagoEm: '',
    },
  ];

  for (const pay of payments) {
    batch.set(doc(db, 'payments', pay.id), {
      ...pay,
      createdAt: now,
      updatedAt: now,
    });
  }

  // 7. Templates de WhatsApp Web
  const templates = [
    {
      id: 'tpl_aula_ao_vivo',
      titulo: 'Lembrete de Aula Ao Vivo (Meet)',
      categoria: 'aula_ao_vivo',
      mensagem:
        'Olá, {nome}! Tudo bem? Passando para lembrar que nossa aula ao vivo de {curso} ({turma}) começa em breve. Acesse a sala pelo Google Meet: {link_meet}',
    },
    {
      id: 'tpl_novo_material',
      titulo: 'Aviso de Novo Material no Drive',
      categoria: 'material_drive',
      mensagem:
        'Olá, {nome}! Acabamos de publicar um novo material de {curso} na biblioteca do Portal do Aluno (Google Drive). Bons estudos!',
    },
    {
      id: 'tpl_mensalidade',
      titulo: 'Lembrete Amigável de Mensalidade',
      categoria: 'mensalidade',
      mensagem:
        'Olá, {nome}! Lembrete cordial sobre a mensalidade do curso {curso} no valor de {valor}, com vencimento em {vencimento}. Qualquer dúvida estamos à disposição!',
    },
    {
      id: 'tpl_boas_vindas',
      titulo: 'Boas-Vindas à Asher Teck',
      categoria: 'boas_vindas',
      mensagem:
        'Seja muito bem-vindo(a), {nome}! Sua matrícula em {curso} ({turma}) na Asher Teck está confirmada. Acesse o Portal do Aluno com seu e-mail Google para conferir materiais e o link da aula: {link_meet}',
    },
  ];

  for (const tpl of templates) {
    batch.set(doc(db, 'whatsappTemplates', tpl.id), {
      ...tpl,
      createdAt: now,
      updatedAt: now,
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed_initial_data');
  }
}
