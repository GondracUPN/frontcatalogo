"use client";
import React from "react";
import { listSalePlaces, type SalePlaceOptions } from "../../actions";

/** Misma normalización que el backend: sin mayúsculas, tildes, signos ni prefijo «CC». */
export function salePlaceKey(value: unknown) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}+/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^(?:centro comercial|c c|cc|mall)\s+/, "")
    .trim();
}

// Si no se pueden cargar las opciones: solo texto libre (una tienda nunca debe ver Almacén).
const FALLBACK: SalePlaceOptions = { fixed: [], warehouse: false, frequent: [] };

// Sin caché entre aperturas: las opciones dependen de la cuenta (Macsomenos o vendedor externo)
// y una caché de módulo sobreviviría a un cambio de sesión en la misma pestaña.
function loadOptions() {
  return listSalePlaces().catch(() => FALLBACK);
}

type Props = {
  placeType: string;
  location: string;
  onChange: (placeType: "" | "almacen" | "otro", location: string) => void;
  emptyLabel?: string;
  otherLabel?: string;
  selectClassName: string;
  inputClassName: string;
  labelClassName: string;
  placeholder?: string;
  disabled?: boolean;
};

/**
 * Selector «Lugar de venta»: Almacén, Delivery, Shalom, los lugares con más
 * de 10 ventas y «Otro lado» (texto libre). Se guarda como antes:
 * almacen, o bien otro + nombre del lugar.
 * Vendedor externo (warehouse=false): se escribe dónde se vendió; sus lugares
 * con más de 10 ventas aparecen como opciones rápidas.
 */
export default function SalePlaceField({ placeType, location, onChange, emptyLabel = "-", otherLabel = "Otro lado", selectClassName, inputClassName, labelClassName, placeholder = "Ej: Miraflores, Jockey Plaza...", disabled }: Props) {
  const [options, setOptions] = React.useState<SalePlaceOptions | null>(null);
  const [custom, setCustom] = React.useState(false);
  React.useEffect(() => {
    let alive = true;
    loadOptions().then((value) => { if (alive) setOptions(value); });
    return () => { alive = false; };
  }, []);
  const loaded = options || FALLBACK;
  const freeText = options?.warehouse === false;

  const named = React.useMemo(() => {
    const seen = new Set<string>();
    return [...loaded.fixed, ...loaded.frequent.map((place) => place.name)].filter((name) => {
      const key = salePlaceKey(name);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [loaded]);

  const preset = placeType === "otro" && !custom ? named.find((name) => salePlaceKey(name) === salePlaceKey(location)) : undefined;
  const value = placeType === "almacen" ? "almacen" : preset ? `place:${preset}` : placeType === "otro" ? "otro" : "";

  const select = (next: string) => {
    if (next.startsWith("place:")) {
      setCustom(false);
      onChange("otro", next.slice(6));
    } else if (next === "otro") {
      setCustom(true);
      onChange("otro", preset ? "" : location);
    } else {
      setCustom(false);
      onChange(next as "" | "almacen", "");
    }
  };

  if (!options) {
    return <select disabled className={selectClassName}><option>Cargando…</option></select>;
  }

  // Vendedor externo sin lugares frecuentes todavía: solo el texto de dónde se vendió.
  if (freeText && !named.length) {
    return (
      <input
        value={placeType === "otro" ? location : ""}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value.trim() ? "otro" : "", e.target.value)}
        className={inputClassName}
        placeholder={placeholder}
        aria-label="Lugar de venta"
      />
    );
  }

  return (
    <>
      <select value={value} disabled={disabled} onChange={(e) => select(e.target.value)} className={selectClassName}>
        <option value="">{emptyLabel}</option>
        {!freeText && <option value="almacen">Almacén</option>}
        {named.map((name) => <option key={name} value={`place:${name}`}>{name}</option>)}
        <option value="otro">{otherLabel}</option>
      </select>
      {value === "otro" && (
        <>
          <label className={labelClassName}>Ubicación de la venta</label>
          <input value={location} disabled={disabled} onChange={(e) => onChange("otro", e.target.value)} className={inputClassName} placeholder={placeholder} />
        </>
      )}
    </>
  );
}
