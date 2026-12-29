import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SmoothScrollProvider } from "@/components/motion/SmoothScrollProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Motion System · 6 Módulos de Movimiento",
  description:
    "Sistema modular de animaciones (física, geometría y sincronización) con motion/react y Lenis.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
      </body>
    </html>
  );
}
