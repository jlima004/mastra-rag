import { test, expect, type Page } from "@playwright/test";
import { createServer } from "node:http";

import { createHash } from "node:crypto";
const user = {
  id: "123",
  email: "leitora@example.org",
  app_metadata: { provider: "google" },
};
const session = {
  access_token: "valid",
  refresh_token: "refresh",
  expires_in: 3600,
  token_type: "bearer",
  user,
};
let challenge = "",
  loggedOut = false;
const auth = createServer(async (req, res) => {
  const { pathname, searchParams: params } = new URL(
    req.url!,
    "http://127.0.0.1:3216",
  );
  const callback = "http://127.0.0.1:3214/auth/callback";
  if (
    pathname === "/auth/v1/authorize" &&
    params.get("provider") === "google" &&
    params.get("redirect_to") === callback &&
    params.get("code_challenge_method") === "s256"
  ) {
    challenge = params.get("code_challenge")!;
    res
      .writeHead(302, {
        Location: callback + "?code=mock&next=https://example.org",
      })
      .end();
    return;
  }
  res.setHeader("Content-Type", "application/json");
  if (pathname === "/auth/v1/token") {
    let raw = "";
    for await (const part of req) raw += part;
    const body = JSON.parse(raw);
    if (
      (params.get("grant_type") === "pkce" &&
        body.auth_code === "mock" &&
        createHash("sha256").update(body.code_verifier).digest("base64url") ===
          challenge) ||
      (params.get("grant_type") === "refresh_token" &&
        body.refresh_token === "refresh")
    ) {
      challenge = "";
      res.end(JSON.stringify(session));
      return;
    }
  }
  if (req.headers.authorization === "Bearer valid") {
    if (pathname === "/auth/v1/user") {
      res.end(JSON.stringify(user));
      return;
    }
    if (pathname === "/auth/v1/logout" && params.get("scope") === "local") {
      loggedOut = true;
      res.writeHead(204).end();
      return;
    }
  }
  res.writeHead(401).end(JSON.stringify({ message: "invalid" }));
});

const headers = { "x-rag-web": "1" };
const source =
  "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm";
const documents = [
  {
    title: "Lei nº 13.709/2018 — Lei Geral de Proteção de Dados Pessoais",
    officialSource: source,
  },
  {
    title:
      "Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança",
    officialSource:
      "https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024",
  },
  {
    title: "Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado",
    officialSource:
      "https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074",
  },
].map((doc) => ({
  ...doc,
  publicationStatus: "published",
  snapshotSource: "private",
}));
const warning =
  "Resposta parcial. Há pontos identificados ou referências propostas sem sustentação documental validada.";
const excerpt =
  "> “Trecho simulado para demonstração da interface\\.”\n\n**Lei nº 13\\.709/2018** · art\\. 18 · [Fonte oficial](<" +
  source +
  ">) · passagem 100–145";
const abstention =
  "O contexto recuperado é insuficiente para responder à pergunta.";
const calls: unknown[] = [];
let unavailable = false;
let resume: () => void;
const backend = createServer(async (req, res) => {
  if (req.headers.authorization !== "Bearer " + process.env.TEST_BEARER) {
    res.writeHead(401).end();
    return;
  }
  if (req.url === "/internal/rag/documents" && req.method === "GET") {
    if (unavailable) {
      res.writeHead(503).end();
      return;
    }
    res.end(
      JSON.stringify({
        documents: [
          ...documents,
          { title: "Oculto", publicationStatus: "unpublished" },
        ],
      }),
    );
    return;
  }
  if (req.url !== "/api/agents/rag/stream" || req.method !== "POST") {
    res.writeHead(404).end();
    return;
  }
  let raw = "";
  for await (const part of req) raw += part;
  const body = JSON.parse(raw);
  calls.push(body);
  const q = body.messages;
  if (q === "erro") {
    res.writeHead(503).end("private");
    return;
  }
  res.writeHead(200, { "Content-Type": "text/event-stream" });
  const emit = (type: string, text?: string) =>
    res.write(
      "data: " +
        JSON.stringify({ type, payload: { text }, traceId: "private" }) +
        "\r\n\r\n",
    );
  emit("reasoning-delta", "private");
  if (q === "fora") emit("text-delta", abstention);
  else if (q === "html") emit("text-delta", "<img src=x onerror=alert(1)>");
  else {
    emit("text-delta", warning);
    if (q === "corte") {
      res.end();
      return;
    }
    if (q === "parar") {
      return;
    }
    await new Promise<void>((resolve) => {
      resume = resolve;
    });
    emit("text-delta", "\n\n" + excerpt);
  }
  emit("finish");
  res.end("data: [DONE]\n\n");
});
test.beforeAll(async () => {
  await new Promise<void>((resolve) => auth.listen(3216, "127.0.0.1", resolve));
  await new Promise<void>((resolve) =>
    backend.listen(3215, "127.0.0.1", resolve),
  );
});
test.afterAll(() => {
  backend.closeAllConnections();
  backend.close();
  auth.closeAllConnections();
  auth.close();
});
test.beforeEach(() => {
  calls.length = 0;
  unavailable = false;
});
async function login(page: Page) {
  await page.goto("/");

  await page.getByRole("button", { name: "Continuar com o Google" }).click();
  await expect(page.getByLabel("Pergunta", { exact: true })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => true));
}
async function ask(page: Page, q: string) {
  const field = page.getByLabel("Pergunta", { exact: true });
  await field.fill(q);
  await field.press("Enter");
}
async function capture(page: Page, name: string) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  if (process.env.CAPTURE === "1")
    await page.screenshot({
      path: "../../docs/web/" + name + ".png",
      animations: "disabled",
    });
}
test("login Google, catálogo mínimo e corpo controlado", async ({
  page,
  request,
}) => {
  expect((await request.get("/api/documents")).status()).toBe(401);
  expect(
    (
      await request.post("/api/chat", { headers, data: { question: "x" } })
    ).status(),
  ).toBe(401);
  expect(
    (
      await request.post("/api/session", {
        headers,
        data: { password: "wrong" },
      })
    ).status(),
  ).toBe(404);
  await login(page);
  await expect(page.locator(".access")).toHaveText(user.email);
  const api = page.request;
  await expect((await api.get("/api/documents")).json()).resolves.toEqual(
    documents.map((d) => ({ title: d.title, url: d.officialSource })),
  );
  for (const data of [
    { question: "x", model: "x" },
    { question: " " },
    { question: "x".repeat(1001) },
  ])
    expect((await api.post("/api/chat", { headers, data })).status()).toBe(400);
  expect(
    (await api.post("/api/chat", { data: { question: "x" } })).status(),
  ).toBe(400);
  expect(calls).toHaveLength(0);
  await page.getByText("Sair").click();
  await expect(page.getByText("Continuar com o Google")).toBeVisible();
  expect(loggedOut).toBe(true);
  expect((await api.get("/api/documents")).status()).toBe(401);
});
test("desktop, streaming progressivo, referências, cópia, envio único e sem memória", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page);
  await expect(page.locator("aside a")).toHaveCount(3);
  await capture(page, "desktop");
  await page.getByLabel("Tema escuro").click();
  await page.mouse.move(0, 0);
  await capture(page, "escuro");
  const field = page.getByLabel("Pergunta", { exact: true });
  await page.locator(".suggestions button").first().click();
  const q = await field.inputValue();
  const result = page.waitForResponse("**/api/chat");
  await field.press("Enter");
  await field.fill("duplicada");
  await field.press("Enter");
  await expect(page.getByText(warning)).toBeVisible();
  expect(calls).toEqual([{ messages: q }]);
  resume();
  expect(await (await result).text()).not.toContain("private");
  await expect(page.locator("blockquote")).toHaveText(
    "“Trecho simulado para demonstração da interface.”",
  );
  await expect(page.locator("figcaption")).toContainText(
    "Lei nº 13.709/2018 · art. 18 · passagem 100–145",
  );
  await expect(page.locator("figure a")).toHaveAttribute("href", source);
  await field.fill("");
  await field.blur();
  await capture(page, "resposta");
  await page.getByText("Copiar resposta").click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    warning + "\n\n" + excerpt,
  );
  await ask(page, "fora");
  await expect(page.getByText(abstention)).toBeVisible();
  expect(calls).toEqual([{ messages: q }, { messages: "fora" }]);
  await expect(page.locator("article")).toHaveCount(2);
  await page.getByText("Nova conversa").click();
  await expect(page.locator("article")).toHaveCount(0);
});
test("falhas, cancelamento, renderização segura e ausência de retries", async ({
  page,
}) => {
  unavailable = true;
  await login(page);
  await expect(page.getByText("Catálogo indisponível.")).toBeVisible();
  await ask(page, "erro");
  await expect(page.getByText(/Não foi possível obter/)).toBeVisible();
  await ask(page, "corte");
  await expect(page.getByText(/Transmissão interrompida/)).toBeVisible();
  await ask(page, "parar");
  await expect(page.getByText(warning)).toHaveCount(2);
  await page.getByLabel("Cancelar leitura").click();
  await expect(page.getByText(/Leitura cancelada/)).toBeVisible();
  await ask(page, "html");
  await expect(page.getByText(/<img/)).toBeVisible();
  await expect(page.locator("article img")).toHaveCount(0);
  expect(calls).toHaveLength(4);
});
test("celular, navegação e consulta", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await capture(page, "celular");
  await page.getByLabel("Alternar menu").click();
  await expect(page.locator("dialog a")).toHaveCount(3);
  await page.getByRole("button", { name: "Fechar menu" }).click();
  await ask(page, "fora");
  await expect(page.getByText(abstention)).toBeInViewport();
});

test("trocar sugestões, consultar fontes e abrir a ajuda preserva o rascunho", async ({
  page,
}) => {
  await login(page);
  const field = page.getByLabel("Pergunta", { exact: true });
  const first = page.locator(".suggestions button").first();
  const previous = await first.innerText();
  await page.getByRole("button", { name: "Trocar sugestões" }).click();
  await expect(first).not.toHaveText(previous);
  await first.click();
  await expect(field).toBeFocused();
  const draft = await field.inputValue();
  expect(draft).toBe(await first.innerText());

  await page.getByRole("button", { name: "3 fontes" }).click();
  await expect(page.getByRole("dialog").getByRole("link")).toHaveCount(3);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Como funciona" }).click();
  await expect(page.getByRole("dialog")).toContainText("Cada consulta");
  await page.getByRole("button", { name: "Fechar", exact: true }).click();
  await expect(field).toHaveValue(draft);
  await field.press("End");
  await field.press("Shift+Enter");
  await expect(field).toHaveValue(draft + "\n");
  expect(calls).toHaveLength(0);
  await field.fill("fora");
  await page.getByRole("button", { name: "Enviar pergunta" }).click();
  await expect(page.getByText(abstention)).toBeVisible();
  expect(calls).toEqual([{ messages: "fora" }]);
});

test("navegação por teclado e menu em tela estreita", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await login(page);
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Ir para a pergunta" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Pergunta", { exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Alternar menu" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Como funciona" }).click();
  await expect(dialog).toContainText("Cada consulta");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  expect(calls).toHaveLength(0);
});
test("callback inválido, identidade forjada e sessão legada", async ({
  page,
}) => {
  await page.context().addCookies([
    {
      name: "rag-session",
      value: "9999999999999.signature",
      url: "http://127.0.0.1:3214",
    },
  ]);
  await page.setExtraHTTPHeaders({ "x-lastro-email": "fake@example.org" });
  await page.goto("/auth/callback?code=invalid&next=https://example.org");
  await expect(page).toHaveURL("/?error=login");
  await expect(page.getByText("Não foi possível entrar.")).toBeVisible();
  expect((await page.request.get("/api/documents")).status()).toBe(401);
});
test("sessões inválidas, expiradas e renováveis", async ({ page }) => {
  const api = page.request;
  async function inject(
    access_token: string,
    refresh_token: string,
    expires_at: number,
  ) {
    const value =
      "base64-" +
      Buffer.from(
        JSON.stringify({ ...session, access_token, refresh_token, expires_at }),
      ).toString("base64url");
    await page
      .context()
      .addCookies([
        { name: "sb-127-auth-token", value, url: "http://127.0.0.1:3214" },
      ]);
  }
  for (const expiry of [Date.now() / 1000 + 3600, 1]) {
    await inject("fake", "invalid", expiry);
    expect((await api.get("/api/documents")).status()).toBe(401);
    await inject("fake", "invalid", expiry);
    expect(
      (
        await api.post("/api/chat", { headers, data: { question: "x" } })
      ).status(),
    ).toBe(401);
  }
  await inject("expired", "refresh", 1);
  await page.goto("/");
  await expect(page.locator(".access")).toHaveText(user.email);
  const cookie = (await page.context().cookies()).find(
    (c) => c.name === "sb-127-auth-token",
  )!;
  expect(cookie.httpOnly).toBe(true);
  expect(Buffer.from(cookie.value.slice(7), "base64url").toString()).toContain(
    '"access_token":"valid"',
  );
});

for (const colorScheme of ["light", "dark"] as const) {
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [320, 568],
  ]) {
    test(`login público em ${width} × ${height} · ${colorScheme}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto("/");
      await expect(page.locator("main")).toHaveClass(
        colorScheme === "dark" ? "dark" : "",
      );
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "Entenda a LGPD com base em fontes oficiais.",
      );
      const panel = page.getByRole("region", { name: "Acesse o Lastro LGPD" });
      const google = panel.getByRole("button", {
        name: "Continuar com o Google",
      });
      await page.evaluate(() => document.fonts.ready);
      await expect(google).toBeInViewport({ ratio: 1 });
      await expect(page.getByRole("listitem")).toHaveCount(3);
      await expect(page.locator("input")).toHaveCount(0);
      await expect(panel.getByRole("alert")).toHaveCount(0);
      expect(
        await panel
          .locator("img")
          .evaluateAll((images) =>
            images.map((image) => (image as HTMLImageElement).naturalWidth > 0),
          ),
      ).toEqual([true, true]);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      const title = await page.getByRole("heading", { level: 1 }).boundingBox();
      const access = await panel.boundingBox();
      if (width >= 1024) {
        expect(access!.x).toBeGreaterThan(title!.x + title!.width);
      } else {
        expect(access!.y).toBeGreaterThan(title!.y + title!.height);
      }
      if (process.env.CAPTURE === "1" && (width === 1440 || width === 390)) {
        await page.screenshot({
          path: `../../docs/web/login-${width}-${colorScheme}.png`,
          fullPage: true,
        });
      }
    });
  }
}

test("login por teclado, preferência de tema e nova tentativa após falha", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Tema escuro" }).click();
  await page.goto("/?error=login");
  await expect(page.locator("main")).toHaveClass("dark");
  const google = page.getByRole("button", { name: "Continuar com o Google" });
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Não foi possível entrar. Tente novamente.",
  );
  await expect(google).toHaveAccessibleDescription(
    "Não foi possível entrar. Tente novamente.",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Ir para o acesso" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(google).toBeFocused();
  await expect(google).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  await expect(page.locator(".access")).toHaveText(user.email);
  expect(calls).toHaveLength(0);
});
