import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminNav } from "@/components/admin/AdminNav";
import { ADMIN_URL } from "@/lib/Hosts";

// Estas páginas solo se sirven en el subdominio del panel (ver proxy.ts).
export const metadata: Metadata = {
  metadataBase: new URL(ADMIN_URL),
  title: {
    default: "Panel de administración - Cisnatura",
    template: "%s | Admin Cisnatura",
  },
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <AdminHeader />
      <main className="flex flex-col lg:max-w-[2000px] w-full min-h-screen mx-auto px-8">
        <AdminNav />
        {children}
      </main>
    </>
  );
}
