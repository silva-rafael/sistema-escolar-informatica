import { useEffect, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AttendanceRecord,
  Course,
  DEFAULT_SCHOOL_SETTINGS,
  Enrollment,
  Material,
  Payment,
  SchoolClass,
  SchoolSettings,
  Student,
  UserProfile,
  WhatsAppTemplate,
} from '../types/school';

export interface SchoolDataState {
  students: Student[];
  courses: Course[];
  classes: SchoolClass[];
  enrollments: Enrollment[];
  materials: Material[];
  payments: Payment[];
  attendance: AttendanceRecord[];
  whatsappTemplates: WhatsAppTemplate[];
  schoolSettings: SchoolSettings;
  hasSavedSchoolSettings: boolean;
  loading: boolean;
}

export function useSchoolData(
  authReady: boolean,
  userProfile: UserProfile | null
): SchoolDataState {
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [whatsappTemplates, setWhatsappTemplates] = useState<WhatsAppTemplate[]>([]);
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings>(
    DEFAULT_SCHOOL_SETTINGS
  );
  const [hasSavedSchoolSettings, setHasSavedSchoolSettings] = useState(false);
  const [loading, setLoading] = useState(true);

  const uid = userProfile?.uid ?? null;
  const email = userProfile?.email ?? null;
  const role = userProfile?.role ?? null;

  useEffect(() => {
    if (!authReady || !uid || !email || !role) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const isAdmin = role === 'admin';
    const unsubscribes: Array<() => void> = [];
    let settledCount = 0;
    const expectedStreams = isAdmin ? 9 : 8;

    const markSettled = () => {
      settledCount += 1;
      if (settledCount >= expectedStreams) {
        setLoading(false);
      }
    };

    // 1. Students
    const studentsQuery = isAdmin
      ? query(collection(db, 'students'), limit(150))
      : query(collection(db, 'students'), where('email', '==', email), limit(5));

    unsubscribes.push(
      onSnapshot(
        studentsQuery,
        (snap) => {
          setStudents(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Student, 'id'>) }))
          );
          markSettled();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'students')
      )
    );

    // 2. Courses
    const coursesQuery = isAdmin
      ? query(collection(db, 'courses'), limit(100))
      : query(collection(db, 'courses'), where('ativo', '==', true), limit(100));

    unsubscribes.push(
      onSnapshot(
        coursesQuery,
        (snap) => {
          setCourses(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Course, 'id'>) }))
          );
          markSettled();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'courses')
      )
    );

    // 3. Classes
    const classesQuery = isAdmin
      ? query(collection(db, 'classes'), limit(100))
      : query(
          collection(db, 'classes'),
          where('status', 'in', ['em_andamento', 'planejada', 'concluida']),
          limit(100)
        );

    unsubscribes.push(
      onSnapshot(
        classesQuery,
        (snap) => {
          setClasses(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SchoolClass, 'id'>) }))
          );
          markSettled();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'classes')
      )
    );

    // 4. Enrollments
    const enrollmentsQuery = isAdmin
      ? query(collection(db, 'enrollments'), limit(200))
      : query(collection(db, 'enrollments'), where('studentEmail', '==', email), limit(50));

    unsubscribes.push(
      onSnapshot(
        enrollmentsQuery,
        (snap) => {
          setEnrollments(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Enrollment, 'id'>) }))
          );
          markSettled();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'enrollments')
      )
    );

    // 5. Materials
    const materialsQuery = isAdmin
      ? query(collection(db, 'materials'), limit(150))
      : query(collection(db, 'materials'), where('visivel', '==', true), limit(150));

    unsubscribes.push(
      onSnapshot(
        materialsQuery,
        (snap) => {
          setMaterials(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Material, 'id'>) }))
          );
          markSettled();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'materials')
      )
    );

    // 6. Payments
    const paymentsQuery = isAdmin
      ? query(collection(db, 'payments'), limit(200))
      : query(collection(db, 'payments'), where('studentEmail', '==', email), limit(50));

    unsubscribes.push(
      onSnapshot(
        paymentsQuery,
        (snap) => {
          setPayments(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Payment, 'id'>) }))
          );
          markSettled();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'payments')
      )
    );

    // 7. Attendance
    const attendanceQuery = isAdmin
      ? query(collection(db, 'attendance'), limit(250))
      : query(collection(db, 'attendance'), where('studentEmail', '==', email), limit(100));

    unsubscribes.push(
      onSnapshot(
        attendanceQuery,
        (snap) => {
          setAttendance(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<AttendanceRecord, 'id'>),
            }))
          );
          markSettled();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'attendance')
      )
    );

    // 8. WhatsApp Templates (Admin only)
    if (isAdmin) {
      const templatesQuery = query(collection(db, 'whatsappTemplates'), limit(50));
      unsubscribes.push(
        onSnapshot(
          templatesQuery,
          (snap) => {
            setWhatsappTemplates(
              snap.docs.map((d) => ({
                id: d.id,
                ...(d.data() as Omit<WhatsAppTemplate, 'id'>),
              }))
            );
            markSettled();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'whatsappTemplates')
        )
      );
    } else {
      setWhatsappTemplates([]);
    }

    // 9. School Settings (public institutional info readable by verified users)
    const settingsQuery = query(
      collection(db, 'settings'),
      where('isPublic', '==', true),
      limit(1)
    );
    unsubscribes.push(
      onSnapshot(
        settingsQuery,
        (snap) => {
          if (!snap.empty) {
            const first = snap.docs[0];
            setSchoolSettings({
              ...DEFAULT_SCHOOL_SETTINGS,
              ...(first.data() as Omit<SchoolSettings, 'id'>),
              id: first.id,
            });
            setHasSavedSchoolSettings(true);
          } else {
            setSchoolSettings(DEFAULT_SCHOOL_SETTINGS);
            setHasSavedSchoolSettings(false);
          }
          markSettled();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'settings')
      )
    );

    return () => {
      for (const unsub of unsubscribes) {
        unsub();
      }
    };
  }, [authReady, uid, email, role]);

  return {
    students,
    courses,
    classes,
    enrollments,
    materials,
    payments,
    attendance,
    whatsappTemplates,
    schoolSettings,
    hasSavedSchoolSettings,
    loading,
  };
}
