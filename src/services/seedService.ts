import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

async function createIfMissing(
  collectionName: string,
  docId: string,
  data: Record<string, unknown>
): Promise<void> {
  const ref = doc(db, collectionName, docId);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return;
    }
  } catch {
    // If document doesn't exist yet and rules check resource.data on get, proceed to create
  }

  try {
    const now = serverTimestamp();
    await setDoc(ref, {
      ...data,
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${collectionName}/${docId}`);
  }
}

/**
 * Popula dados iniciais realistas de demonstração em etapas sequenciais por dependência.
 * Executado apenas por ação explícita do administrador.
 */
export async function seedInitialSchoolData(): Promise<void> {
  // Etapa 1: Entidades raiz (Cursos, Alunos e Templates WhatsApp)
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

  await Promise.all([
    ...courses.map(({ id, ...data }) => createIfMissing('courses', id, data)),
    ...students.map(({ id, ...data }) => createIfMissing('students', id, data)),
    ...templates.map(({ id, ...data }) =>
      createIfMissing('whatsappTemplates', id, data)
    ),
  ]);

  // Etapa 2: Turmas e Materiais (dependem de courses)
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

  const materials = [
    {
      id: 'mat_word_guia',
      courseId: 'course_info_basica',
      classId: 'class_info_noturno',
      modulo: 'Módulo 02 · Processadores de Texto',
      titulo: 'Apostila Completa: Formatação ABNT e Sumário Automático',
      tipo: 'apostila',
      driveUrl:
        'https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view',
      visivel: true,
    },
    {
      id: 'mat_excel_planilha',
      courseId: 'course_excel_pro',
      classId: 'class_excel_sabado',
      modulo: 'Módulo 03 · Análise de Dados',
      titulo: 'Planilha Prática: Controle de Fluxo de Caixa com PROCX',
      tipo: 'planilha',
      driveUrl:
        'https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit',
      visivel: true,
    },
    {
      id: 'mat_python_exercicios',
      courseId: 'course_dev_python',
      classId: 'class_python_terca',
      modulo: 'Módulo 01 · Fundamentos',
      titulo: 'Caderno de Exercícios: Estruturas Condicionais e Loops',
      tipo: 'exercicio',
      driveUrl:
        'https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view',
      visivel: true,
    },
  ];

  await Promise.all([
    ...classes.map(({ id, ...data }) => createIfMissing('classes', id, data)),
    ...materials.map(({ id, ...data }) => createIfMissing('materials', id, data)),
  ]);

  // Etapa 3: Matrículas (dependem de students, classes e courses)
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

  await Promise.all(
    enrollments.map(({ id, ...data }) => createIfMissing('enrollments', id, data))
  );

  // Etapa 4: Mensalidades (dependem de enrollments e students)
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

  await Promise.all(
    payments.map(({ id, ...data }) => createIfMissing('payments', id, data))
  );
}
