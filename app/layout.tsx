import type { Metadata } from "next";
import "@/app/globals.css";
import { SITE_URL } from "@/lib/Hosts";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  // Base para resolver canonical, Open Graph y demás URLs relativas de metadata.
  metadataBase: new URL(SITE_URL),
  title: "Cisnatura - Productos Naturales",
  description: "Tienda de productos naturales, herbolaria y homeopatía",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className="antialiased">
        {/* Un solo ThemeProvider y Toaster para toda la app: no se desmontan al
            cambiar de grupo de rutas (login → tienda) y no se pierden los toasts. */}
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
