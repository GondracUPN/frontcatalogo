"use server";

import { cookies } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";
import { EXPERIENCE_TAG, normalizeExperience, type ExperienceFlags } from "@/lib/experience";

function apiBase() {
  const raw = process.env.API_BASE_URL || "http://127.0.0.1:3101";
  return raw.trim().replace(/\/+$/, "");
}

export type ExperienceSettings = ExperienceFlags & { updatedAt: string | null; updatedBy: string | null };
type Result<T> = { ok: true; data: T } | { ok: false; error: string };

async function call(path: string, init: RequestInit = {}): Promise<Result<ExperienceSettings>> {
  const token = (await cookies()).get("token")?.value;
  if (!token) return { ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." };
  try {
    const res = await fetch(`${apiBase()}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(init.headers || {}) },
      cache: "no-store",
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : {};
    if (!res.ok) {
      if (res.status === 401) return { ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." };
      if (res.status === 403) return { ok: false, error: "Solo un administrador puede cambiar esta configuración." };
      if (res.status === 404) return { ok: false, error: "El servidor todavía no tiene esta función. Despliega primero el backend." };
      const message = Array.isArray(json?.message) ? json.message.join("; ") : json?.message;
      return { ok: false, error: String(message || `Error ${res.status}`) };
    }
    const settings = json?.settings || {};
    return {
      ok: true,
      data: { ...normalizeExperience(settings), updatedAt: settings.updatedAt || null, updatedBy: settings.updatedBy || null },
    };
  } catch {
    return { ok: false, error: "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo otra vez." };
  }
}

export async function getExperienceSettingsAction() {
  return call("/admin/experience");
}

export async function saveExperienceSettingsAction(flags: ExperienceFlags) {
  const result = await call("/admin/experience", { method: "PUT", body: JSON.stringify({ flags: normalizeExperience(flags) }) });
  if (result.ok) {
    // Todas las páginas públicas (y sus metadatos) se regeneran con la nueva configuración.
    revalidateTag(EXPERIENCE_TAG);
    revalidatePath("/", "layout");
  }
  return result;
}
