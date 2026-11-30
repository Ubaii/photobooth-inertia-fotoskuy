import { Form, Head } from "@inertiajs/react";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import { store } from "@/routes/password/confirm";
import InputError from "@/components/input-error";
import PasswordInput from "@/components/password-input";
import PasskeyVerify from "@/components/passkey-verify";
import {
  index as confirmOptions,
  store as confirmStore,
} from "@/actions/Laravel/Passkeys/Http/Controllers/PasskeyConfirmationController";
import AuthPageLayout from "../../features/auth/components/AuthPageLayout";
import { Link } from "../../lib/navigation";
import { routes } from "../../config/routes";

export default function ConfirmPassword() {
  return (
    <>
      <Head title="Konfirmasi kata sandi" />
      <AuthPageLayout
        eyebrow="PRIVASI & KEAMANAN"
        title="Konfirmasi dulu ya"
        description="Masukkan kata sandi akunmu untuk membuka pengaturan keamanan. Langkah ini membantu melindungi akun Fotoskuy."
      >
        <div className="mb-5 flex items-center gap-3 rounded-2xl border border-[#171717]/10 bg-[#F8DDE0]/60 p-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#171717]/10 bg-white text-[#9D3039]">
            <ShieldCheck size={21} />
          </span>
          <p className="text-xs leading-5 text-[#242424]/65">
            Konfirmasi ini hanya diperlukan sebelum mengubah pengaturan penting
            akun.
          </p>
        </div>

        <PasskeyVerify
          routes={{
            options: confirmOptions(),
            submit: confirmStore(),
          }}
          label="Konfirmasi dengan passkey"
          loadingLabel="Mengonfirmasi..."
          separator="Atau gunakan kata sandi"
        />

        <Form
          {...store.form()}
          resetOnSuccess={["password"]}
          className="space-y-4"
        >
          {({ processing, errors }) => (
            <>
              <label
                htmlFor="password"
                className="block text-xs font-bold tracking-wide text-[#242424]/75"
              >
                Kata sandi akun
              </label>
              <PasswordInput
                id="password"
                name="password"
                placeholder="Masukkan kata sandi saat ini"
                autoComplete="current-password"
                autoFocus
                className="mt-2 h-12 rounded-xl border-2 border-[#171717]/15 bg-white px-4 text-sm outline-none transition focus-visible:border-[#E53946] focus-visible:ring-4 focus-visible:ring-[#E53946]/10"
              />
              <InputError message={errors.password} />

              <button
                type="submit"
                disabled={processing}
                data-test="confirm-password-button"
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#171717] bg-[#E53946] px-5 py-3 font-bold text-white shadow-[4px_4px_0_#171717] transition hover:-translate-y-0.5 hover:bg-[#C92F3B] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <LockKeyhole size={17} />
                {processing ? "Memeriksa..." : "Lanjut ke keamanan akun"}
              </button>
            </>
          )}
        </Form>

        <Link
          to={routes.profile}
          className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#9D3039] transition hover:gap-3"
        >
          <ArrowLeft size={15} />
          Kembali ke profil
        </Link>
      </AuthPageLayout>
    </>
  );
}
