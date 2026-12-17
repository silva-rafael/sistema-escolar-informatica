import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { BOOTSTRAP_ADMIN_EMAIL, UserProfile, UserRole } from '../types/school';

interface AuthContextValue {
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  authReady: boolean;
  authError: string | null;
  isSigningIn: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserProfile(null);
        setAuthReady(true);
        return;
      }

      const normalizedEmail = (user.email || '').trim().toLowerCase();
      const userRef = doc(db, 'users', user.uid);

      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          // Ensure bootstrap admin retains admin access if needed
          const resolvedRole: UserRole =
            normalizedEmail === BOOTSTRAP_ADMIN_EMAIL ? 'admin' : data.role;
          setUserProfile({
            ...data,
            uid: user.uid,
            email: normalizedEmail,
            role: resolvedRole,
          });
        } else {
          const defaultRole: UserRole =
            normalizedEmail === BOOTSTRAP_ADMIN_EMAIL ? 'admin' : 'student';
          const newProfile: UserProfile = {
            uid: user.uid,
            nome: (user.displayName || normalizedEmail.split('@')[0] || 'Usuário').slice(0, 120),
            email: normalizedEmail,
            role: defaultRole,
            whatsapp: '',
            avatarUrl: (user.photoURL || '').slice(0, 500),
          };
          await setDoc(userRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setUserProfile(newProfile);
        }
        setAuthError(null);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: unknown) {
      const msg =
        error instanceof Error ? error.message : 'Falha ao autenticar com o Google.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('A janela de login do Google foi fechada antes da conclusão.');
      } else if (msg.includes('popup-blocked')) {
        setAuthError(
          'O navegador bloqueou o pop-up do Google. Permita pop-ups para este site e tente novamente.'
        );
      } else {
        setAuthError(`Erro na autenticação Google: ${msg}`);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const logout = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        userProfile,
        authReady,
        authError,
        isSigningIn,
        signInWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider');
  }
  return ctx;
}
