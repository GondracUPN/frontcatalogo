"use client";

import React from "react";
import Link from "next/link";
import { useCampaign } from "../theme/SiteThemeProvider";
import WhatsAppIcon from "../WhatsAppIcon";
import { Ribbon } from "../campaign/motifs";

// Solo con la temática de Navidad: cuántos días faltan para Nochebuena (hora de Lima)
// y el camino real para llegar a tiempo (consultar, confirmar y recoger en Surco).
// Sin JavaScript se ve el texto sin la cifra.

function limaToday() {
  const now = new Date(Date.now() - 5 * 3600 * 1000);
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
}

function daysToChristmasEve() {
  const today = limaToday();
  const year = new Date(today).getUTCFullYear();
  const eve = Date.UTC(year, 11, 24);
  return Math.round((eve - today) / 86400000);
}

export default function ChristmasCountdown({ whatsapp }: { whatsapp: string }) {
  const campaign = useCampaign();
  const [days, setDays] = React.useState<number | null>(null);

  React.useEffect(() => {
    const update = () => setDays(daysToChristmasEve());
    update();
    const timer = window.setInterval(update, 60 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (campaign?.key !== "navidad") return null;

  const after = days !== null && days < 0;
  const today = days === 0;
  const title = days === null
    ? "Se acerca Nochebuena."
    : after
      ? "Feliz Navidad."
      : today
        ? "Hoy es Nochebuena."
        : days === 1
          ? "Falta 1 día para Nochebuena."
          : `Faltan ${days} días para Nochebuena.`;
  const text = after
    ? "Todavía puedes estrenar Apple estas fiestas: elige tu equipo y lo coordinamos por WhatsApp."
    : "Elige hoy tu regalo, confírmalo por WhatsApp y recógelo gratis en nuestro almacén de Surco.";

  return (
    <section aria-labelledby="xmas-countdown-title" className="px-4 pt-10 sm:px-6 sm:pt-14">
      <div className="ms-xmas-countdown relative mx-auto grid max-w-7xl items-center gap-6 overflow-hidden rounded-[32px] px-6 py-9 sm:px-12 sm:py-12 lg:grid-cols-[auto_1fr_auto] lg:gap-12 lg:pr-40">
        <Ribbon color="#e3b85c" edge="rgba(255,255,255,.6)" className="absolute right-0 top-0 h-24 w-24 sm:h-32 sm:w-32" />
        {!after && days !== null && (
          <p aria-hidden="true" className="ms-xmas-number font-[family-name:var(--font-serif)] leading-[0.85]">
            {today ? "24" : days}
          </p>
        )}
        <div className="max-w-[44ch]">
          <h2 id="xmas-countdown-title" className="font-[family-name:var(--font-serif)] text-[clamp(30px,4vw,52px)] font-normal leading-[1.02] tracking-[-0.015em]">
            {title}
          </h2>
          <p className="mt-3 text-[17px] leading-relaxed sm:text-lg">{text}</p>
        </div>
        <div className="flex flex-wrap gap-3 lg:flex-col">
          <Link href="/categorias" className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#e3b85c] px-6 text-base font-semibold text-[#2a1a00] transition hover:bg-[#f0cb7a] active:scale-[.98]">
            Elegir un regalo
          </Link>
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white/12 px-6 text-base font-semibold text-white transition hover:bg-white/20 active:scale-[.98]">
            <WhatsAppIcon className="h-5 w-5" />
            Consultar
          </a>
        </div>
      </div>
    </section>
  );
}
