import { Form, Head } from "@inertiajs/react";
import { ArrowLeft, Mail, ShieldCheck } from "lucide-react";
import InputError from "@/components/input-error";
import ManagePasskeys from "@/components/manage-passkeys";
import type { Props as ManagePasskeysProps } from "@/components/manage-passkeys";
import ManageTwoFactor from "@/components/manage-two-factor";
import type { Props as ManageTwoFactorProps } from "@/components/manage-two-factor";
import AuthPageLayout from "@/features/auth/components/AuthPageLayout";
import { Link } from "@/lib/navigation";
import { routes } from "@/config/routes";

type Props = {
  status?: string | null;
  email: string;
} & ManagePasskeysProps &
  ManageTwoFactorProps;

export default function Security(props: Props) {
  return (
    <>
      <Head title="Keamanan akun" />
      <AuthPageLayout
        eyebrow="PRIVASI & KEAMANAN"
        title="Keamanan akun"
        description="Kelola metode perlindungan akun dan atur ulang kata sandi dengan aman."
      >
        <Link
          to={routes.profile}
          className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[#9D3039] transition hover:gap-3"
        >
          <ArrowLeft size={16} />
          Kembali ke profil
        </Link>

        {props.status && (
          <p
            role="status"
            className="mb-6 rounded-2xl border border-[#8EB89B] bg-[#EAF5ED] px-4 py-3 text-sm font-semibold text-[#285C39]"
          >
            {props.status}
          </p>
        )}

        <section className="rounded-2xl border border-[#171717]/10 bg-white/60 p-4 sm:p-5">
          <div className="mb-4">
            <h2 className="font-bold">Buat kata sandi baru</h2>
            <p className="mt-1 text-sm leading-6 text-[#242424]/60">
              Kami akan mengirim tautan aman ke {props.email}. Tautan tersebut
              hanya bisa digunakan sekali dan memiliki masa berlaku.
            </p>
          </div>

          <Form
            action={routes.settingsPasswordResetLink}
            method="post"
            options={{ preserveScroll: true }}
          >
            {({ processing, errors }) => (
              <div className="space-y-3">
                <InputError message={errors.email} />
                <button
                  type="submit"
                  disabled={processing}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#171717] bg-[#E53946] px-5 py-3 text-sm font-bold text-white shadow-[3px_3px_0_#171717] transition hover:-translate-y-0.5 hover:bg-[#C92F3B] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Mail size={17} />
                  {processing ? "Mengirim tautan..." : "Kirim tautan reset"}
                </button>
              </div>
            )}
          </Form>
        </section>

        <section className="mt-6 space-y-5 border-t border-[#171717]/10 pt-6">
          <h2 className="inline-flex items-center gap-2 font-bold">
            <ShieldCheck size={18} className="text-[#9D3039]" />
            Verifikasi dua langkah
          </h2>
          <ManageTwoFactor
            canManageTwoFactor={props.canManageTwoFactor}
            requiresConfirmation={props.requiresConfirmation}
            twoFactorEnabled={props.twoFactorEnabled}
          />
        </section>

        <section className="mt-6 space-y-5 border-t border-[#171717]/10 pt-6">
          <h2 className="font-bold">Passkey</h2>
          <ManagePasskeys
            canManagePasskeys={props.canManagePasskeys}
            passkeys={props.passkeys}
          />
        </section>
      </AuthPageLayout>
    </>
  );
}
