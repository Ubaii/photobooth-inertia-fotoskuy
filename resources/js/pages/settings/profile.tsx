import { Form, Head, usePage } from "@inertiajs/react";
import { ArrowLeft, Mail, ShieldCheck } from "lucide-react";
import ProfileController from "@/actions/App/Http/Controllers/Settings/ProfileController";
import DeleteUser from "@/components/delete-user";
import Heading from "@/components/heading";
import InputError from "@/components/input-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AuthPageLayout from "@/features/auth/components/AuthPageLayout";
import { Link } from "@/lib/navigation";
import { routes } from "@/config/routes";
import type { Auth } from "@/types";

type PageProps = {
  auth: Auth;
  status?: string | null;
};

export default function Profile() {
  const { auth, status } = usePage<PageProps>().props;

  return (
    <>
      <Head title="Edit profil" />
      <AuthPageLayout
          eyebrow="PENGATURAN AKUN"
          title="Edit profil"
          description="Perbarui informasi akun dan kirim tautan aman untuk membuat kata sandi baru."
        >
          <Link
            to={routes.profile}
            className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[#9D3039] transition hover:gap-3"
          >
            <ArrowLeft size={16} />
            Kembali ke profil
          </Link>

          {status && (
            <p
              role="status"
              className="mb-6 rounded-2xl border border-[#8EB89B] bg-[#EAF5ED] px-4 py-3 text-sm font-semibold text-[#285C39]"
            >
              {status}
            </p>
          )}

          <section className="space-y-5 border-t border-[#171717]/10 pt-6">
            <Heading
              variant="small"
              title="Informasi akun"
              description="Ubah nama dan alamat email yang terhubung ke akun Fotoskuy."
            />

            <Form
              {...ProfileController.update.form()}
              options={{ preserveScroll: true }}
              className="space-y-5"
            >
              {({ processing, errors }) => (
                <>
                  <div className="grid gap-2">
                    <Label htmlFor="name">Nama</Label>
                    <Input
                      id="name"
                      className="mt-1 block w-full"
                      defaultValue={auth.user.name}
                      name="name"
                      required
                      autoComplete="name"
                      placeholder="Nama lengkap"
                    />
                    <InputError message={errors.name} />
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      className="mt-1 block w-full"
                      defaultValue={auth.user.email}
                      name="email"
                      required
                      autoComplete="username"
                      placeholder="Alamat email"
                    />
                    <InputError message={errors.email} />
                  </div>

                  <Button
                    disabled={processing}
                    data-test="update-profile-button"
                    className="w-full"
                  >
                    {processing ? "Menyimpan..." : "Simpan nama dan email"}
                  </Button>
                </>
              )}
            </Form>
          </section>

          <section className="mt-8 space-y-5 border-t border-[#171717]/10 pt-6">
            <Heading
              variant="small"
              title="Kata sandi"
              description="Kami akan mengirim tautan sekali pakai ke email akunmu untuk membuat kata sandi baru."
            />

            <Form
              action={routes.settingsPasswordResetLink}
              method="post"
              options={{ preserveScroll: true }}
              className="space-y-4"
            >
              {({ processing, errors }) => (
                <>
                  <div className="flex items-start gap-3 rounded-2xl border border-[#171717]/10 bg-white/70 p-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F8DDE0] text-[#9D3039]">
                      <Mail size={18} />
                    </span>
                    <p className="pt-1 text-sm leading-6 text-[#242424]/65">
                      Tautan reset akan dikirim ke{" "}
                      <strong className="break-all text-[#242424]">
                        {auth.user.email}
                      </strong>
                      .
                    </p>
                  </div>
                  <InputError message={errors.email} />
                  <Button
                    type="submit"
                    disabled={processing}
                    className="w-full"
                  >
                    <ShieldCheck size={17} />
                    {processing ? "Mengirim tautan..." : "Kirim tautan ubah kata sandi"}
                  </Button>
                </>
              )}
            </Form>
          </section>

          <div className="mt-8 border-t border-[#171717]/10 pt-6">
            <DeleteUser />
          </div>
      </AuthPageLayout>
    </>
  );
}
