import "./globals.css";
import type { ReactNode } from "react";
export const metadata = { title: "RésaResto" };
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="bg-background text-foreground">{children}</body>
    </html>
  );
}
