import { router, usePage } from "@inertiajs/react";
import { useState } from "react";
import type { ReactNode } from "react";
import { authEndpoints } from "@/config/routes";
import { AuthContext } from "./authContext";
import type {
  AuthStatus,
  LoginCredentials,
  RegisterCredentials,
  SharedProps,
} from "../types";

interface AuthProviderProps {
  children: ReactNode;
}

function firstError(errors: Record<string, string>): string {
  return (
    Object.values(errors).find((message) => message.trim().length > 0) ??
    "Terjadi kesalahan autentikasi."
  );
}

/**
 * Status login sekarang berasal dari Laravel (session cookie) lewat shared
 * props Inertia, bukan lagi dari request /api/user di browser.
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const { auth } = usePage<SharedProps>().props;
  const user = auth.user;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const status: AuthStatus = user
    ? "authenticated"
    : pending
      ? "loading"
      : "unauthenticated";

  const submit = (url: string, data?: Record<string, string>) =>
    new Promise<boolean>((resolve) => {
      setError(null);
      setPending(true);
      router.post(url, data ?? {}, {
        onSuccess: () => resolve(true),
        onError: (errors) => {
          setError(firstError(errors));
          resolve(false);
        },
        onFinish: () => setPending(false),
      });
    });

  const login = (credentials: LoginCredentials) =>
    submit(authEndpoints.login, { ...credentials });

  const register = (credentials: RegisterCredentials) =>
    submit(authEndpoints.register, { ...credentials });

  const logout = () => submit(authEndpoints.logout);

  const refreshSession = async () => {
    setError(null);
    router.reload({ only: ["auth"] });
  };

  return (
    <AuthContext.Provider
      value={{ status, user, error, login, register, logout, refreshSession }}
    >
      {children}
    </AuthContext.Provider>
  );
}
