"use client";

import React from "react";
import dynamic from "next/dynamic";
import { AppointmentForm, emptyForm as emptyAppointmentForm } from "../solicitudes/AppointmentsAgenda";
import { ReservationForm, emptyReservationForm } from "../solicitudes/ReservationsPanel";

const PublishModal = dynamic(() => import("./PublishModal"), { ssr: false });

type Action = "cita" | "reserva" | "accesorio";

const ACTIONS: Array<{ id: Action; title: string; hint: string; icon: string }> = [
  { id: "cita", title: "Agendar cita", hint: "En almacén o de entrega", icon: "📅" },
  { id: "reserva", title: "Reservar equipo", hint: "Adelanto y plazo de pago", icon: "🔒" },
  { id: "accesorio", title: "Registrar accesorio", hint: "Nuevo accesorio al inventario", icon: "🎧" },
];

/** Accesos rápidos del panel: cita, reserva o accesorio sin entrar a Solicitudes. */
export default function QuickAccessButton() {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [action, setAction] = React.useState<Action | null>(null);
  const [notice, setNotice] = React.useState("");

  React.useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  React.useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const start = (next: Action) => { setMenuOpen(false); setAction(next); };
  const close = React.useCallback(() => setAction(null), []);
  const done = (message: string) => { setAction(null); setNotice(message); };

  return (
    <>
      <button type="button" onClick={() => setMenuOpen(true)} className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
        Accesos rápidos
      </button>

      {menuOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={() => setMenuOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label="Accesos rápidos" onClick={(event) => event.stopPropagation()} className="w-full max-w-md space-y-3 rounded-t-2xl bg-white p-4 shadow-xl sm:rounded-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Accesos rápidos</h2>
              <button type="button" onClick={() => setMenuOpen(false)} aria-label="Cerrar" className="min-h-11 min-w-11 text-xl text-gray-500">×</button>
            </div>
            <div className="grid gap-2">
              {ACTIONS.map((item) => (
                <button key={item.id} type="button" onClick={() => start(item.id)} className="flex min-h-14 items-center gap-3 rounded-xl border border-gray-200 px-4 py-3 text-left hover:border-gray-900 hover:bg-gray-50">
                  <span aria-hidden="true" className="text-2xl">{item.icon}</span>
                  <span>
                    <span className="block font-semibold text-gray-900">{item.title}</span>
                    <span className="block text-sm text-gray-600">{item.hint}</span>
                  </span>
                </button>
              ))}
            </div>
            <a href="/servmacso10/solicitudes" className="block text-center text-sm text-blue-700 underline">Ver agenda y reservas en Solicitudes</a>
          </div>
        </div>
      )}

      {action === "cita" && <AppointmentForm id={null} initial={emptyAppointmentForm} onClose={close} onSaved={() => done("Cita agendada.")} />}
      {action === "reserva" && (
        <ReservationForm
          id={null}
          initial={emptyReservationForm}
          onClose={close}
          onSaved={() => {
            // El equipo reservado cambia de estado en Inventario y puede salir del catálogo.
            window.dispatchEvent(new Event("staged-products-updated"));
            window.dispatchEvent(new Event("catalog-products-updated"));
            done("Equipo reservado.");
          }}
        />
      )}
      {action === "accesorio" && (
        <PublishModal
          item={{ category: "accesorios", sale_type: "VENTA_SIMPLE", images: [], stock: 1 }}
          onClose={close}
          onSaved={() => {
            window.dispatchEvent(new Event("staged-products-updated"));
            window.dispatchEvent(new Event("catalog-products-updated"));
            done("Accesorio registrado.");
          }}
        />
      )}

      {notice && (
        <div role="status" className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full bg-gray-900 px-4 py-2 text-sm font-semibold text-white shadow-lg">
          {notice}
        </div>
      )}
    </>
  );
}
