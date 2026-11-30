import type { ReactNode } from "react";
import MainLayout from "@/components/layout/MainLayout";
import SessionRestore from "@/components/SessionRestore";
import { AuthProvider } from "@/features/auth/context/AuthProvider";

interface AppLayoutProps {
  children: ReactNode;
}

/** Layout persisten: tidak di-mount ulang saat pindah halaman Inertia. */
function AppLayout({ children }: AppLayoutProps) {
  return (
    <AuthProvider>
      <SessionRestore />
      <MainLayout>{children}</MainLayout>
    </AuthProvider>
  );
}

export default AppLayout;
