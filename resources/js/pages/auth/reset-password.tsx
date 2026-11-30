import { Form, Head } from "@inertiajs/react";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import InputError from "@/components/input-error";
import PasswordInput from "@/components/password-input";
import AuthPageLayout from "@/features/auth/components/AuthPageLayout";
import { Link } from "@/lib/navigation";
import { routes } from "@/config/routes";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { update } from "@/routes/password";

type Props = {
  token: string;
  email: string;
  passwordRules: string;
};

export default function ResetPassword({ token, email, passwordRules }: Props) {
  return (
    <>
      <Head title="Atur ulang kata sandi" />
      <AuthPageLayout
        eyebrow="KEAMANAN AKUN"
        title="Buat kata sandi baru"
        description="Pilih kata sandi yang kuat dan belum pernah dipakai di akun ini."
      >
        <Form
          {...update.form()}
          transform={(data) => ({ ...data, token, email })}
          resetOnSuccess={["password", "password_confirmation"]}
          className="space-y-5"
        >
          {({ processing, errors }) => (
            <>
              <div className="grid gap-2">
                <Label htmlFor="email">Email akun</Label>
                <Input
                  id="email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  value={email}
                  readOnly
                />
                <InputError message={errors.email} />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="password">Kata sandi baru</Label>
                <PasswordInput
                  id="password"
                  name="password"
                  autoComplete="new-password"
                  autoFocus
                  placeholder="Masukkan kata sandi baru"
                  passwordrules={passwordRules}
                />
                <InputError message={errors.password} />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="password_confirmation">
                  Ulangi kata sandi baru
                </Label>
                <PasswordInput
                  id="password_confirmation"
                  name="password_confirmation"
                  autoComplete="new-password"
                  placeholder="Ulangi kata sandi baru"
                  passwordrules={passwordRules}
                />
                <InputError message={errors.password_confirmation} />
              </div>

              <button
                type="submit"
                disabled={processing}
                data-test="reset-password-button"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#171717] bg-[#E53946] px-5 py-3 text-sm font-bold text-white shadow-[3px_3px_0_#171717] transition hover:-translate-y-0.5 hover:bg-[#C92F3B] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <LockKeyhole size={17} />
                {processing ? "Menyimpan..." : "Simpan kata sandi baru"}
              </button>
            </>
          )}
        </Form>

        <Link
          to={routes.login}
          className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#9D3039] transition hover:gap-3"
        >
          <ArrowLeft size={15} />
          Kembali ke masuk
        </Link>
      </AuthPageLayout>
    </>
  );
}
