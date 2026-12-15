import "server-only";
import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";

function origin(value?: string) {
  const url = new URL(value ?? "");
  if (
    url.href !== url.origin + "/" ||
    (url.protocol !== "https:" &&
      !(url.protocol === "http:" && url.hostname === "127.0.0.1"))
  )
    throw Error("Invalid origin");
  return url.origin;
}
export const site = () => origin(process.env.WEB_ORIGIN);

export function authClient(cookies: CookieMethodsServer) {
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!key?.startsWith("sb_publishable_"))
    throw Error("Missing publishable key");
  return createServerClient(origin(process.env.SUPABASE_URL), key, {
    cookies,
    cookieOptions: {
      httpOnly: true,
      secure: site().startsWith("https:"),
      sameSite: "lax",
      path: "/",
    },
  }).auth;
}
export function googleEmail(user: User | null) {
  return user?.app_metadata?.provider === "google" && !user.is_anonymous
    ? user.email
    : undefined;
}
export async function identity(cookies: CookieMethodsServer) {
  try {
    const { data, error } = await authClient(cookies).getUser();
    if (!error) return googleEmail(data.user);
  } catch {
    // Auth unavailable or session unreadable. Never fall back to cookie claims.
  }
}
