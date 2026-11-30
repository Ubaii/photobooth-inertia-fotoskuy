/* eslint-disable react-refresh/only-export-components -- shim ini sengaja menggabungkan Link dan hook navigasi */
import { Link as InertiaLink, router, usePage } from "@inertiajs/react";
import type { ComponentProps } from "react";
import { useCallback } from "react";

/**
 * Lapisan kompatibilitas tipis di atas Inertia.
 *
 * Halaman photobooth (Booth -> Camera -> Preview) sebelumnya mengoper data
 * lewat `location.state` milik React Router. Inertia tidak punya padanan
 * langsung, jadi state kecil itu disimpan di memori modul dan dibaca lagi
 * lewat `useLocation().state`. Kalau halaman di-refresh, state pulih dari
 * IndexedDB lewat `SessionRestore` (lihat utils/sessionPersistence.ts).
 */

type NavigationState = { path: string; state: unknown } | null;

let navigationState: NavigationState = null;

function pathOf(target: string): string {
  const origin =
    typeof window === "undefined" ? "http://localhost" : window.location.origin;
  return new URL(target, origin).pathname;
}

export function setNavigationState(to: string, state?: unknown): void {
  navigationState = state === undefined ? null : { path: pathOf(to), state };
}

export function useLocation() {
  const { url } = usePage();
  const pathname = pathOf(url);
  const state =
    navigationState && navigationState.path === pathname
      ? navigationState.state
      : null;

  return { pathname, state };
}

interface NavigateOptions {
  state?: unknown;
  replace?: boolean;
}

export function useNavigate() {
  return useCallback((to: string, options: NavigateOptions = {}) => {
    setNavigationState(to, options.state);
    router.visit(to, { replace: options.replace ?? false });
  }, []);
}

type LinkProps = Omit<ComponentProps<typeof InertiaLink>, "href"> & {
  to: string;
  state?: unknown;
};

export function Link({ to, state, onClick, ...props }: LinkProps) {
  return (
    <InertiaLink
      {...props}
      href={to}
      onClick={(event) => {
        setNavigationState(to, state);
        onClick?.(event);
      }}
    />
  );
}
