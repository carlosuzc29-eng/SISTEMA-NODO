import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "sonner";
import { brand } from "@/config/brand";
import { inter, plusJakartaSans, sometypeMono } from "./fonts";


export const metadata: Metadata = {
  title: `${brand.nombre} — Sistema de Control de Producción`,
  description: "Control de producción y flujo de órdenes de trabajo para imprenta",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${inter.variable} ${plusJakartaSans.variable} ${sometypeMono.variable}`}
    >
      <body className="min-h-screen bg-background text-foreground antialiased font-sans selection:bg-[var(--ink-cyan)]/20 selection:text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster
            position="top-right"
            closeButton
            toastOptions={{
              className: "font-sans text-[13px] border border-border shadow-md rounded-xl bg-card text-card-foreground",
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
