"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  FileText,
  LockKeyhole,
  LogOut,
  Moon,
  PanelLeft,
  Plus,
  Scale,
  ShieldCheck,
  Square,
  Sun,
  UserRoundCheck,
  X,
  LoaderCircle,
  CornerDownLeft,
} from "lucide-react";
import { Book } from "./book";
import { Answer } from "./answer";

function post(path: string, data: object, signal?: AbortSignal) {
  return fetch("/api/" + path, {
    method: "POST",
    body: JSON.stringify(data),
    headers: { "Content-Type": "application/json", "X-Rag-Web": "1" },
    signal,
    redirect: "error",
  });
}
function Brand() {
  return (
    <div className="brand">
      <BookOpen size={29} strokeWidth={2} />
      Rag-Mastra
    </div>
  );
}
export function Login() {
  const [error, setError] = useState("");
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <form
        className="login space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          const password = new FormData(e.currentTarget).get("password");
          try {
            if ((await post("session", { password })).ok) location.reload();
            else setError("Verifique sua chave de acesso.");
          } catch {
            setError("Serviço indisponível.");
          }
        }}
      >
        <Brand />
        <h1>Acesso privado</h1>
        <label className="block">
          Chave de acesso
          <input
            required
            name="password"
            type="password"
            autoComplete="current-password"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary">
          Entrar <ArrowUpRight size={18} />
        </button>
      </form>
    </main>
  );
}

type Doc = { title: string; url?: string };
function useCatalog() {
  const [docs, setDocs] = useState<Doc[] | null>();
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/documents", { signal: controller.signal })
      .then(async (res) => {
        if (res.status === 401) location.reload();
        if (!res.ok) throw Error();
        setDocs(await res.json());
      })
      .catch(() => {
        if (!controller.signal.aborted) setDocs(null);
      });
    return () => controller.abort();
  }, []);
  return docs;
}
function Catalog({ docs }: { docs: Doc[] | null | undefined }) {
  return (
    <section className="catalog">
      <h2>Documentos {docs && <span>{docs.length}</span>}</h2>
      {!docs?.length ? (
        <p>
          {docs === null
            ? "Catálogo indisponível."
            : docs
              ? "Nenhum documento publicado."
              : "Carregando…"}
        </p>
      ) : (
        docs.map(({ title, url }, i) => {
          const [name, ...detail] = title.split(" — ");
          const content = (
            <>
              <FileText size={18} />
              <div>
                <strong>{name}</strong>
                <p>{detail.join(" — ")}</p>
              </div>
              {url && <ArrowUpRight size={16} />}
            </>
          );
          return url ? (
            <a key={i} href={url} target="_blank" rel="noreferrer">
              {content}
            </a>
          ) : (
            <div key={i}>{content}</div>
          );
        })
      )}
    </section>
  );
}

const suggestions = [
  [Scale, "LGPD", "Quais são os direitos do titular de dados pessoais?"],
  [
    ShieldCheck,
    "Resolução 15",
    "Quando um incidente de segurança deve ser comunicado à ANPD?",
  ],
  [
    UserRoundCheck,
    "Resolução 18",
    "Quais são as atribuições do encarregado de dados?",
  ],
] as const;
function Welcome({ choose }: { choose: (q: string) => void }) {
  return (
    <section className="welcome">
      <Book />
      <h1>O que você quer pesquisar?</h1>
      <p>
        Consulte a LGPD e as resoluções da ANPD com citações das fontes
        oficiais.
      </p>
      <div className="suggestions">
        {suggestions.map(([Icon, label, q]) => (
          <button key={label} onClick={() => choose(q)}>
            <span>
              <Icon size={19} />
              {label}
              <ArrowUpRight className="ml-auto" size={16} />
            </span>
            {q}
          </button>
        ))}
      </div>
    </section>
  );
}
type Turn = { question: string; text: string; error?: string };
export function Workspace() {
  const docs = useCatalog();
  const [dark, setDark] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const [logoutError, setLogoutError] = useState(false);
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const history = useRef<HTMLDivElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    setDark(localStorage.theme === "dark");
  }, []);
  useEffect(() => {
    if (open) drawer.current?.showModal();
    else drawer.current?.close();
  }, [open]);
  useEffect(() => {
    history.current?.lastElementChild?.scrollIntoView({ block: "start" });
  }, [turns.length]);
  function reset() {
    active.current?.abort();
    active.current = null;
    setBusy(false);
    setQuestion("");
    setTurns([]);
    setOpen(false);
    field.current?.focus();
  }
  async function send() {
    const q = question.trim();
    if (!q || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setQuestion("");
    let text = "";
    function update(error?: string) {
      if (active.current === controller)
        setTurns([...turns, { question: q, text, error }]);
    }
    update();
    try {
      const res = await post("chat", { question: q }, controller.signal);
      if (res.status === 401) {
        update("Sessão expirada. Recarregue a página para entrar novamente.");
        return;
      }
      if (!res.ok || !res.body) throw Error();
      let pending = "";
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) throw Error();
        const lines = (pending + value).split("\n");
        pending = lines.pop()!;
        for (const line of lines) {
          const delta = JSON.parse(line);
          if (delta === true) return;
          if (typeof delta !== "string") throw Error();
          text += delta;
          update();
        }
      }
    } catch {
      update(
        controller.signal.aborted
          ? "Leitura cancelada. O processamento pode continuar no servidor."
          : text
            ? "Transmissão interrompida. O texto recebido pode estar incompleto."
            : "Não foi possível obter a resposta. Verifique a conexão ou tente mais tarde.",
      );
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  const sidebar = (
    <>
      <div className="flex items-center justify-between">
        <Brand />
        {open && (
          <button
            className="mobile"
            aria-label="Fechar menu"
            onClick={() => setOpen(false)}
          >
            <X />
          </button>
        )}
      </div>
      <button className="primary" onClick={reset}>
        <Plus size={19} />
        Nova conversa
      </button>
      <Catalog docs={docs} />
      <button
        className="logout"
        onClick={async () => {
          try {
            if ((await post("session", { password: null })).ok) {
              location.reload();
              return;
            }
          } catch {}
          setLogoutError(true);
        }}
      >
        <LogOut size={17} />
        Sair
      </button>
      {logoutError && <p role="alert">Falha ao sair. Tente novamente.</p>}
    </>
  );
  return (
    <div className={"shell " + (dark ? "dark" : "")}>
      {!hidden && !open && <aside>{sidebar}</aside>}
      <dialog
        aria-label="Documentos e opções"
        ref={drawer}
        onClose={() => setOpen(false)}
      >
        {open && <div className="drawer">{sidebar}</div>}
      </dialog>
      <main className="workspace">
        <header>
          <button
            aria-label="Alternar menu"
            onClick={() =>
              matchMedia("(max-width: 850px)").matches
                ? setOpen(true)
                : setHidden(!hidden)
            }
          >
            <PanelLeft size={20} />
          </button>
          <strong>Pesquisa documental</strong>
          <span className="ml-auto">
            <LockKeyhole size={14} />
            Acesso privado
          </span>
          <button
            aria-label={dark ? "Tema claro" : "Tema escuro"}
            onClick={() => {
              localStorage.theme = dark ? "light" : "dark";
              setDark(!dark);
            }}
          >
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </header>
        <div className={"content " + (turns.length ? "chat" : "")}>
          {!turns.length ? (
            <Welcome
              choose={(q) => {
                setQuestion(q);
                field.current?.focus();
              }}
            />
          ) : (
            <div className="history" ref={history}>
              {turns.map(({ question, text, error }, i) => {
                const loading = busy && i === turns.length - 1;
                return (
                  <article key={i}>
                    <p className="bubble">{question}</p>
                    <Brand />
                    {text && <Answer text={text} />}
                    {loading && (
                      <p role="status" className="flex gap-2 items-center">
                        <LoaderCircle className="animate-spin" size={17} />
                        Consultando documentos…
                      </p>
                    )}
                    {error && <p role="alert">{error}</p>}
                  </article>
                );
              })}
            </div>
          )}
          <div className="bottom">
            <form
              className="composer"
              onSubmit={(e) => {
                e.preventDefault();
                void send();
              }}
            >
              <textarea
                ref={field}
                aria-label="Pergunta"
                rows={2}
                maxLength={1000}
                placeholder="Faça uma pergunta sobre proteção de dados…"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    void send();
                  }
                }}
              />
              <div className="flex items-center gap-2">
                <span className="hint">
                  <CornerDownLeft size={14} /> Enter para enviar
                </span>
                {busy ? (
                  <button
                    key="stop"
                    type="button"
                    aria-label="Cancelar leitura"
                    onClick={() => active.current?.abort()}
                  >
                    <Square size={15} fill="currentColor" />
                  </button>
                ) : (
                  <button
                    key="send"
                    disabled={!question.trim()}
                    aria-label="Enviar pergunta"
                  >
                    <ArrowUp size={22} />
                  </button>
                )}
              </div>
            </form>
            <p className="caption">
              Cada pergunta é independente. A pesquisa não substitui a análise
              jurídica profissional.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
