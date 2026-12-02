"use server";

import { cookies } from "next/headers";
import { revalidateTag } from "next/cache";

function apiBase() {
  const raw = process.env.API_BASE_URL || "http://127.0.0.1:3101";
  return raw.trim().replace(/\/+$/, "");
}

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function call<T>(path: string, init: RequestInit = {}): Promise<ActionResult<T>> {
  const token = (await cookies()).get("token")?.value;
  if (!token) return { ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." };
  try {
    const res = await fetch(`${apiBase()}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(init.headers || {}) },
      cache: "no-store",
    });
    const text = await res.text();
    let json: any = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {}
    if (!res.ok) {
      if (res.status === 401) return { ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." };
      if (res.status === 403) return { ok: false, error: String(json?.message || "No tienes permiso para esta acción.") };
      const message = Array.isArray(json?.message) ? json.message.join("; ") : json?.message;
      return { ok: false, error: res.status >= 500 ? "Error del servidor. Inténtalo de nuevo." : String(message || `Error ${res.status}`) };
    }
    return { ok: true, data: json as T };
  } catch {
    return { ok: false, error: "No se pudo conectar con el servidor." };
  }
}

const enc = encodeURIComponent;

// ----- Perfil del vendedor externo -----
export type SellerProfile = { username: string; whatsappPhone: string; whatsappMessage: string; skuPrefix: string; pickupPoint: string };

/** Código de SKU del inventario del vendedor (vacío para admin y afiliados). */
export async function getSellerSkuPrefixAction() {
  const result = await call<{ skuPrefix: string }>("/admin/seller/sku-prefix");
  return result.ok ? result.data.skuPrefix || "" : "";
}

export async function getSellerProfileAction() {
  return call<SellerProfile>("/admin/seller/profile");
}

export async function saveSellerProfileAction(body: { whatsappPhone: string; whatsappMessage: string; skuPrefix: string; pickupPoint: string }) {
  const result = await call<SellerProfile>("/admin/seller/profile", { method: "POST", body: JSON.stringify(body) });
  // El WhatsApp y el punto de recojo del vendedor se muestran en sus productos publicados: se refresca el catálogo.
  if (result.ok) revalidateTag("catalog-products");
  return result;
}

// ----- Equipo del vendedor externo -----
export type TeamMember = { id: number; username: string; createdAt?: string };

export async function listTeamAction() {
  return call<{ items: TeamMember[] }>("/admin/seller/team");
}

export async function createTeamMemberAction(body: { username: string; password: string }) {
  return call<TeamMember>("/admin/seller/team", { method: "POST", body: JSON.stringify(body) });
}

export async function deleteTeamMemberAction(id: number) {
  return call<{ ok: true }>(`/admin/seller/team/${enc(String(id))}/delete`, { method: "POST", body: "{}" });
}

// ----- Solicitudes de eliminación (las aprueba el admin o el vendedor externo dueño) -----
export type DeleteRequest = {
  id: string;
  action: "delete" | "unpublish";
  sku: string | null;
  product_title: string;
  requested_by_name: string | null;
  reason: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
};

export async function listDeleteRequestsAction() {
  return call<{ items: DeleteRequest[] }>("/admin/delete-requests?status=pending");
}

export async function resolveDeleteRequestAction(id: string, decision: "approve" | "reject") {
  const result = await call<{ ok: true }>(`/admin/delete-requests/${enc(id)}/${decision}`, { method: "POST", body: "{}" });
  if (result.ok && decision === "approve") revalidateTag("catalog-products");
  return result;
}
