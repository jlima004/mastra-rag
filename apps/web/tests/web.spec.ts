import { test, expect, type Page } from "@playwright/test";
import { createServer } from "node:http";

const password = process.env.TEST_PASSWORD!;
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
  await new Promise<void>((resolve) =>
    backend.listen(3215, "127.0.0.1", resolve),
  );
});
test.afterAll(() => {
  backend.closeAllConnections();
  backend.close();
});
test.beforeEach(() => {
  calls.length = 0;
  unavailable = false;
});
async function login(page: Page) {
  await page.goto("/");
  await page.getByLabel("Chave de acesso").fill(password);
  await page.getByText("Entrar").click();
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
test("acesso privado, catálogo mínimo e corpo controlado", async ({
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
  ).toBe(401);
  await login(page);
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
  await expect(page.getByText("Entrar")).toBeVisible();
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
