"use client";

import React from "react";
import { getSessionUser } from "../../actions";

export type SellerKind = "admin" | "affiliated" | "external" | "team" | "other";

/**
 * Tipo de cuenta de la sesión actual (admin, afiliado, vendedor externo, equipo).
 * null mientras carga o si no se pudo leer. Se consulta al montar, sin caché entre sesiones.
 */
export function useSellerKind(): SellerKind | null {
  const [kind, setKind] = React.useState<SellerKind | null>(null);
  React.useEffect(() => {
    let alive = true;
    getSessionUser()
      .then((me) => {
        if (!alive || !me) return;
        const isAdmin = String(me.role).toUpperCase() === "ADMIN";
        setKind(me.sellerKind || (isAdmin ? "admin" : me.canViewServiceInventory ? "affiliated" : me.parentUserId ? "team" : "external"));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return kind;
}
