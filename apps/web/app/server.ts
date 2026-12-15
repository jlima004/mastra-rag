import type { CookieMethodsServer } from "@supabase/ssr";
import { cookies } from "next/headers";
import { authClient, identity } from "./auth";
async function cookieStore(): Promise<CookieMethodsServer> {
  const jar = await cookies();
  return {
    getAll: () => jar.getAll(),
    setAll(changes) {
      for (const { name, value, options } of changes)
        jar.set(name, value, options);
    },
  };
}
export async function authenticated() {
  return identity(await cookieStore());
}
export async function auth() {
  return authClient(await cookieStore());
}
export const failure = (status: number) =>
  new Response(null, { status, headers: { "Cache-Control": "no-store" } });

// Only accept same-site browser POSTs requiring a CORS preflight cross-origin.
export async function input(req: Request) {
  if (
    req.headers.get("content-type") !== "application/json" ||
    req.headers.get("x-rag-web") !== "1" ||
    !req.body
  )
    return;
  const reader = req.body.getReader();
  let size = 0,
    body = "";
  const decoder = new TextDecoder("utf-8", { fatal: true });
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 8192) {
        await reader.cancel();
        return;
      }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } catch {
    return;
  }
}

export async function backend(signal: AbortSignal, question?: string) {
  const origin = new URL(process.env.MASTRA_ORIGIN ?? "");
  const token = process.env.RAG_SERVER_API_TOKEN;
  if (
    !token ||
    origin.href !== origin.origin + "/" ||
    (origin.protocol !== "https:" &&
      origin.origin !== "http://127.0.0.1:" + origin.port)
  )
    throw Error();
  const chat = question !== undefined;
  return fetch(
    new URL(
      chat ? "/api/agents/rag/stream" : "/internal/rag/documents",
      origin,
    ),
    {
      method: chat ? "POST" : "GET",
      cache: "no-store",
      redirect: "error",
      headers: {
        Authorization: "Bearer " + token,
        Accept: chat ? "text/event-stream" : "application/json",
        "Content-Type": "application/json",
      },
      body: chat ? JSON.stringify({ messages: question }) : undefined,
      signal: AbortSignal.any([
        signal,
        AbortSignal.timeout(chat ? 120000 : 15000),
      ]),
    },
  );
}

export function redirectLogin(location: string) {
  return new Response(null, {
    status: 303,
    headers: { Location: location, "Cache-Control": "no-store" },
  });
}
