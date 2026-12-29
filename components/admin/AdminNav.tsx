"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Package, ShoppingBag, Users, Settings, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { ADMIN_INTERNAL_PREFIX, ADMIN_ROUTES, matchesRoute } from "@/lib/Hosts";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";

const ADMIN_MENU_ITEMS = [
  { title: "Productos", href: ADMIN_ROUTES.products, icon: Package },
  { title: "Protocolos", href: ADMIN_ROUTES.protocols, icon: BookOpen },
  { title: "Órdenes", href: ADMIN_ROUTES.orders, icon: ShoppingBag },
  { title: "Usuarios", href: ADMIN_ROUTES.users, icon: Users },
  { title: "Configuración", href: ADMIN_ROUTES.configuration, icon: Settings },
] as const;

export function AdminNav() {
  const rawPathname = usePathname() ?? "";
  // Con la reescritura del proxy el navegador muestra /productos; por si se
  // renderiza con la ruta interna (/admin/productos) se normaliza igual.
  const pathname = matchesRoute(rawPathname, ADMIN_INTERNAL_PREFIX)
    ? rawPathname.slice(ADMIN_INTERNAL_PREFIX.length) || "/"
    : rawPathname;

  return (
    <div className="w-full pt-6 pb-4 border-b overflow-x-auto">
      <NavigationMenu>
        <NavigationMenuList>
          {ADMIN_MENU_ITEMS.map(({ title, href, icon: Icon }) => {
            const isActive = matchesRoute(pathname, href);
            return (
              <NavigationMenuItem key={href}>
                <NavigationMenuLink asChild>
                  <Link
                    href={href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      navigationMenuTriggerStyle(),
                      "gap-2",
                      isActive && "bg-accent text-accent-foreground",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {title}
                  </Link>
                </NavigationMenuLink>
              </NavigationMenuItem>
            );
          })}
        </NavigationMenuList>
      </NavigationMenu>
    </div>
  );
}
