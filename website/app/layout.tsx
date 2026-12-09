import type { Metadata } from "next";
import "./globals.css";
import { pairFor } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "Misfit Gang — Archivo",
  description:
    "El archivo fotográfico de Misfit Gang. Sube fotos desde aquí y aparecen en la app de todos.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={pairFor("bold")}>
      <body className="font-body min-h-dvh antialiased">{children}</body>
    </html>
  );
}
