import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "@/lib/navigation";
import { routes } from "../config/routes";
import { useAuth } from "../features/auth/hooks/useAuth";
import AuthPageLayout from "../features/auth/components/AuthPageLayout";
import {
  isValidEmail,
  validatePassword,
} from "../features/auth/utils/validators";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";

type LoginProps = {
  canResetPassword: boolean;
  status?: string;
};

function Login({ canResetPassword, status }: LoginProps) {
  const {
    status: authStatus,
    error,
    login,
    refreshSession,
  } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    if (!isValidEmail(email)) {
      setValidationError("Masukkan alamat email yang valid.");
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      setValidationError(passwordError);
      return;
    }

    // Setelah login berhasil, Laravel yang mengarahkan ke halaman tujuan awal.
    await login({ email: email.trim(), password });
  };

  return (
    <AuthPageLayout
      eyebrow="Senang melihatmu lagi"
      title="Masuk ke akunmu"
      description="Lanjutkan cerita dan sesi foto serumu di Fotoskuy."
    >
        {authStatus === "unconfigured" && (
          <p
            role="status"
            className="mb-5 rounded-2xl border border-[#E8A6AA] bg-[#FCEAEC] p-4 text-sm leading-6 text-[#8F242D]"
          >
            Login belum aktif karena backend belum dikonfigurasi. Fitur
            photobooth tetap bisa dipakai.
          </p>
        )}

        {authStatus === "unavailable" && (
          <div
            role="alert"
            className="mb-5 rounded-2xl border border-[#E8A6AA] bg-[#FCEAEC] p-4 text-sm leading-6 text-[#8F242D]"
          >
            <p>{error ?? "Layanan autentikasi sedang tidak tersedia."}</p>
            <button
              type="button"
              onClick={() => void refreshSession()}
              className="mt-2 rounded-full bg-white px-3 py-1.5 font-semibold text-[#8F242D]"
            >
              Coba lagi
            </button>
          </div>
        )}

        {status && status !== "unavailable" && (
          <p
            role="status"
            className="mb-4 rounded-2xl border border-[#A8D8B9] bg-[#ECF8F0] px-4 py-3 text-sm text-[#23633A]"
          >
            {status}
          </p>
        )}

        {(validationError || (authStatus !== "unavailable" && error)) && (
          <p
            role="alert"
            className="mb-4 rounded-2xl border border-[#E8A6AA] bg-[#FCEAEC] px-4 py-3 text-sm text-[#8F242D]"
          >
            {validationError ?? error}
          </p>
        )}

        <form
          className="space-y-4"
          onSubmit={(event) => void handleSubmit(event)}
        >
          <label className="block">
            <span className="text-xs font-bold tracking-wide text-[#242424]/75">
              Email
            </span>
            <span className="relative mt-2 block">
              <Mail
                aria-hidden="true"
                size={17}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#9D7B5F]"
              />
              <input
                autoComplete="email"
                className="block w-full rounded-2xl border-2 border-[#171717]/15 bg-white py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-[#E53946] focus:ring-4 focus:ring-[#E53946]/10 disabled:bg-[#F3EEE8]"
                disabled={
                  authStatus === "unconfigured" || authStatus === "loading"
                }
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nama@email.com"
                required
                type="email"
                value={email}
              />
            </span>
          </label>
          <label className="block">
            <span className="text-xs font-bold tracking-wide text-[#242424]/75">
              Password
            </span>
            <span className="relative mt-2 block">
              <LockKeyhole
                aria-hidden="true"
                size={17}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#9D7B5F]"
              />
              <input
                autoComplete="current-password"
                className="block w-full rounded-2xl border-2 border-[#171717]/15 bg-white py-3.5 pl-11 pr-12 text-sm outline-none transition focus:border-[#E53946] focus:ring-4 focus:ring-[#E53946]/10 disabled:bg-[#F3EEE8]"
                disabled={
                  authStatus === "unconfigured" || authStatus === "loading"
                }
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Masukkan password"
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={
                  showPassword ? "Sembunyikan password" : "Tampilkan password"
                }
                aria-pressed={showPassword}
                tabIndex={-1}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#9D7B5F] transition hover:bg-[#F8DDE0] hover:text-[#9D3039] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E53946]"
              >
                {showPassword ? (
                  <EyeOff size={17} aria-hidden="true" />
                ) : (
                  <Eye size={17} aria-hidden="true" />
                )}
              </button>
            </span>
          </label>
          {canResetPassword && (
            <div className="-mt-1 text-right">
              <Link
                className="text-xs font-semibold text-[#C92F3B] underline decoration-[#E53946]/40 underline-offset-4"
                to="/forgot-password"
              >
                Lupa password?
              </Link>
            </div>
          )}
          <button
            className="group mt-2 flex w-full items-center justify-between rounded-2xl border-2 border-[#171717] bg-[#E53946] px-5 py-4 font-bold text-white shadow-[4px_4px_0_#171717] transition hover:-translate-y-0.5 hover:bg-[#C92F3B] disabled:cursor-not-allowed disabled:opacity-50"
            disabled={
              authStatus === "unconfigured" || authStatus === "loading"
            }
            type="submit"
          >
            <span>
              {authStatus === "loading" ? "Memeriksa..." : "Masuk"}
            </span>
            <ArrowRight
              size={18}
              className="transition-transform group-hover:translate-x-1"
            />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#242424]/65">
          Belum punya akun?{" "}
          <Link
            className="font-bold text-[#C92F3B] underline decoration-[#E53946]/40 underline-offset-4"
            to={routes.register}
          >
            Daftar di sini
          </Link>
        </p>
        <Link
          className="mt-6 inline-flex items-center gap-2 text-xs font-semibold text-[#242424]/50 transition hover:text-[#C92F3B]"
          to={routes.home}
        >
          <ArrowLeft size={14} />
          Kembali ke beranda
        </Link>
    </AuthPageLayout>
  );
}

export default Login;
