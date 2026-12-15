"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Brand, Brasilia } from "./identity";
import "./login.css";

export function Login({ error }: { error: boolean }) {
  const [dark, setDark] = useState(false);
  useEffect(
    () =>
      setDark(
        localStorage.theme === "dark" ||
          (!localStorage.theme &&
            matchMedia("(prefers-color-scheme: dark)").matches),
      ),
    [],
  );
  const themeLabel = dark ? "Tema claro" : "Tema escuro";
  return (
    <main className={dark ? "dark" : ""}>
      <section
        className="hero hero--split login"
        data-enter=""
        aria-labelledby="login-title"
      >
        <div className="wrap">
          <div className="hero-text">
            <header className="login-bar">
              <a className="skip-link" href="#entrar">
                Ir para o acesso
              </a>

              <Brand />
              <button
                className="icon"
                aria-label={themeLabel}
                title={themeLabel}
                onClick={() => {
                  localStorage.theme = dark ? "light" : "dark";
                  setDark(!dark);
                }}
              >
                {dark ? <Sun size={20} /> : <Moon size={20} />}
              </button>
            </header>

            <div className="login-content">
              <div className="login-intro">
                <h1 id="login-title" data-enter-whole="">
                  Entenda a LGPD com base em <span>fontes oficiais.</span>
                </h1>
                <p className="hero__lead">
                  Pesquise a legislação brasileira de proteção de dados em
                  linguagem natural e consulte os artigos e documentos que
                  fundamentam cada resposta.
                </p>
              </div>
              <div
                className="login-panel"
                role="region"
                aria-labelledby="login-access"
              >
                <Brasilia />
                <h2 id="login-access">Acesse o Lastro LGPD</h2>
                <button
                  className="btn"
                  id="entrar"
                  aria-describedby={error ? "login-error" : undefined}
                  onClick={() => location.assign("/auth/google")}
                >
                  <img src="/google/g.svg" width="20" height="20" alt="" />
                  Continuar com o Google
                </button>
                {error && (
                  <p role="alert" id="login-error">
                    Não foi possível entrar. Tente novamente.
                  </p>
                )}
              </div>
              <ul className="login-benefits">
                <li>
                  <strong>Pesquisa inteligente</strong>
                  Faça perguntas sobre a LGPD e as resoluções da ANPD.
                </li>
                <li>
                  <strong>Evidências verificáveis</strong>
                  Consulte os trechos originais e suas referências.
                </li>
                <li>
                  <strong>Conexões normativas</strong>
                  Explore relações entre leis e regulamentações.
                </li>
              </ul>
            </div>

            <footer>
              Ferramenta de apoio à pesquisa documental. Não substitui
              orientação jurídica profissional.
            </footer>
          </div>
        </div>
      </section>
    </main>
  );
}
