"use client";

// Recargas del panel agrupadas por clave:
// - Peticiones en el mismo instante (p. ej. varios componentes que escuchan el mismo evento tras un
//   guardado) comparten la recarga que acaba de empezar.
// - Si llega una petición cuando la recarga en curso empezó antes (puede traer datos de antes del
//   último guardado), todas las que lleguen mientras tanto comparten UNA recarga posterior.
type Slot = { current: Promise<unknown> | null; next: Promise<unknown> | null; fresh: boolean };
const slots = new Map<string, Slot>();

export function coalesceRefresh<T>(key: string, loader: () => Promise<T>): Promise<T> {
  let slot = slots.get(key);
  if (!slot) {
    slot = { current: null, next: null, fresh: false };
    slots.set(key, slot);
  }
  const s = slot;
  if (s.current && s.fresh) return s.current as Promise<T>;
  if (!s.current) {
    const run: Promise<T> = loader().finally(() => {
      if (s.current === run) s.current = null;
    });
    s.current = run;
    s.fresh = true;
    setTimeout(() => {
      if (s.current === run) s.fresh = false;
    }, 0);
    return run;
  }
  if (!s.next) {
    s.next = s.current.catch(() => undefined).then(() => {
      s.next = null;
      return coalesceRefresh(key, loader);
    });
  }
  return s.next as Promise<T>;
}
