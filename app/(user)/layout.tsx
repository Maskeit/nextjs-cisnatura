import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Mi Cuenta - Cisnatura",
  description: "Gestiona tu perfil, órdenes y preferencias en Cisnatura",
  robots: { index: false, follow: false },
};

export default function UserLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <Navbar />
      <main className="flex flex-col lg:max-w-[2000px] min-h-screen mx-auto px-8">
        {children}
      </main>
      <Footer />
    </>
  );
}
