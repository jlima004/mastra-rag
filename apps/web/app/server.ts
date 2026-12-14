import { createHmac, timingSafeEqual, createHash } from "node:crypto";
import { cookies } from "next/headers";

const cookie = "rag-session";
function key() {
  const secret = process.env.WEB_ACCESS_KEY;
  return secret &&
    secret.length >= 32 &&
    secret !== process.env.RAG_SERVER_API_TOKEN
    ? secret
    : undefined;
}
function same(a: string, b: string) {
  const hash = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(hash(a), hash(b));
}
function sign(secret: string, expiry: string) {
  return createHmac("sha256", secret).update(expiry).digest("hex");
}
export async function authenticated() {
  const secret = key();
  const [expiry, signature] =
    (await cookies()).get(cookie)?.value.split(".") ?? [];
  return !!(
    secret &&
    signature &&
    Number(expiry) > Date.now() &&
    same(sign(secret, expiry), signature)
  );
}
export async function session(password: unknown) {
  const jar = await cookies();
  if (password === null) {
    jar.delete(cookie);
    return true;
  }
  const secret = key();
  if (!secret || typeof password !== "string" || !same(password, secret))
    return false;
  const expiry = String(Date.now() + 8 * 3600_000);
  jar.set(cookie, expiry + "." + sign(secret, expiry), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  return true;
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
