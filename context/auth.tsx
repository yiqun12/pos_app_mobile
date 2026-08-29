import {
  assertPasswordResetAllowed,
  recordPasswordResetAttempt,
} from "@/lib/auth/passwordResetLimit";
import { auth } from "@/lib/firebase";
import { subscribeUserProfile } from "@/lib/firestore/repositories/userProfile";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInAnonymously,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

interface User {
  email: string | null;
  uid: string;
  displayName: string | null;
  phone: string | null;
  contactEmail: string | null;
  isGuest: boolean;
}

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signInAsGuest: () => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  refreshUser: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize auth state (check if user is already logged in)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const isGuest = firebaseUser.isAnonymous;
        setUser({
          email: isGuest ? "Guest@7dollar.delivery" : firebaseUser.email,
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName ?? (isGuest ? "Guest" : null),
          phone: null,
          contactEmail: null,
          isGuest,
        });
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) return;

    const unsubscribeProfile = subscribeUserProfile(
      firebaseUser.uid,
      (profile) => {
        setUser((prev) => {
          if (!prev || prev.uid !== firebaseUser.uid) return prev;
          return {
            ...prev,
            phone: profile.phone || null,
            contactEmail: profile.contactEmail || null,
          };
        });
      },
      (error) => {
        console.error("User profile subscription failed:", error);
      }
    );

    return unsubscribeProfile;
  }, [user?.uid]);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      console.error("Login failed:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      console.error("Sign up failed:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const trimmedEmail = email.trim();
    await assertPasswordResetAllowed(trimmedEmail);
    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      await recordPasswordResetAttempt(trimmedEmail);
    } catch (error: unknown) {
      const code =
        error && typeof error === "object" && "code" in error
          ? String((error as { code?: string }).code)
          : undefined;
      if (code === "auth/user-not-found") {
        await recordPasswordResetAttempt(trimmedEmail);
        return;
      }
      console.error("Password reset failed:", error);
      throw error;
    }
  }, []);

  const signInAsGuest = useCallback(async () => {
    setIsLoading(true);
    try {
      const credential = await signInAnonymously(auth);
      if (credential.user && !credential.user.displayName) {
        await updateProfile(credential.user, { displayName: "Guest" });
      }
    } catch (error) {
      console.error("Guest sign in failed:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    const currentUser = auth.currentUser;
    setIsLoading(true);
    try {
      if (currentUser?.isAnonymous) {
        try {
          await deleteUser(currentUser);
        } catch (error: unknown) {
          const code =
            error && typeof error === "object" && "code" in error
              ? String((error as { code?: string }).code)
              : undefined;
          if (code === "auth/requires-recent-login") {
            await signOut(auth);
          } else {
            throw error;
          }
        }
        setUser(null);
        return;
      }

      await signOut(auth);
    } catch (error) {
      console.error("Logout failed:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) {
      setUser(null);
      return;
    }

    await firebaseUser.reload();
    const isGuest = firebaseUser.isAnonymous;
    setUser((prev) => ({
      email: isGuest ? "Guest@7dollar.delivery" : firebaseUser.email,
      uid: firebaseUser.uid,
      displayName: firebaseUser.displayName ?? (isGuest ? "Guest" : null),
      phone: prev?.phone ?? null,
      contactEmail: prev?.contactEmail ?? null,
      isGuest,
    }));
  }, []);

  const deleteAccount = useCallback(async (password: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.email) {
      throw new Error("Not signed in.");
    }

    setIsLoading(true);
    try {
      const credential = EmailAuthProvider.credential(currentUser.email, password);
      await reauthenticateWithCredential(currentUser, credential);
      await deleteUser(currentUser);
      setUser(null);
    } catch (error) {
      console.error("Delete account failed:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      isAuthenticated: !!user,
      user,
      login,
      signUp,
      resetPassword,
      signInAsGuest,
      logout,
      deleteAccount,
      refreshUser,
      isLoading,
    }),
    [
      user,
      login,
      signUp,
      resetPassword,
      signInAsGuest,
      logout,
      deleteAccount,
      refreshUser,
      isLoading,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
