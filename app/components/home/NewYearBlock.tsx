"use client";

// Solo con la temática de Año Nuevo. Las cábalas que se hacen en el Perú, contadas con la más
// conocida: salir con la maleta a dar la vuelta a la manzana. Cada vuelta trae otra cábala, y
// cada cábala lleva a una página real de la tienda.
import Link from "next/link";
import React from "react";
import LeafBurst from "../campaign/LeafBurst";
import { useCampaign } from "../theme/SiteThemeProvider";

const LEAF = "M507 384 C500 295 560 205 680 188 C686 290 625 372 507 384 Z";
const YELLOW = "#ffc61a";
const RED = "#b10d27";
const DEEP = "#86091c";

function Suitcase() {
  return (
    <g>
      <path d="M-13 -29 V-42 H13 V-29" fill="none" stroke={DEEP} strokeWidth="7" strokeLinejoin="round" />
      <rect x="-36" y="-30" width="72" height="56" rx="10" fill={YELLOW} />
      <rect x="-22" y="-30" width="9" height="56" fill={DEEP} />
      <rect x="13" y="-30" width="9" height="56" fill={DEEP} />
      <circle cx="-22" cy="31" r="7" fill="#fff" /><circle cx="22" cy="31" r="7" fill="#fff" />
    </g>
  );
}

const Sock = () => <path d="M-34 -96 H34 V8 C34 22 40 28 54 34 L82 47 C104 58 100 96 70 96 H8 C-20 96 -34 78 -34 54 Z" />;

const ART: Record<string, React.ReactNode> = {
  maleta: <g transform="scale(3)"><g transform="translate(0 3)"><Suitcase /><circle cx="-22" cy="31" r="7" fill={RED} /><circle cx="22" cy="31" r="7" fill={RED} /></g></g>,
  amarillo: (
    <g fill={YELLOW}>
      <g transform="translate(-68 -14) rotate(-8)"><Sock /><rect x="-34" y="-96" width="68" height="26" fill={RED} /></g>
      <g transform="translate(44 14) rotate(6)"><Sock /><rect x="-34" y="-96" width="68" height="26" fill={RED} /></g>
    </g>
  ),
  lentejas: (
    <g>
      {[[-70, -34], [-34, -48], [4, -54], [42, -46], [76, -32], [-52, -14], [-12, -24], [28, -22], [62, -10], [14, -86], [-30, -80]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="23" ry="15" fill={i % 3 ? "#b4642a" : "#8a4517"} transform={`rotate(${(i * 37) % 40 - 20} ${x} ${y})`} />)}
      <path d="M-124 -8 H124 C124 62 74 104 0 104 C-74 104 -124 62 -124 -8 Z" fill={RED} />
    </g>
  ),
  flores: (
    <g>
      <path d="M0 20 C6 70 0 96 -6 128" fill="none" stroke="#2f7a3f" strokeWidth="12" strokeLinecap="round" />
      <path transform="translate(2 92) scale(.36) translate(-507 -384)" d={LEAF} fill="#2f7a3f" />
      <svg x="-112" y="-140" width="224" height="224"><LeafBurst colors={[YELLOW, "#ffdf70"]} rays={16} /></svg>
      <circle cy="-28" r="27" fill="#6b3410" />
    </g>
  ),
  ruda: (
    <g>
      {[[-58, -20], [-28, -46], [0, -66], [28, -46], [58, -20], [-44, 12], [44, 12], [0, -14]].map(([x, y], i) => (
        <g key={i}><path d={`M0 78 Q${x / 4} ${y + 20} ${x} ${y}`} fill="none" stroke="#2f7a3f" strokeWidth="6" />
          {[-90, -45, 0].map((angle) => <path key={angle} transform={`translate(${x} ${y}) rotate(${angle}) scale(.24) translate(-507 -384)`} d={LEAF} fill={angle ? "#2f7a3f" : "#4f9a52"} />)}
        </g>
      ))}
      <path d="M-20 72 H20 L30 122 H-30 Z" fill="#2f7a3f" /><rect x="-26" y="66" width="52" height="20" rx="6" fill={RED} />
    </g>
  ),
};

const CABALAS = [
  { key: "maleta", name: "La maleta", text: "A medianoche sales con tu maleta, das la vuelta a la manzana y el año trae viajes.", href: "/c/ipad", label: "Ver iPad para viajar" },
  { key: "amarillo", name: "Algo amarillo", text: "Se estrena puesto, y es para la suerte. Las rebajas no dependen de ella.", href: "/ofertas", label: "Ver ofertas" },
  { key: "lentejas", name: "Las lentejas", text: "Un puñado en el bolsillo para que no falte la plata. Gastar menos también ayuda.", href: "/guias/que-macbook-comprar", label: "Elegir según tu presupuesto" },
  { key: "flores", name: "Las flores amarillas", text: "Entran a la casa para empezar el año con algo nuevo.", href: "/novedades", label: "Ver recién llegados" },
  { key: "ruda", name: "La ruda", text: "Espanta la mala suerte. Para una laptop usada, además, conviene una buena revisión.", href: "/guias/revisar-macbook-usada", label: "Cómo revisar una usada" },
];

const CORNERS = [[52, 508], [52, 52], [508, 52], [508, 508], [52, 508]];

export default function NewYearBlock() {
  const show = useCampaign()?.key === "ano_nuevo";
  const [current, setCurrent] = React.useState(0);
  const [walking, setWalking] = React.useState(false);
  const bag = React.useRef<SVGGElement>(null);
  if (!show) return null;

  const next = () => setCurrent((i) => (i + 1) % CABALAS.length);
  const walk = () => {
    if (walking) return;
    if (!bag.current?.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { next(); return; }
    setWalking(true);
    const lap = bag.current.animate(CORNERS.map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` })), { duration: 2200, easing: "linear" });
    // La cábala cambia a media vuelta, cuando la maleta está en la esquina contraria.
    const half = window.setTimeout(next, 1100);
    lap.onfinish = () => setWalking(false);
    lap.oncancel = () => { window.clearTimeout(half); setWalking(false); };
  };
  const item = CABALAS[current];

  return (
    <section aria-labelledby="ny-block-title" className="ms-ny-block px-4 py-14 sm:px-6 sm:py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <h2 id="ny-block-title" className="ms-h2">Dale la vuelta a la manzana.</h2>
          <p className="mt-5 max-w-[40ch] text-lg leading-relaxed">De todas las cábalas peruanas, es la que mejor le queda a una tienda como esta.</p>
          <div className="ms-ny-cabala mt-8" aria-live="polite">
            <div key={item.key} className="ms-ny-cabala-in">
              <p className="text-[26px] font-bold leading-tight tracking-[-0.03em] sm:text-[32px]">{item.name}</p>
              <p className="mt-2 max-w-[42ch] text-lg leading-relaxed">{item.text}</p>
              <Link href={item.href} className="mt-3 inline-flex min-h-11 items-center text-lg font-semibold underline decoration-2 underline-offset-[6px] hover:decoration-4">{item.label}</Link>
            </div>
          </div>
          <button type="button" onClick={walk} aria-disabled={walking} className="ms-ny-walk mt-6 inline-flex min-h-[52px] items-center rounded-full px-7 text-base font-semibold">{walking ? "Corriendo con la maleta…" : "Dar una vuelta"}</button>
          <div role="group" aria-label="Elegir una cábala" className="mt-6 flex flex-wrap gap-x-5">
            {CABALAS.map((cabala, i) => (
              <button key={cabala.key} type="button" aria-pressed={i === current} onClick={() => setCurrent(i)} className="ms-ny-pick min-h-11 text-base">{cabala.name}</button>
            ))}
          </div>
        </div>
        <svg viewBox="0 0 560 560" aria-hidden="true" className="mx-auto block w-full max-w-[520px]">
          <rect width="560" height="560" rx="64" fill={DEEP} />
          <rect x="52" y="52" width="456" height="456" rx="34" fill="none" stroke="#fff" strokeWidth="4" strokeDasharray="20 22" opacity=".55" />
          <rect x="106" y="106" width="348" height="348" rx="26" fill="#fff" />
          <g transform="translate(280 280)"><g key={item.key} className="ms-ny-art">{ART[item.key]}</g></g>
          <g ref={bag} style={{ transform: `translate(${CORNERS[0][0]}px, ${CORNERS[0][1]}px)` }}><g className={walking ? "ms-ny-hop" : undefined}><Suitcase /></g></g>
        </svg>
      </div>
    </section>
  );
}
