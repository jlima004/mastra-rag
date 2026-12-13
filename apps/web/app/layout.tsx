import "@fontsource-variable/manrope";
import "@fontsource-variable/source-serif-4";
import "./globals.css";
export const metadata = {
  title: "Rag-Mastra · Pesquisa documental",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
