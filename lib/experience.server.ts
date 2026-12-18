import { cookies, draftMode } from "next/headers";
import { cache } from "react";
import { DEFAULT_EXPERIENCE, EXPERIENCE_PREVIEW_COOKIE, EXPERIENCE_TAG, normalizeExperience, parseExperienceCode, type ExperienceFlags } from "./experience";

function apiBase() {
  const raw = process.env.API_BASE_URL || "http://127.0.0.1:3101";
  return raw.trim().replace(/\/+$/, "");
}

export type ExperienceState = { flags: ExperienceFlags; preview: boolean };

/**
 * Mejoras publicadas: la misma versión para visitantes y buscadores. Lectura en
 * caché (no vuelve dinámicas las páginas) y con tiempo límite; ante cualquier
 * error, la presentación anterior.
 */
async function publishedFlags(): Promise<ExperienceFlags> {
  try {
    const res = await fetch(`${apiBase()}/site/experience`, {
      next: { revalidate: 300, tags: [EXPERIENCE_TAG] },
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) return { ...DEFAULT_EXPERIENCE };
    const data = (await res.json()) as { flags?: unknown };
    return normalizeExperience(data?.flags);
  } catch {
    return { ...DEFAULT_EXPERIENCE };
  }
}

/**
 * Estado de las mejoras para esta renderización. La vista previa privada solo
 * existe con Draft Mode, que únicamente activa un administrador: esas
 * respuestas no se guardan en la caché pública y llevan noindex.
 */
export const getExperience = cache(async (): Promise<ExperienceState> => {
  const flags = await publishedFlags();
  let preview = false;
  try {
    preview = (await draftMode()).isEnabled;
  } catch {
    preview = false;
  }
  if (!preview) return { flags, preview: false };
  const draft = parseExperienceCode((await cookies()).get(EXPERIENCE_PREVIEW_COOKIE)?.value);
  return { flags: draft || flags, preview: true };
});

export async function getExperienceFlags() {
  return (await getExperience()).flags;
}
