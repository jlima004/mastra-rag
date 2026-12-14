"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Building2,
  ChevronDown,
  CircleHelp,
  Eye,
  EyeOff,
  FileCheck2,
  Fingerprint,
  KeyRound,
  LockKeyhole,
  LogOut,
  Menu,
  Moon,
  PanelLeft,
  Plus,
  RefreshCw,
  Scale,
  ShieldAlert,
  Square,
  Sun,
  UserRoundCheck,
  X,
  LoaderCircle,
} from "lucide-react";
import { Brand, Brasilia } from "./identity";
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

export function Login() {
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  return (
    <main>
      <section className="hero hero--collage login" data-enter="">
        <div className="wrap">
          <Brand />
          <Brasilia />
          <h1 data-enter-whole="">Acesso privado</h1>
          <p className="hero__lead">Consulte a LGPD e as resoluções da ANPD.</p>
          <form
            method="post"
            action="/api/session"
            onSubmit={async (e) => {
              e.preventDefault();
              if (pending) return;
              setError("");
              setPending(true);
              const password = new FormData(e.currentTarget).get("password");
              try {
                const res = await post("session", { password });
                if (res.ok) {
                  location.reload();
                  return;
                }
                setError(
                  res.status === 401
                    ? "Verifique sua chave de acesso."
                    : "Serviço indisponível. Tente mais tarde.",
                );
              } catch {
                setError("Serviço indisponível. Tente mais tarde.");
              }
              setPending(false);
            }}
          >
            <label htmlFor="key">Chave de acesso</label>
            <div className="key-field">
              <KeyRound size={18} />
              <input
                id="key"
                name="password"
                type={visible ? "text" : "password"}
                required
                autoComplete="current-password"
                aria-invalid={!!error}
                aria-describedby="access-error"
              />
              <button
                type="button"
                className="icon"
                onClick={() => setVisible(!visible)}
                aria-label={visible ? "Ocultar chave" : "Mostrar chave"}
              >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <div role="alert" id="access-error">
              {error}
            </div>
            <button className="btn btn--primary" disabled={pending}>
              {pending ? "Entrando…" : "Entrar"} <ArrowRight size={18} />
            </button>
          </form>
          <small>Conhecimento com fundamento.</small>
        </div>
      </section>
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
    <div className="catalog">
      <div className="catalog-title">
        Documentos {docs && <span>{docs.length}</span>}
      </div>
      {!docs?.length ? (
        <p role="status">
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
              <span aria-hidden="true" className="volume" />
              <span>
                <strong>{name.replace("nº ", "nº\u00a0")}</strong>
                {detail.length > 0 && (
                  <span className="subtitle">{detail.join(" — ")}</span>
                )}
              </span>
              {url && <ArrowUpRight size={16} />}
            </>
          );
          return url ? (
            <a
              className="document"
              key={i}
              href={url}
              target="_blank"
              rel="noreferrer"
            >
              {content}
            </a>
          ) : (
            <div className="document" key={i}>
              {content}
            </div>
          );
        })
      )}
    </div>
  );
}

const suggestions = [
  [
    [Fingerprint, "Quais são os meus direitos sobre meus dados pessoais?"],
    [ShieldAlert, "Quando devo comunicar um incidente à ANPD?"],
    [UserRoundCheck, "Minha empresa precisa ter um encarregado de dados?"],
  ],
  [
    [
      Building2,
      "O que minha empresa deve fazer em caso de vazamento de dados?",
    ],
    [Scale, "Em quais situações a LGPD se aplica?"],
    [FileCheck2, "Como posso pedir a correção dos meus dados?"],
  ],
] as const;

function Suggestions({ choose }: { choose: (q: string) => void }) {
  const [group, setGroup] = useState(0);
  return (
    <div className="examples" role="group" aria-labelledby="suggestions-label">
      <div className="example-title">
        <span id="suggestions-label">Sugestões de perguntas</span>
        <button
          className="icon"
          title="Trocar sugestões"
          aria-label="Trocar sugestões"
          onClick={() => setGroup((group + 1) % suggestions.length)}
        >
          <RefreshCw size={16} />
        </button>
      </div>
      <div className="suggestions" aria-live="polite">
        {suggestions[group].map(([Icon, q]) => (
          <button key={q} onClick={() => choose(q)}>
            <Icon size={19} />
            <span>{q}</span>
            <ArrowUpRight size={17} />
          </button>
        ))}
      </div>
    </div>
  );
}

type Overlay = "menu" | "help" | "sources";
type Turn = { question: string; text: string; error?: string };
export function Workspace() {
  const docs = useCatalog();
  const [dark, setDark] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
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
    if (overlay) drawer.current?.showModal();
    else drawer.current?.close();
  }, [overlay]);
  useEffect(() => {
    history.current?.lastElementChild?.scrollIntoView({ block: "start" });
  }, [turns.length]);
  function reset() {
    active.current?.abort();
    active.current = null;
    setBusy(false);
    setQuestion("");
    setTurns([]);
    drawer.current?.close();
    field.current?.focus();
  }
  async function send() {
    const q = field.current?.value.trim() ?? "";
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
  async function logout() {
    try {
      if ((await post("session", { password: null })).ok) {
        location.reload();
        return;
      }
    } catch {}
    setLogoutError(true);
  }

  const sidebar = (
    <>
      <div className="side-head">
        <Brand />
        {overlay === "menu" ? (
          <button
            className="icon"
            aria-label="Fechar menu"
            onClick={() => drawer.current?.close()}
          >
            <X size={21} />
          </button>
        ) : (
          <button
            className="icon"
            title="Recolher painel"
            aria-label="Recolher painel"
            aria-expanded="true"
            onClick={() => setHidden(true)}
          >
            <PanelLeft size={19} />
          </button>
        )}
      </div>
      <button className="btn new" onClick={reset}>
        <Plus size={20} />
        Nova conversa
      </button>
      <div className="library">
        <Catalog docs={docs} />
      </div>
      <div className="side-foot">
        <button onClick={() => setOverlay("help")}>
          <CircleHelp size={18} />
          Como funciona
        </button>
        <button onClick={logout}>
          <LogOut size={18} />
          Sair
        </button>
        {logoutError && <p role="alert">Falha ao sair. Tente novamente.</p>}
      </div>
    </>
  );
  const chatting = turns.length > 0;
  return (
    <main className={dark ? "shell dark" : "shell"}>
      <section
        className="hero hero--collage"
        data-enter=""
        aria-label="Pesquisa documental"
      >
        <div className="wrap">
          <div className="hero-text frame app-frame">
            <a className="skip-link" href="#question">
              Ir para a pergunta
            </a>
            {!hidden && overlay !== "menu" && <aside>{sidebar}</aside>}
            <div className="workspace">
              <header>
                <button
                  className="icon mobile"
                  aria-label="Alternar menu"
                  aria-expanded={overlay === "menu"}
                  onClick={() => setOverlay("menu")}
                >
                  <Menu size={22} />
                </button>
                {hidden && (
                  <button
                    className="icon desktop"
                    aria-label="Abrir painel"
                    aria-expanded="false"
                    title="Abrir painel"
                    onClick={() => setHidden(false)}
                  >
                    <PanelLeft size={20} />
                  </button>
                )}
                <div className={hidden ? "" : "mobile"}>
                  <Brand />
                </div>
                <span className="access">
                  <LockKeyhole size={15} />
                  Acesso privado
                </span>
                <button
                  className="icon theme"
                  aria-label={dark ? "Tema claro" : "Tema escuro"}
                  title={dark ? "Tema claro" : "Tema escuro"}
                  onClick={() => {
                    localStorage.theme = dark ? "light" : "dark";
                    setDark(!dark);
                  }}
                >
                  {dark ? <Sun size={20} /> : <Moon size={20} />}
                </button>
              </header>
              <div className={chatting ? "content chat" : "content"}>
                <div className="research">
                  <div className="welcome" hidden={chatting}>
                    <Brasilia />
                    <h1 data-enter-whole="">
                      <label htmlFor="question">Pesquisa sobre a LGPD</label>
                    </h1>
                    <p className="hero__lead">
                      Consulte a lei e as resoluções da ANPD. Confira os trechos
                      citados.
                    </p>
                  </div>
                  {chatting && (
                    <div
                      className="history"
                      role="log"
                      aria-label="Perguntas e respostas"
                      ref={history}
                    >
                      <h1 className="sr-only">Conversa com o Lastro LGPD</h1>
                      {turns.map(({ question, text, error }, i) => {
                        const loading = busy && i === turns.length - 1;
                        return (
                          <article key={i} aria-busy={loading}>
                            <p className="bubble">{question}</p>
                            <Brand />
                            {text && <Answer text={text} />}
                            {loading && (
                              <p role="status" className="progress">
                                <LoaderCircle
                                  className="motion-safe:animate-spin"
                                  size={17}
                                />
                                Consultando documentos…
                              </p>
                            )}
                            {error && <p role="alert">{error}</p>}
                          </article>
                        );
                      })}
                    </div>
                  )}
                  <form
                    className="composer"
                    method="post"
                    action="/api/chat"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void send();
                    }}
                  >
                    <textarea
                      ref={field}
                      id="question"
                      name="question"
                      aria-label="Pergunta"
                      rows={2}
                      maxLength={1000}
                      required
                      placeholder="Escreva sua pergunta aqui…"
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
                    <div className="tools">
                      <button
                        className="sources"
                        type="button"
                        aria-haspopup="dialog"
                        onClick={() => setOverlay("sources")}
                      >
                        <BookOpen size={18} />
                        {docs
                          ? docs.length === 1
                            ? "1 fonte"
                            : docs.length + " fontes"
                          : "Fontes"}
                        <ChevronDown size={15} />
                      </button>
                      {question.length > 0 && (
                        <span className="counter">{question.length}/1000</span>
                      )}
                      {busy ? (
                        <button
                          key="stop"
                          className="btn btn--primary send stop"
                          type="button"
                          aria-label="Cancelar leitura"
                          onClick={() => active.current?.abort()}
                        >
                          <Square size={15} fill="currentColor" />
                        </button>
                      ) : (
                        <button
                          key="send"
                          className="btn btn--primary send"
                          aria-label="Enviar pergunta"
                          title="Enviar pergunta (Enter)"
                        >
                          Enviar <ArrowUp size={19} />
                        </button>
                      )}
                    </div>
                  </form>
                  {!chatting && (
                    <Suggestions
                      choose={(q) => {
                        setQuestion(q);
                        field.current?.focus();
                      }}
                    />
                  )}
                </div>
                <p className="disclaimer">
                  Cada pergunta é independente. A pesquisa não substitui a
                  orientação jurídica.
                </p>
              </div>
            </div>
            <dialog
              ref={drawer}
              aria-label={
                overlay === "menu"
                  ? "Documentos e opções"
                  : overlay === "help"
                    ? "Como funciona"
                    : "Fontes da pesquisa"
              }
              className={overlay === "menu" ? "drawer" : "modal"}
              onClose={() => setOverlay(null)}
              onClick={(e) => {
                if (e.target === e.currentTarget) drawer.current?.close();
              }}
            >
              {overlay === "menu" ? (
                <div className="drawer-body">{sidebar}</div>
              ) : (
                <div className="details">
                  <div className="side-head">
                    <h2>
                      {overlay === "sources"
                        ? "Fontes da pesquisa"
                        : "Como funciona"}
                    </h2>
                    <button
                      className="icon"
                      aria-label="Fechar"
                      onClick={() => drawer.current?.close()}
                    >
                      <X size={20} />
                    </button>
                  </div>
                  {overlay === "sources" ? (
                    <>
                      <p>
                        Esta é a biblioteca do Lastro. Abra os links disponíveis
                        para ler os textos originais.
                      </p>
                      <Catalog docs={docs} />
                    </>
                  ) : (
                    <>
                      <h3>Faça uma pergunta completa</h3>
                      <p>
                        Cada consulta usa apenas a pergunta enviada. Inclua o
                        contexto necessário e evite informar dados pessoais.
                      </p>
                      <h3>Confira as referências</h3>
                      <p>
                        O Lastro procura trechos da LGPD e das resoluções da
                        ANPD. Use os links das citações para conferir o texto
                        oficial.
                      </p>
                      <h3>Observe os limites</h3>
                      <p>
                        A resposta pode ser parcial ou conter erros. Para
                        avaliar um caso concreto, procure orientação jurídica.
                      </p>
                    </>
                  )}
                </div>
              )}
            </dialog>
          </div>
        </div>
      </section>
    </main>
  );
}
