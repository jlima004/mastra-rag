import "@fontsource/dm-mono/latin-400.css";
import Script from "next/script";
import "./globals.css";

const title = "Lastro LGPD · Pesquisa em proteção de dados";
const description =
  "Consulte a Lei Geral de Proteção de Dados e as resoluções da ANPD com referências aos documentos oficiais.";

export const metadata = {
  title,
  description,
  robots: { index: false, follow: false },
  openGraph: { title, description, type: "website", locale: "pt_BR" },
  other: { "page-type": "software", "site-kind": "software" },
};
export const viewport = { themeColor: "#eef0f3", viewportFit: "cover" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      data-type="software"
      data-buttons="arrow"
      data-radius="soft"
      data-motion=""
      suppressHydrationWarning
    >
      <head>
        <link rel="stylesheet" href="/assets/motion/motion.css" />
        <script
          dangerouslySetInnerHTML={{
            __html: `document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700)`,
          }}
        />
      </head>
      <body>
        {/* Lastro LGPD · software · cool-grey-cobalt · Instrument Sans / DM Mono · arc · arrow · collage · cursor-spotlight */}
        {children}
        <Script type="module" src="/assets/motion/motion.js" />
        <Script type="module" src="/assets/moments/moments.js" />
      </body>
    </html>
  );
}
