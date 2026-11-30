export const routes = {
  home: "/",
  about: "/about",
  features: "/features",
  booth: "/booth",
  camera: "/camera",
  quickCamera: "/quick-camera",
  ldr: "/ldr",
  preview: "/preview",
  gallery: "/gallery",
  login: "/login",
  register: "/register",
  profile: "/profile",
  settingsProfile: "/settings/profile",
  settingsPasswordResetLink: "/settings/password/reset-link",
  security: "/settings/security",
  unauthorized: "/unauthorized",
  notFound: "*",
} as const;

/** Endpoint auth Laravel (session cookie, tanpa Sanctum SPA). */
export const authEndpoints = {
  login: "/login",
  register: "/register",
  logout: "/logout",
} as const;
