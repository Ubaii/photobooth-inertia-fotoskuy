export interface User {
  id: number | string;
  name: string;
  email: string;
}

export type AuthStatus =
  | "loading"
  | "authenticated"
  | "unauthenticated"
  | "unavailable"
  | "unconfigured";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials extends LoginCredentials {
  name: string;
  password_confirmation: string;
}

/** Props yang dibagikan Laravel ke setiap halaman (HandleInertiaRequests). */
export interface SharedProps {
  auth: { user: User | null };
  [key: string]: unknown;
}
