import { createContext } from "react";
import type {
  AuthStatus,
  LoginCredentials,
  RegisterCredentials,
  User,
} from "../types";

export interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  error: string | null;
  login: (credentials: LoginCredentials) => Promise<boolean>;
  register: (credentials: RegisterCredentials) => Promise<boolean>;
  logout: () => Promise<boolean>;
  refreshSession: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
