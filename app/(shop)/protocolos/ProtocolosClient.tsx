"use client";

import { useSearchParams } from "next/navigation";
import { Protocols } from "@/components/protocolos/Protocols";

/**
 * useSearchParams funciona en el render del servidor porque la página envuelve
 * este componente en <Suspense>; no hace falta esperar a montar en el cliente.
 */
export default function ProtocolosClient() {
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("q") ?? "";

  return (
    <div className="flex flex-col min-h-screen px-3 md:px-6 pt-4 md:pt-8">
      <div className="w-full py-3 md:py-6">
        <h1 className="text-lg md:text-2xl lg:text-3xl font-bold text-zinc-400">
          CISnatura /{" "}
          <span className="font-normal">
            {searchQuery ? `Resultados para "${searchQuery}"` : "Protocolos"}
          </span>
        </h1>
      </div>
      {/* key: una búsqueda nueva reinicia página y filtros del listado */}
      <Protocols key={searchQuery} searchQuery={searchQuery} />
    </div>
  );
}
