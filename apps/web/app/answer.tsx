import { Copy, ExternalLink, Info } from "lucide-react";
import { useState } from "react";
import { official } from "./url";

// Parse only the Markdown emitted by evidence.ts. Leave unfamiliar content as text.
const citation =
  /^> “([^\n]+)”\n\n\*\*([^\n]+?)\*\* · ([^\n]+?) · \[Fonte oficial\]\(<([^>\n]+)>\) · (passagem \d+–\d+)$/;
const literal = (s: string) => s.replace(/\\(.)/g, "$1");
function Passage({ block }: { block: string }) {
  const match = citation.exec(block);
  if (match) {
    const [, quote, title, article, url, offset] = match;
    if (official(url))
      return (
        <figure>
          <blockquote>“{literal(quote)}”</blockquote>
          <figcaption>
            <strong>{literal(title)}</strong> · {literal(article)} · {offset}
            <a href={url} target="_blank" rel="noreferrer">
              Fonte oficial <ExternalLink size={13} />
            </a>
          </figcaption>
        </figure>
      );
  }
  if (/^(Resposta parcial\.|O contexto recuperado é insuficiente)/.test(block))
    return (
      <div className="notice">
        <Info size={18} />
        {block}
      </div>
    );
  return <p className="whitespace-pre-wrap">{block}</p>;
}
export function Answer({ text }: { text: string }) {
  const [label, setLabel] = useState("Copiar resposta");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setLabel("Copiado");
    } catch {
      setLabel("Não foi possível copiar");
    }
    setTimeout(() => setLabel("Copiar resposta"), 2200);
  }
  return (
    <div className="space-y-4">
      {text.split(/\n\n(?!\*\*)/).map((block, i) => (
        <Passage key={i} block={block} />
      ))}
      <button className="subtle" onClick={copy}>
        <Copy size={15} />
        {label}
      </button>
    </div>
  );
}
