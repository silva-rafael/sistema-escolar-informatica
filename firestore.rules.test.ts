/**
 * Security Rules Verification Suite ("Dirty Dozen" Payloads)
 * Spec reference: /security_spec.md
 *
 * Run against Firebase Emulator Suite (`@firebase/rules-unit-testing`) when executing local integration tests.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list';
  actor: 'student' | 'unverified_admin' | 'other_student';
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const dirtyDozenCases: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-assign admin role on user registration',
    collection: 'users/student123',
    operation: 'create',
    actor: 'student',
    payload: {
      uid: 'student123',
      nome: 'Aluno Malicioso',
      email: 'aluno@escola.com',
      role: 'admin',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Escalate role from student to admin via update',
    collection: 'users/student123',
    operation: 'update',
    actor: 'student',
    payload: {
      role: 'admin',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unscoped student list query',
    collection: 'students',
    operation: 'list',
    actor: 'student',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-student payment PII access',
    collection: 'payments/pay_other',
    operation: 'get',
    actor: 'other_student',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow field injection on enrollment',
    collection: 'enrollments/enr_1',
    operation: 'create',
    actor: 'student',
    payload: {
      studentId: 'stu_1',
      isFreePass: true,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unverified admin email spoof',
    collection: 'courses/course_1',
    operation: 'create',
    actor: 'unverified_admin',
    payload: {
      titulo: 'Curso Spoof',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'ID poisoning with invalid characters',
    collection: 'students/bad$id/extra',
    operation: 'create',
    actor: 'student',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Orphan class without existing course',
    collection: 'classes/cls_orphan',
    operation: 'create',
    actor: 'student',
    payload: {
      courseId: 'nonexistent_course',
      nomeTurma: 'Turma Orfa',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Backdated timestamp forgery on create',
    collection: 'users/student123',
    operation: 'create',
    actor: 'student',
    payload: {
      createdAt: '2020-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable createdAt tampering on update',
    collection: 'users/student123',
    operation: 'update',
    actor: 'student',
    payload: {
      createdAt: '2021-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Student reading admin WhatsApp templates',
    collection: 'whatsappTemplates/tpl_1',
    operation: 'get',
    actor: 'student',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Oversized string payload denial-of-wallet',
    collection: 'students/stu_1',
    operation: 'create',
    actor: 'student',
    payload: {
      observacoes: 'x'.repeat(50000),
    },
    expectedResult: 'PERMISSION_DENIED',
  },
];
