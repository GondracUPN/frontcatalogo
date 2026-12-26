"use client";

// Solo con la temática de Año Nuevo: la cuenta atrás a la medianoche de Lima y las doce uvas.
// Cada uva es un deseo que lleva a una página real de la tienda.
import Link from "next/link";
import React from "react";
import { newYearCount, type NewYearCount } from "@/lib/new-year";
import { useCampaign } from "../theme/SiteThemeProvider";
import { LeafMark } from "./BrandBits";

const WISHES: { text: (year: number) => string; href: string; label: string }[] = [
  { text: () => "Estrenar una Mac para trabajar mejor.", href: "/c/macbook", label: "Ver MacBook" },
  { text: () => "Tomar mejores fotos todo el año.", href: "/c/iphone", label: "Ver iPhone" },
  { text: () => "Tomar apuntes y dibujar a mano.", href: "/c/ipad", label: "Ver iPad" },
  { text: () => "Moverme más, aunque sea un poco.", href: "/c/watch", label: "Ver Apple Watch" },
  { text: () => "Más Apple, menos gasto.", href: "/ofertas", label: "Ver ofertas" },
  { text: () => "Retomar los estudios con buen equipo.", href: "/guias/que-macbook-comprar", label: "Qué MacBook comprar" },
  { text: () => "Comprar usado sabiendo qué mirar.", href: "/guias/revisar-macbook-usada", label: "Cómo revisar una usada" },
  { text: () => "Ordenar por fin mi escritorio.", href: "/accesorios", label: "Ver accesorios" },
  { text: () => "Jubilar el celular que ya no da más.", href: "/c/iphone", label: "Ver iPhone" },
  { text: () => "Enterarme primero de lo que llega.", href: "/novedades", label: "Ver novedades" },
  { text: () => "Resolver mis dudas antes de comprar.", href: "/preguntas-frecuentes", label: "Leer respuestas" },
  { text: (year) => `No dejarlo para el ${year + 1}.`, href: "/categorias", label: "Ver todos los equipos" },
];

// Racimo de 3 + 4 + 3 + 2: columna (en uvas) y fila de cada una.
const SPOTS = [3, 4, 3, 2].flatMap((n, row) => Array.from({ length: n }, (_, i) => ({ x: i - (n - 1) / 2 + 1.5, row })));

const two = (n: number) => String(n).padStart(2, "0");

function Clock({ count }: { count: NewYearCount }) {
  const parts = [
    ...(count.days ? [[String(count.days), count.days === 1 ? "día" : "días"]] : []),
    [two(count.hours), "horas"], [two(count.minutes), "min"], [two(count.seconds), "seg"],
  ];
  return (
    <div role="timer" aria-label={`Tiempo que falta para el ${count.year}`} className="mt-6 flex gap-5 sm:gap-8">
      {parts.map(([value, unit]) => (
        <p key={unit}>
          <span className="ms-ny-clock block">{value}</span>
          <span className="mt-1.5 block text-base">{unit}</span>
        </p>
      ))}
    </div>
  );
}

export default function NewYearGrapes() {
  const show = useCampaign()?.key === "ano_nuevo";
  // La portada está en caché (ISR): la cuenta se calcula en el navegador.
  const [count, setCount] = React.useState<NewYearCount | null>(null);
  const [current, setCurrent] = React.useState(0);
  const [eaten, setEaten] = React.useState<number[]>([]);

  React.useEffect(() => {
    if (!show) return;
    const update = () => setCount(newYearCount());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [show]);

  if (!show) return null;

  const title = !count ? "Ya casi es Año Nuevo." : count.done ? `Feliz ${count.year}.` : count.days ? `Ya casi es ${count.year}.` : `Esta noche llega el ${count.year}.`;
  const wish = WISHES[current];
  const pick = (i: number) => {
    setCurrent(i);
    setEaten((list) => (list.includes(i) ? list : [...list, i]));
  };

  return (
    <section aria-labelledby="ny-grapes-title" className="ms-ny-grapes mt-10 px-4 py-14 sm:mt-14 sm:px-6 sm:py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 id="ny-grapes-title" className="ms-h2">{title}</h2>
          {count && !count.done && <Clock count={count} />}
          <p className="mt-6 max-w-[42ch] text-lg leading-relaxed">Doce uvas, doce deseos. Toca una y mira por dónde empezar.</p>
          <div className="ms-ny-wish mt-8">
            <div aria-live="polite">
              <p key={current} className="ms-ny-wish-text">{wish.text(count?.year ?? newYearCount().year)}</p>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link href={wish.href} className="ms-ny-wish-link inline-flex min-h-12 items-center rounded-full px-6 text-base font-semibold">{wish.label}</Link>
              <span className="text-base">{eaten.length === 12 ? "Te comiste las doce. Suerte asegurada." : eaten.length ? `Llevas ${eaten.length} de 12` : ""}</span>
            </div>
          </div>
        </div>
        <div className="ms-ny-bunch" role="group" aria-label="Doce uvas de la suerte">
          <LeafMark color="var(--ny-leaf)" className="ms-ny-stem" />
          {SPOTS.map((spot, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Uva ${i + 1}: ${WISHES[i].text(count?.year ?? newYearCount().year)}`}
              aria-pressed={current === i}
              data-eaten={eaten.includes(i)}
              onClick={() => pick(i)}
              className="ms-ny-grape"
              style={{ "--x": spot.x, "--row": spot.row } as React.CSSProperties}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
