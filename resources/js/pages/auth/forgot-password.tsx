import { Form, Head } from "@inertiajs/react";
import { ArrowLeft, Mail } from "lucide-react";
import InputError from "@/components/input-error";
import AuthPageLayout from "@/features/auth/components/AuthPageLayout";
import { Link } from "@/lib/navigation";
import { routes } from "@/config/routes";
import { email } from "@/routes/password";

export default function ForgotPassword({ status }: { status?: string }) {
  return (
    <>
      <Head title="Lupa kata sandi" />
      <AuthPageLayout
        eyebrow="BANTUAN AKUN"
        title="Lupa kata sandi?"
        description="Masukkan email akunmu. Kami akan mengirim tautan untuk membuat kata sandi baru."
      >
        {status && (
          <p
            role="status"
            className="mb-5 rounded-2xl border border-[#8EB89B] bg-[#EAF5ED] px-4 py-3 text-sm font-semibold text-[#285C39]"
          >
            {status}
          </p>
        )}

        <Form {...email.form()} className="space-y-5">
          {({ processing, errors }) => (
            <>
              <label className="block text-xs font-bold text-[#242424]/75">
                Alamat email
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  autoFocus
                  required
                  placeholder="email@contoh.com"
                  className="mt-2 h-12 w-full rounded-xl border-2 border-[#171717]/15 bg-white px-4 text-sm outline-none transition focus:border-[#E53946] focus:ring-4 focus:ring-[#E53946]/10"
                />
              </label>
              <InputError message={errors.email} />

              <button
                type="submit"
                disabled={processing}
                data-test="email-password-reset-link-button"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#171717] bg-[#E53946] px-5 py-3 text-sm font-bold text-white shadow-[3px_3px_0_#171717] transition hover:-translate-y-0.5 hover:bg-[#C92F3B] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Mail size={17} />
                {processing ? "Mengirim..." : "Kirim tautan reset"}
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
