import { NextRequest, NextResponse } from "next/server";
import { draftMode } from "next/headers";
import { requireAdmin } from "../admin/_admin-auth";
import { EXPERIENCE_PREVIEW_COOKIE, parseExperienceCode } from "@/lib/experience";
import { safeInternalPath } from "@/lib/safe-redirect";

export const dynamic = "force-dynamic";

/**
 * Vista previa privada de «Experiencia de compra y SEO».
 * - ?flags=p1d0h1f0&next=/product/x → solo un administrador: activa Draft Mode
 *   (respuestas sin caché pública) y guarda las mejoras elegidas en una cookie.
 * - ?exit=1 → vuelve a la versión publicada. Salir no requiere sesión.
 */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const next = safeInternalPath(url.searchParams.get("next") || "/", url.origin, "/");
  const target = new URL(next, url.origin);

  if (url.searchParams.get("exit")) {
    (await draftMode()).disable();
    const response = NextResponse.redirect(new URL(url.searchParams.get("next") ? next : "/servmacso10/configuracion/experiencia", url.origin));
    response.cookies.set(EXPERIENCE_PREVIEW_COOKIE, "", { path: "/", maxAge: 0 });
    return response;
  }

  const denied = await requireAdmin(req);
  if (denied) return denied;
  const flags = parseExperienceCode(url.searchParams.get("flags"));
  if (!flags) return NextResponse.json({ ok: false, message: "flags inválido" }, { status: 400 });

  (await draftMode()).enable();
  const response = NextResponse.redirect(target);
  response.cookies.set(EXPERIENCE_PREVIEW_COOKIE, url.searchParams.get("flags") || "", {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: url.protocol === "https:",
    maxAge: 60 * 60 * 4,
  });
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}
