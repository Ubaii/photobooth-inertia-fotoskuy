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
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";

function Register() {
  const { status, error, register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    if (!name.trim()) {
      setValidationError("Nama wajib diisi.");
      return;
    }
    if (!isValidEmail(email)) {
      setValidationError("Masukkan alamat email yang valid.");
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      setValidationError(passwordError);
      return;
    }
    if (password !== confirmation) {
      setValidationError("Konfirmasi password tidak cocok.");
      return;
    }

    // Setelah akun dibuat, Laravel mengarahkan ke beranda.
    await register({
      name: name.trim(),
      email: email.trim(),
      password,
      password_confirmation: confirmation,
    });
  };

  return (
    <AuthPageLayout
      eyebrow="Mulai cerita barumu"
      title="Gabung ke Fotoskuy"
      description="Siapkan akunmu untuk fitur personal Fotoskuy yang akan datang."
    >
        {status === "unconfigured" && (
          <p
            role="status"
            className="mb-5 rounded-2xl border border-[#E8A6AA] bg-[#FCEAEC] p-4 text-sm leading-6 text-[#8F242D]"
          >
            Pendaftaran belum aktif karena backend belum dikonfigurasi.
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="mb-4 rounded-2xl border border-[#E8A6AA] bg-[#FCEAEC] px-4 py-3 text-sm text-[#8F242D]"
          >
            {error}
          </p>
        )}
        {validationError && (
          <p
            role="alert"
            className="mb-4 rounded-2xl border border-[#E8A6AA] bg-[#FCEAEC] px-4 py-3 text-sm text-[#8F242D]"
          >
            {validationError}
          </p>
        )}

        <form
          className="space-y-4"
          onSubmit={(event) => void handleSubmit(event)}
        >
          <label className="block">
            <span className="text-xs font-bold tracking-wide text-[#242424]/75">
              Nama
            </span>
            <span className="relative mt-2 block">
              <UserRound
                aria-hidden="true"
                size={17}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#9D7B5F]"
              />
              <input
                autoComplete="name"
                className="block w-full rounded-2xl border-2 border-[#171717]/15 bg-white py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-[#E53946] focus:ring-4 focus:ring-[#E53946]/10 disabled:bg-[#F3EEE8]"
                disabled={status === "unconfigured" || status === "loading"}
                onChange={(event) => setName(event.target.value)}
                placeholder="Nama lengkap"
                required
                value={name}
              />
            </span>
          </label>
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
                disabled={status === "unconfigured" || status === "loading"}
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
                autoComplete="new-password"
                className="block w-full rounded-2xl border-2 border-[#171717]/15 bg-white py-3.5 pl-11 pr-12 text-sm outline-none transition focus:border-[#E53946] focus:ring-4 focus:ring-[#E53946]/10 disabled:bg-[#F3EEE8]"
                disabled={status === "unconfigured" || status === "loading"}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                placeholder="Minimal 8 karakter"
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
          <label className="block">
            <span className="text-xs font-bold tracking-wide text-[#242424]/75">
              Konfirmasi password
            </span>
            <span className="relative mt-2 block">
              <LockKeyhole
                aria-hidden="true"
                size={17}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#9D7B5F]"
              />
              <input
                autoComplete="new-password"
                className="block w-full rounded-2xl border-2 border-[#171717]/15 bg-white py-3.5 pl-11 pr-12 text-sm outline-none transition focus:border-[#E53946] focus:ring-4 focus:ring-[#E53946]/10 disabled:bg-[#F3EEE8]"
                disabled={status === "unconfigured" || status === "loading"}
                onChange={(event) => setConfirmation(event.target.value)}
                minLength={8}
                placeholder="Ulangi password"
                required
                type={showConfirmation ? "text" : "password"}
                value={confirmation}
              />
              <button
                type="button"
                onClick={() => setShowConfirmation((current) => !current)}
                aria-label={
                  showConfirmation
                    ? "Sembunyikan konfirmasi password"
                    : "Tampilkan konfirmasi password"
                }
                aria-pressed={showConfirmation}
                tabIndex={-1}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#9D7B5F] transition hover:bg-[#F8DDE0] hover:text-[#9D3039] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E53946]"
              >
                {showConfirmation ? (
                  <EyeOff size={17} aria-hidden="true" />
                ) : (
                  <Eye size={17} aria-hidden="true" />
                )}
              </button>
            </span>
          </label>
          <button
            className="group mt-2 flex w-full items-center justify-between rounded-2xl border-2 border-[#171717] bg-[#E53946] px-5 py-4 font-bold text-white shadow-[4px_4px_0_#171717] transition hover:-translate-y-0.5 hover:bg-[#C92F3B] disabled:cursor-not-allowed disabled:opacity-50"
            disabled={status === "unconfigured" || status === "loading"}
            type="submit"
          >
            <span>{status === "loading" ? "Membuat akun..." : "Buat akun"}</span>
            <ArrowRight
              size={18}
              className="transition-transform group-hover:translate-x-1"
            />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#242424]/65">
          Sudah punya akun?{" "}
          <Link
            className="font-bold text-[#C92F3B] underline decoration-[#E53946]/40 underline-offset-4"
            to={routes.login}
          >
            Masuk di sini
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

export default Register;
