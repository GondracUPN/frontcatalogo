import type { Metadata } from "next";
import Link from "next/link";
import { CookiePreferencesButton } from "../components/CookieConsent";
import { LEGAL_ENTITY, WHATSAPP_DISPLAY, whatsappUrl } from "@/lib/store-config";
import { WAREHOUSE_ADDRESS } from "@/lib/help-content";

export const metadata: Metadata = {
  title: "Privacidad y cookies",
  description: "Qué datos personales y cookies usa Macsomenos, para qué, con quién se comparten y cómo pedir que se corrijan o eliminen.",
  alternates: { canonical: "/privacidad" },
};

// Texto para clientes, sin nombres técnicos. Resume lo que guardan el carrito, las
// ofertas, el comparador, lib/analytics y lib/consent, y la etiqueta de Google Ads.
const COOKIES: Array<{ title: string; text: string[] }> = [
  {
    title: "Las necesarias",
    text: [
      "Están siempre activas porque sin ellas la tienda no funciona. Recuerdan los equipos de tu carrito durante 30 días, los que elegiste comparar, las ofertas que enviaste durante un máximo de un año y tu decisión sobre las cookies durante 180 días. También mantienen la sesión del personal de la tienda.",
    ],
  },
  {
    title: "Las de análisis",
    text: [
      "Solo se usan si nos das permiso. Nos ayudan a saber cuántas personas visitan la tienda y qué equipos interesan más. Usan un número al azar que no dice quién eres, y se borran cuando retiras tu permiso.",
      "Si no las aceptas, solo contamos visitas y clics en conjunto, sin guardar nada en tu navegador para ello.",
    ],
  },
  {
    title: "Las de marketing",
    text: [
      "Solo se usan si nos das permiso. Son de Google y nos dicen si alguien que vio un anuncio nuestro terminó escribiéndonos por WhatsApp. Duran hasta 90 días.",
    ],
  },
  {
    title: "Mapas y WhatsApp",
    text: [
      "El mapa de la página de contacto es de Google y solo se carga si pulsas «Cargar mapa». Los enlaces a WhatsApp abren esa aplicación, que tiene sus propias condiciones.",
    ],
  },
];

// Describe lo que el sistema guarda de verdad (purchase_requests, analytics_events
// y los avisos internos, que solo llevan el número de referencia). Si cambia lo que
// se guarda o con quién se comparte, hay que actualizar este texto y su fecha.
const UPDATED = "25 de diciembre de 2026";

const PRIVACY: Array<{ title: string; text?: string; items?: string[] }> = [
  {
    title: "Qué datos te pedimos",
    items: [
      "Al enviar una solicitud desde el carrito: tu nombre, tu número de WhatsApp, la opción de entrega, y el distrito, la ciudad, la dirección o el punto de encuentro cuando hacen falta, además de las observaciones que quieras escribir.",
      "Los equipos que pediste, su precio y el estado de tu solicitud.",
      "Si nos escribes por WhatsApp: tu número y lo que nos cuentes en la conversación.",
      "La web no cobra: no te pedimos ni guardamos datos de tarjetas o cuentas.",
    ],
  },
  {
    title: "Para qué los usamos",
    items: [
      "Confirmar que el equipo sigue disponible y coordinar contigo el pago y la entrega o el recojo.",
      "Atender consultas, reclamos y la garantía de tu compra.",
      "Contar visitas y clics para mejorar la tienda. Sin tu permiso esas cifras no te identifican.",
    ],
  },
  {
    title: "Qué pasa si no los das",
    text: "Puedes ver todo el catálogo sin darnos ningún dato. Sin tu nombre y tu WhatsApp no podemos responder una solicitud. No usamos los datos de tu solicitud para enviarte publicidad.",
  },
  {
    title: "Con quién se comparten",
    items: [
      "Con el vendedor del equipo, si pertenece a un vendedor externo, para que pueda atenderte.",
      "Con la empresa de envíos, si eliges un envío por agencia: solo lo necesario para entregarte el equipo.",
      "Con los servicios que hacen funcionar la web (Vercel y Render para el alojamiento). Sus servidores pueden estar fuera del Perú.",
      "Con Google, para medir anuncios, solo si aceptas las cookies de marketing.",
      "No vendemos tus datos.",
    ],
  },
  {
    title: "Cuánto tiempo los guardamos",
    text: "Los datos de tu solicitud se conservan mientras se atiende la compra, dura la garantía y haya obligaciones legales que cumplir. Puedes pedirnos antes que los eliminemos. Las estadísticas de visitas se borran automáticamente a los 400 días.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="px-3 pb-10 pt-4 sm:px-4 sm:pb-14 sm:pt-6">
      <div className="mx-auto max-w-4xl">
        <div className="surface-card-strong soft-outline px-5 py-6 sm:px-8 sm:py-8">
          <h1 className="text-3xl font-semibold tracking-[-0.05em] text-[color:var(--foreground)] sm:text-4xl">Privacidad y cookies</h1>
          <p className="mt-3 text-sm leading-6 text-[color:var(--foreground)] sm:text-base">
            Qué datos usa Macsomenos cuando visitas la tienda o envías una solicitud, y qué puedes decidir sobre ellos.
          </p>
          <p className="mt-2 text-sm text-[color:var(--foreground-soft)]">Actualizado el {UPDATED}.</p>
          <nav aria-label="En esta página" className="mt-4 flex flex-wrap gap-x-6 text-sm font-semibold text-[color:var(--accent-strong)]">
            <a href="#datos" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Tus datos</a>
            <a href="#derechos" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Tus derechos</a>
            <a href="#cookies" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Cookies</a>
          </nav>

          <div id="datos" className="mt-6 scroll-mt-28 space-y-8">
            <section>
              <h2 className="text-lg font-semibold text-[color:var(--foreground)]">Quién es responsable</h2>
              <p className="mt-1 text-sm leading-6 text-[color:var(--foreground)]">
                {LEGAL_ENTITY.name && LEGAL_ENTITY.ruc ? `${LEGAL_ENTITY.name}, RUC ${LEGAL_ENTITY.ruc} (Macsomenos)` : "Macsomenos"}, {WAREHOUSE_ADDRESS}, Lima, Perú. WhatsApp:{" "}
                <a href={whatsappUrl("Hola, tengo una consulta sobre mis datos personales.")} target="_blank" rel="noopener noreferrer" className="text-[color:var(--accent-strong)] underline underline-offset-2">{WHATSAPP_DISPLAY}</a>.
              </p>
            </section>
            {PRIVACY.map((section) => (
              <section key={section.title}>
                <h2 className="text-lg font-semibold text-[color:var(--foreground)]">{section.title}</h2>
                {section.text && <p className="mt-1 text-sm leading-6 text-[color:var(--foreground)]">{section.text}</p>}
                {section.items && (
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-6 text-[color:var(--foreground)]">
                    {section.items.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                )}
              </section>
            ))}
            <section id="derechos" className="scroll-mt-28">
              <h2 className="text-lg font-semibold text-[color:var(--foreground)]">Tus derechos</h2>
              <p className="mt-1 text-sm leading-6 text-[color:var(--foreground)]">
                Puedes pedirnos ver, corregir o eliminar tus datos, u oponerte a que los usemos. Escríbenos por{" "}
                <a href={whatsappUrl("Hola, quiero hacer una solicitud sobre mis datos personales.")} target="_blank" rel="noopener noreferrer" className="text-[color:var(--accent-strong)] underline underline-offset-2">WhatsApp</a>{" "}
                desde el número que usaste en tu solicitud, para comprobar que eres tú. También puedes pedir que retiremos una foto
                tuya de <Link href="/clientes" className="text-[color:var(--accent-strong)] underline underline-offset-2">Clientes y entregas</Link>.
              </p>
              <p className="mt-2 text-sm leading-6 text-[color:var(--foreground)]">
                Si no quedas conforme con la respuesta, puedes acudir a la Autoridad Nacional de Protección de Datos Personales del
                Ministerio de Justicia y Derechos Humanos.
              </p>
            </section>
          </div>

          <h2 id="cookies" className="mt-12 scroll-mt-28 text-2xl font-semibold tracking-[-0.03em] text-[color:var(--foreground)]">Cookies</h2>
          <p className="mt-2 text-sm leading-6 text-[color:var(--foreground)]">
            Las cookies opcionales están desactivadas hasta que las aceptes. Puedes cambiar o retirar tu decisión cuando quieras.
          </p>
          <CookiePreferencesButton className="mt-5 min-h-11 rounded-full bg-[color:var(--foreground)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90" />

          <div className="mt-8 space-y-8">
            {COOKIES.map((section) => (
              <section key={section.title}>
                <h3 className="text-lg font-semibold text-[color:var(--foreground)]">{section.title}</h3>
                {section.text.map((paragraph) => <p key={paragraph} className="mt-1 text-sm leading-6 text-[color:var(--foreground)]">{paragraph}</p>)}
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
