import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Guardados del panel (promociones, editar y publicar productos) por fetch en vez de server action:
// las server actions de una página se ejecutan de una en una y, si revalidan, vuelven a renderizar
// todo el panel (inventario + catálogo completos). Por aquí cada guardado va en paralelo y solo
// invalida la caché pública. La autorización la sigue haciendo el backend con el token.

function apiBase() {
  const raw = process.env.API_BASE_URL || "http://127.0.0.1:3101";
  return raw.trim().replace(/\/+$/, "");
}

const ID = /^[A-Za-z0-9_-]{1,64}$/;

type Op = "promotion" | "update" | "publish" | "create";

function target(op: Op, id: string): { path: string; method: string; revalidate: boolean } | null {
  if (op === "create") return { path: "/admin/staged/manual", method: "POST", revalidate: false };
  if (!ID.test(id)) return null;
  const safe = encodeURIComponent(id);
  if (op === "promotion") return { path: `/admin/public/${safe}/promotion`, method: "POST", revalidate: true };
  if (op === "update") return { path: `/admin/staged/${safe}`, method: "PUT", revalidate: false };
  if (op === "publish") return { path: `/admin/staged/${safe}/publish`, method: "POST", revalidate: true };
  return null;
}

// Misma protección CSRF que Next aplica a las server actions: el Origin debe ser este sitio.
// Se compara con el host real (x-forwarded-host detrás del proxy de despliegue).
function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  let originHost = "";
  try { originHost = new URL(origin).host; } catch { return false; }
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").split(",")[0].trim();
  return Boolean(host) && originHost === host;
}

export async function POST(req: NextRequest) {
  const headers = { "Cache-Control": "private, no-store" };
  if (!sameOrigin(req)) return NextResponse.json({ ok: false, error: "Origen no permitido" }, { status: 403, headers });
  // Exigir JSON obliga a un preflight CORS a cualquier petición desde otro sitio.
  if (!String(req.headers.get("content-type") || "").toLowerCase().startsWith("application/json")) {
    return NextResponse.json({ ok: false, error: "Formato no admitido" }, { status: 415, headers });
  }
  const token = req.cookies.get("token")?.value;
  if (!token) return NextResponse.json({ ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." }, { status: 401 });

  const payload = await req.json().catch(() => null);
  const op = String(payload?.op || "") as Op;
  const dest = target(op, String(payload?.id || ""));
  if (!dest) return NextResponse.json({ ok: false, error: "Operación no válida" }, { status: 400 });

  try {
    const res = await fetch(`${apiBase()}${dest.path}`, {
      method: dest.method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload?.body ?? {}),
      cache: "no-store",
    });
    const text = await res.text().catch(() => "");
    let json: any = null;
    try { json = text ? JSON.parse(text) : null; } catch {}
    if (!res.ok) {
      // Mismo formato de error que apiFetch en las server actions.
      const message = Array.isArray(json?.message) ? json.message.join("; ") : json?.message;
      const detail = String(message || json?.error || text || "").trim();
      return NextResponse.json({ ok: false, error: `API ${dest.path} ${res.status}${detail ? `: ${detail}` : ""}` }, { status: 200 });
    }
    if (dest.revalidate) revalidateTag("catalog-products");
    return NextResponse.json({ ok: true, data: json });
  } catch {
    return NextResponse.json({ ok: false, error: "No se pudo contactar con el servidor" }, { status: 200 });
  }
}
