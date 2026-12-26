"use client";
import React from "react";
import { saleDeliveryHint, type SaleDeliveryHint } from "../../actions";
import { salePlaceKey } from "./SalePlaceField";

type Props = {
  value: string;
  onChange: (value: string) => void;
  /** Contacto del comprador: con él se busca el costo de su solicitud web. */
  contact?: string;
  productId?: string;
  placeType: string;
  location: string;
  /** Venta ya registrada: se respeta su monto hasta que cambie el lugar. */
  registeredSale?: boolean;
  disabled?: boolean;
  labelClassName: string;
  inputClassName: string;
};

/**
 * «Entrega cobrada»: lo que paga el cliente por la entrega. Va aparte del precio y viaja a Servicios
 * como valor extra. Se propone sola (lugar con tarifa o solicitud web) hasta que alguien la escribe;
 * al cambiar a un centro comercial se pone su tarifa, y siempre se puede corregir, incluso a 0.
 */
export default function DeliveryCostField({ value, onChange, contact = "", productId, placeType, location, registeredSale = false, disabled, labelClassName, inputClassName }: Props) {
  const id = React.useId();
  const [hint, setHint] = React.useState<SaleDeliveryHint>({ rates: [], request: null });
  const [loaded, setLoaded] = React.useState(false);
  const touched = React.useRef(registeredSale);
  const digits = contact.replace(/\D+/g, "");
  const phone = digits.length >= 9 ? digits.slice(-9) : "";

  React.useEffect(() => {
    let alive = true;
    const timer = window.setTimeout(() => {
      saleDeliveryHint(phone, productId).then((next) => { if (alive) { setHint(next); setLoaded(true); } }).catch(() => {});
    }, phone ? 400 : 0);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [phone, productId]);

  const request = phone ? hint.request : null;
  const place = placeType === "otro" ? salePlaceKey(location) : placeType;
  const rateOf = (key: string) => hint.rates.find((mall) => salePlaceKey(mall.name) === key)?.cost;
  const rate = rateOf(place);
  const suggested = request?.registered || placeType === "almacen" ? "" : rate !== undefined ? String(rate) : request && request.cost > 0 ? String(request.cost) : "";

  const latest = React.useRef(onChange);
  const lastPlace = React.useRef(place);
  const syncPlace = () => {
    if (!loaded) return;
    if (lastPlace.current !== place) {
      const previousRate = rateOf(lastPlace.current);
      // Lugar nuevo con tarifa o sin entrega, o monto que era la tarifa del lugar anterior: se vuelve a proponer.
      if (rate !== undefined || place === "almacen" || (previousRate !== undefined && value !== "" && Number(value) === previousRate)) touched.current = false;
      lastPlace.current = place;
    }
    if (!touched.current) latest.current(suggested);
  };
  const sync = React.useRef(syncPlace);
  React.useEffect(() => { latest.current = onChange; sync.current = syncPlace; });
  React.useEffect(() => { sync.current(); }, [loaded, place, suggested]);

  const note = !request ? ""
    : request.registered ? `La entrega de la solicitud ${request.number} ya se anotó en otra venta de este cliente.`
    : request.pickup ? `Solicitud ${request.number}: recojo en almacén, sin costo.`
    : `Solicitud ${request.number}: ${request.place || "entrega"}, ${request.cost > 0 ? `S/ ${request.cost.toFixed(2)}` : "costo por calcular"}.`;

  return (
    <div className="mb-4">
      <label htmlFor={id} className={labelClassName}>Entrega cobrada (S/)</label>
      <input
        id={id}
        type="number"
        min="0"
        step="0.01"
        inputMode="decimal"
        value={value}
        disabled={disabled}
        onChange={(event) => { touched.current = true; lastPlace.current = place; onChange(event.target.value); }}
        className={inputClassName}
        placeholder="Vacío si no hubo entrega"
        aria-describedby={`${id}-help`}
      />
      <p id={`${id}-help`} className="mt-1 text-xs text-gray-500">
        {note && <span className="block text-gray-700">{note}</span>}
        No la sumes al precio: va a Servicios como valor aparte.
      </p>
    </div>
  );
}
