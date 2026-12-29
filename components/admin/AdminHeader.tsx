"use client";

import Link from "next/link";
import Image from "next/image";
import { ExternalLink, LogOut, UserCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/ModeToggle";
import { useAuth } from "@/hooks/useAuth";
import { ADMIN_ROUTES, siteUrl } from "@/lib/Hosts";

/**
 * Encabezado del panel (subdominio admin). No usa el Navbar de la tienda:
 * sus enlaces relativos (/carrito, /perfil) no existen en este subdominio.
 */
export function AdminHeader() {
  const { user, isLoading, logout } = useAuth();

  return (
    <header className="w-full flex justify-center bg-white dark:bg-muted/30 z-50 shadow-md">
      <nav className="max-w-[2000px] w-full py-3 px-8 flex items-center justify-between gap-4" aria-label="Panel de administración">
        <Link href={ADMIN_ROUTES.home} className="flex items-center gap-3 flex-shrink-0" aria-label="Inicio del panel">
          <Image src="/logocis.svg" alt="Cisnatura Logo" width={150} height={50} className="h-12 w-auto" priority />
          <span className="hidden sm:inline text-sm font-semibold text-muted-foreground">Panel de administración</span>
        </Link>

        <div className="flex items-center gap-2">
          {/* Reservar el espacio mientras se hidrata para evitar saltos de layout */}
          <span className="hidden md:flex items-center gap-2 text-sm text-muted-foreground min-w-0 max-w-64">
            {!isLoading && user && (
              <>
                <UserCircle className="h-4 w-4 flex-shrink-0" />
                <span className="truncate">{user.full_name || user.email}</span>
              </>
            )}
          </span>
          <Button asChild variant="ghost" size="sm">
            <a href={siteUrl("/")}>
              <ExternalLink className="h-4 w-4" />
              <span className="hidden sm:inline">Ir a la tienda</span>
            </a>
          </Button>
          <ModeToggle />
          <Button variant="outline" size="sm" onClick={logout} disabled={isLoading || !user}>
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Cerrar sesión</span>
          </Button>
        </div>
      </nav>
    </header>
  );
}
