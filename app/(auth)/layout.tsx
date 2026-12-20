import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cisnatura - Autenticación",
  description: "Inicia sesión o regístrate en Cisnatura",
  robots: { index: false, follow: false },
};

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="min-h-screen flex flex-col">{children}</div>;
}
