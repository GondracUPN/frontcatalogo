// Fechas de la temática de Año Nuevo, en hora de Lima (UTC-5, sin horario de verano).
const LIMA = 5 * 3600 * 1000;

/** Año que se celebra: desde noviembre es el siguiente; el resto del año, el actual. */
export function campaignYear(now = Date.now()) {
  const lima = new Date(now - LIMA);
  return lima.getUTCMonth() >= 10 ? lima.getUTCFullYear() + 1 : lima.getUTCFullYear();
}

export type NewYearCount = { year: number; done: boolean; days: number; hours: number; minutes: number; seconds: number };

/** Tiempo hasta la medianoche del 1 de enero. Pasada esa hora, `done` (no salta al año siguiente). */
export function newYearCount(now = Date.now()): NewYearCount {
  const year = campaignYear(now);
  const left = Math.max(0, Math.floor((Date.UTC(year, 0, 1) + LIMA - now) / 1000));
  return { year, done: left === 0, days: Math.floor(left / 86400), hours: Math.floor(left / 3600) % 24, minutes: Math.floor(left / 60) % 60, seconds: left % 60 };
}
