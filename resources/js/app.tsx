import "../css/app.css";

import { createInertiaApp } from "@inertiajs/react";
import type { ResolvedComponent } from "@inertiajs/react";
import { resolvePageComponent } from "laravel-vite-plugin/inertia-helpers";
import { StrictMode } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import AppLayout from "@/layouts/AppLayout";
import { PreferencesProvider } from "@/features/preferences/PreferencesProvider";

const pagesWithoutLayout = new Set([
  "NotFound",
  "settings/profile",
  "settings/security",
  "auth/confirm-password",
  "auth/forgot-password",
  "auth/reset-password",
]);

// Satu referensi fungsi supaya layout tetap persisten antar halaman.
const withLayout = (page: ReactNode) => <AppLayout>{page}</AppLayout>;

type PageModule = { default: ResolvedComponent };

void createInertiaApp({
  resolve: async (name) => {
    const page = await resolvePageComponent<PageModule>(
      `./pages/${name}.tsx`,
      import.meta.glob<PageModule>("./pages/**/*.tsx")
    );
    if (!pagesWithoutLayout.has(name)) {
      page.default.layout ??= withLayout;
    }
    return page.default;
  },
  setup({ el, App, props }) {
    createRoot(el).render(
      <StrictMode>
        <PreferencesProvider>
          <App {...props} />
        </PreferencesProvider>
      </StrictMode>
    );
  },
  progress: { color: "#B69B83" },
});
