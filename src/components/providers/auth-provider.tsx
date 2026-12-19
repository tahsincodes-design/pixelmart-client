"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import {
  AUTH_SESSION_CHANGE_EVENT,
  authClient,
  clearAuthAccessToken,
  mapSession,
  type AuthSession,
  type AuthUser,
} from "@/lib/auth/client";

type AuthContextValue = {
  session: AuthSession | null;
  user: AuthUser | null;
  isLoading: boolean;
  error: unknown;
  refreshSession: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const { data, isPending, error, refetch } = authClient.useSession();
  const session = useMemo(() => mapSession(data), [data]);

  const refreshSession = useCallback(async () => {
    await refetch({ query: { disableCookieCache: true } });
  }, [refetch]);

  useEffect(() => {
    const handleSessionChange = () => {
      void refreshSession();
    };

    window.addEventListener(AUTH_SESSION_CHANGE_EVENT, handleSessionChange);
    return () => {
      window.removeEventListener(
        AUTH_SESSION_CHANGE_EVENT,
        handleSessionChange,
      );
    };
  }, [refreshSession]);

  useEffect(() => {
    if (session === null && !isPending) {
      clearAuthAccessToken();
      return;
    }

    const expiresAt = session?.session.expiresAt.getTime();
    if (expiresAt === undefined) return;

    const timeoutId = setTimeout(() => {
      clearAuthAccessToken();
      void refreshSession();
    }, Math.max(0, expiresAt - Date.now()));

    return () => clearTimeout(timeoutId);
  }, [isPending, refreshSession, session]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isLoading: isPending,
      error,
      refreshSession,
    }),
    [error, isPending, refreshSession, session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthSession(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error("useAuthSession must be used within an AuthProvider");
  }
  return context;
}
