"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { trackCatalogEvent } from "@/lib/analytics";

type Tracking =
  | { event: "click_cta"; cta: "view_catalog" | "view_offers" | "view_macbooks" | "whatsapp"; source: string }
  | { event: "click_budget"; budget: string; source: string }
  | { event: "click_map"; source: string };

/** Enlace interno de la portada comercial que registra su clic en la analítica. */
export function TrackedLink({ href, track, className, children, ...rest }: { href: string; track: Tracking; className?: string; children: ReactNode; "aria-label"?: string }) {
  const { event, ...details } = track;
  return <Link href={href} className={className} {...rest} onClick={() => trackCatalogEvent(event, details)}>{children}</Link>;
}

/** Enlace externo (p. ej. Google Maps) con registro de clic. */
export function TrackedAnchor({ href, track, className, children }: { href: string; track: Tracking; className?: string; children: ReactNode }) {
  const { event, ...details } = track;
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className} onClick={() => trackCatalogEvent(event, details)}>{children}</a>;
}
