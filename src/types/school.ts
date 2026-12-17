import { Timestamp } from 'firebase/firestore';

export type UserRole = 'admin' | 'student';
export type StudentStatus = 'ativo' | 'inativo' | 'trancado';
export type ClassStatus = 'em_andamento' | 'planejada' | 'concluida';
export type MaterialType = 'pdf' | 'apostila' | 'exercicio' | 'planilha' | 'pasta';
export type PaymentStatus = 'pago' | 'pendente' | 'atrasado';
export type TemplateCategory = 'aula_ao_vivo' | 'material_drive' | 'mensalidade' | 'boas_vindas';

export const BOOTSTRAP_ADMIN_EMAIL = 'rafaelribeirodasilva7@gmail.com';

export interface UserProfile {
  uid: string;
  nome: string;
  email: string;
  role: UserRole;
  whatsapp?: string;
  avatarUrl?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Student {
  id: string;
  nome: string;
  email: string;
  whatsapp: string;
  status: StudentStatus;
  observacoes?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Course {
  id: string;
  titulo: string;
  descricao: string;
  cargaHoraria: number;
  driveFolderUrl: string;
  ativo: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SchoolClass {
  id: string;
  courseId: string;
  nomeTurma: string;
  horario: string;
  diasSemana: string;
  meetUrl: string;
  proximaAulaTitulo?: string;
  proximaAulaInicio?: string;
  status: ClassStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Enrollment {
  id: string;
  studentId: string;
  studentEmail: string;
  studentName: string;
  classId: string;
  courseId: string;
  status: StudentStatus;
  valorMensalidade: number;
  diaVencimento: number;
  progressoPercentual: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Material {
  id: string;
  courseId: string;
  classId?: string;
  modulo: string;
  titulo: string;
  tipo: MaterialType;
  driveUrl: string;
  visivel: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Payment {
  id: string;
  enrollmentId: string;
  studentId: string;
  studentEmail: string;
  studentName: string;
  referenciaMes: string;
  vencimentoData: string;
  valor: number;
  status: PaymentStatus;
  pagoEm?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AttendanceRecord {
  id: string;
  classId: string;
  studentId: string;
  studentEmail: string;
  studentName: string;
  dataAula: string;
  presente: boolean;
  conteudoAula?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface WhatsAppTemplate {
  id: string;
  titulo: string;
  categoria: TemplateCategory;
  mensagem: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SchoolSettings {
  id: string;
  nomeEscola: string;
  subtitulo?: string;
  telefone?: string;
  email?: string;
  endereco?: string;
  cnpj?: string;
  horarioAtendimento?: string;
  siteUrl?: string;
  logoUrl?: string;
  isPublic: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const DEFAULT_LOGO_URL = '/assets/aistudio/logo-asher_44ec2d4c.jpeg';

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  id: 'school_info',
  nomeEscola: 'Asher Teck',
  subtitulo: 'Escola de Informática · Gestão Acadêmica & LMS',
  telefone: '',
  email: '',
  endereco: '',
  cnpj: '',
  horarioAtendimento: 'Segunda a Sexta · 08h às 20h',
  siteUrl: '',
  logoUrl: DEFAULT_LOGO_URL,
  isPublic: true,
};

export type AdminTab =
  | 'dashboard'
  | 'students'
  | 'courses'
  | 'financial'
  | 'attendance'
  | 'materials'
  | 'live'
  | 'whatsapp'
  | 'settings';

export type StudentTab = 'home' | 'courses' | 'materials' | 'live' | 'financial';
