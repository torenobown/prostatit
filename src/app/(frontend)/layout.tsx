import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource/pt-serif/400.css";
import "../globals.css";
import "../site.css";

export const metadata: Metadata = {
  title: { default: "Интим-услуги Белгород · Линия", template: "%s · Линия" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" data-scroll-behavior="smooth">
      <body>
        <a className="skip-link" href="#content">Перейти к содержанию</a>
        {children}
      </body>
    </html>
  );
}
