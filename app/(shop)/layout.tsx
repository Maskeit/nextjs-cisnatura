import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CookieConsent from "@/components/CookieConsent";

export default function ShopLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <Navbar />
      <main className="flex flex-col lg:max-w-[2000px] min-h-screen mx-auto px-2">
        {children}
      </main>
      <Footer />
      <CookieConsent />
    </>
  );
}
