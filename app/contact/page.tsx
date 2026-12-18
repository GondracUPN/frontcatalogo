import WhatsAppContactLink from "./WhatsAppContactLink";
import ConsentMap from "./ConsentMap";
import type { Metadata } from "next";
import { WHATSAPP_DISPLAY as PHONE_NUMBER } from "@/lib/store-config";
import { getExperienceFlags } from "@/lib/experience.server";
import { MACSOMENOS_DELIVERY, STORE_LOCATION } from "@/lib/delivery-options";
import DeliveryOptions from "../components/DeliveryOptions";

export async function generateMetadata(): Promise<Metadata> {
  const flags = await getExperienceFlags();
  if (flags.delivery) {
    return {
      title: { absolute: "Recojo de equipos Apple en Surco y entregas en Lima | MACSOMENOS" },
      description: "Coordina el recojo gratis en Jr. Ganimedes 245, Santiago de Surco. Consulta delivery en Lima con pago al recibir o envíos por Shalom previo pago.",
      alternates: { canonical: "/contact" },
    };
  }
  return { title: "Contacto", description: "Contacta a Macsomenos por WhatsApp y consulta la ubicación del almacén.", alternates: { canonical: "/contact" } };
}

const STORAGE_LINK = "https://maps.app.goo.gl/ttGMLJEKx4LEwNet6";
const MAP_EMBED =
  "https://maps.google.com/maps?q=-12.1654307,-76.996673(Macsomenos)&t=&z=20&ie=UTF8&iwloc=&output=embed";

const CONTACT_NOTES = [
  {
    title: "WhatsApp directo",
    text: "Escríbenos para consultar stock, precio, separaciones o coordinaciones.",
  },
  {
    title: "Numero de contacto",
    text: PHONE_NUMBER,
  },
  {
    title: "Almacen",
    text: "Jr. Ganimedes 245, Surco",
  },
];

export default async function ContactPage() {
  const flags = await getExperienceFlags();
  if (flags.delivery) return <ContactWithDelivery />;
  return (
    <div className="px-3 pb-10 pt-4 sm:px-4 sm:pb-14 sm:pt-6">
      <div className="mx-auto max-w-7xl">
        <div className="surface-card-strong soft-outline overflow-hidden px-5 py-6 sm:px-8 sm:py-8">
          <div className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
            <div className="space-y-5">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--foreground-soft)]">
                  Contacto
                </div>
                <h1 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-[color:var(--foreground)] sm:text-4xl">
                  Contacto directo.
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-6 text-[color:var(--foreground-soft)] sm:text-base">
                  Habla con Macsomenos por WhatsApp o revisa la ubicación del almacén.
                </p>
              </div>

              <div className="rounded-[26px] border border-black/6 bg-[linear-gradient(145deg,#121826,#24324a_40%,#8192b4_100%)] p-5 text-white shadow-2xl shadow-slate-900/20 sm:p-6">
                <div className="text-xs font-semibold uppercase tracking-[0.24em] text-white/65">WhatsApp</div>
                <div className="mt-3 text-3xl font-semibold tracking-[-0.05em]">{PHONE_NUMBER}</div>
                <p className="mt-3 text-sm leading-6 text-white/78">
                  Respuesta directa para consultas comerciales.
                </p>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <WhatsAppContactLink />
                  <a
                    href={STORAGE_LINK}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary inline-flex items-center justify-center rounded-full border border-white/22 bg-white/10 px-5 py-3 text-sm font-medium text-white hover:bg-white/14"
                  >
                    Ver almacén
                  </a>
                </div>
              </div>

              <div className="grid gap-3">
                {CONTACT_NOTES.map((card) => (
                  <div key={card.title} className="rounded-[22px] border border-black/6 bg-white/72 p-4">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[color:var(--foreground-soft)]">
                      {card.title}
                    </div>
                    <div className="mt-2 text-base font-medium text-[color:var(--foreground)]">{card.text}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-[26px] border border-black/6 bg-white/72 p-3 sm:p-4">
                <div className="mb-3 px-1">
                  <div className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--foreground-soft)]">
                    Minimapa
                  </div>
                  <div className="mt-2 text-lg font-semibold text-[color:var(--foreground)]">
                    Almacen Macsomenos
                  </div>
                </div>

                <div className="overflow-hidden rounded-[22px] border border-black/6 bg-white">
                  <ConsentMap title="Almacen Macsomenos" src={MAP_EMBED} />
                </div>
              </div>

              <div className="rounded-[26px] border border-black/6 bg-[rgba(248,250,252,0.96)] p-4 sm:p-5">
                <div className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--foreground-soft)]">
                  Ubicacion
                </div>
                <p className="mt-3 text-sm leading-6 text-[color:var(--foreground)]">
                  Puedes abrir la ruta del almacén desde Google Maps con el enlace directo.
                </p>
                <a
                  href={STORAGE_LINK}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center rounded-full border border-black/10 bg-white px-4 py-3 text-sm font-medium text-[color:var(--foreground)] hover:bg-[rgba(248,250,252,0.96)]"
                >
                  Abrir en Google Maps
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// «Información ampliada de entregas»: misma página, con las condiciones oficiales
// centralizadas en lib/delivery-options.ts y el mapa con consentimiento.
function ContactWithDelivery() {
  return (
    <div className="px-3 pb-10 pt-4 sm:px-4 sm:pb-14 sm:pt-6">
      <div className="mx-auto max-w-7xl">
        <div className="surface-card-strong soft-outline overflow-hidden px-5 py-6 sm:px-8 sm:py-8">
          <div className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
            <div className="space-y-5">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--foreground-soft)]">Contacto y entregas</div>
                <h1 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-[color:var(--foreground)] sm:text-4xl">Dónde recoger tu equipo en Surco</h1>
                <p className="mt-3 max-w-xl text-sm leading-6 text-[color:var(--foreground-soft)] sm:text-base">
                  Nuestro almacén está en {STORE_LOCATION.full}. El recojo es gratis. Coordina el horario por WhatsApp antes de venir.
                </p>
              </div>

              <div className="rounded-[26px] border border-black/6 bg-[linear-gradient(145deg,#121826,#24324a_40%,#8192b4_100%)] p-5 text-white shadow-2xl shadow-slate-900/20 sm:p-6">
                <div className="text-xs font-semibold uppercase tracking-[0.24em] text-white/65">WhatsApp</div>
                <div className="mt-3 text-3xl font-semibold tracking-[-0.05em]">{PHONE_NUMBER}</div>
                <p className="mt-3 text-sm leading-6 text-white/78">Consultas de stock, precio, entrega y pago.</p>
                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <WhatsAppContactLink />
                  <a href={STORE_LOCATION.mapUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary inline-flex items-center justify-center rounded-full border border-white/22 bg-white/10 px-5 py-3 text-sm font-medium text-white hover:bg-white/14">
                    Ver cómo llegar
                  </a>
                </div>
              </div>

              <DeliveryOptions source="contact" heading="Opciones de entrega" />

              <section aria-labelledby="delivery-conditions-title" className="rounded-[22px] border border-black/6 bg-white/72 p-4 sm:p-5">
                <h2 id="delivery-conditions-title" className="text-base font-semibold text-[color:var(--foreground)]">Condiciones de cada modalidad</h2>
                <dl className="mt-3 space-y-3 text-sm leading-6">
                  {MACSOMENOS_DELIVERY.map((option) => (
                    <div key={option.key}>
                      <dt className="font-semibold text-[color:var(--foreground)]">{option.title}</dt>
                      <dd className="text-[color:var(--foreground-soft)]">{option.details.join(" ")}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            </div>

            <div className="space-y-4">
              <div className="rounded-[26px] border border-black/6 bg-white/72 p-3 sm:p-4">
                <div className="mb-3 px-1">
                  <h2 className="text-lg font-semibold text-[color:var(--foreground)]">Almacén Macsomenos</h2>
                  <p className="mt-1 text-sm text-[color:var(--foreground-soft)]">{STORE_LOCATION.full}</p>
                </div>
                <div className="overflow-hidden rounded-[22px] border border-black/6 bg-white">
                  <ConsentMap title="Almacén Macsomenos" src={MAP_EMBED} />
                </div>
                <a href={STORE_LOCATION.mapUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center rounded-full border border-black/10 bg-white px-4 py-3 text-sm font-medium text-[color:var(--foreground)] hover:bg-[rgba(248,250,252,0.96)]">
                  Abrir en Google Maps
                </a>
              </div>

              <div className="rounded-[26px] border border-black/6 bg-[rgba(248,250,252,0.96)] p-4 sm:p-5">
                <h2 className="text-base font-semibold text-[color:var(--foreground)]">¿Me queda cerca?</h2>
                <p className="mt-2 text-sm leading-6 text-[color:var(--foreground-soft)]">
                  Estamos en Jr. Ganimedes 245, Surco. Abre el mapa para ver la ruta desde tu ubicación o cuéntanos por WhatsApp desde qué distrito sales.
                </p>
              </div>

              <details className="rounded-[22px] border border-black/6 bg-white/72 p-4 text-sm leading-6 sm:p-5">
                <summary className="cursor-pointer font-semibold text-[color:var(--foreground)]">Otras consultas: ¿compran equipos?</summary>
                <p className="mt-2 text-[color:var(--foreground-soft)]">
                  En MACSOMENOS evaluamos la compra de equipos de forma selectiva. Nuestras cotizaciones pueden ser inferiores a los precios de venta entre particulares, debido a nuestros costos de abastecimiento y a que contamos con canales propios de importación. Si tu prioridad es obtener el mayor precio posible por tu equipo, probablemente te convenga realizar una venta directa entre particulares.
                </p>
              </details>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
