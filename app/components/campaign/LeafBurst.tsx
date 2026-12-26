// Fuego artificial hecho con la hoja del logo: copias giradas alrededor de su base.
import type { CSSProperties } from "react";

export default function LeafBurst({ colors, rays = 12, delay = 0, className = "" }: { colors: string[]; rays?: number; delay?: number; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="-300 -300 600 600" className={`ms-burst pointer-events-none ${className}`} style={{ "--burst-delay": `${delay}s` } as CSSProperties}>
      {Array.from({ length: rays }, (_, i) => {
        const long = i % 2 === 0;
        return (
          <g key={i} transform={`rotate(${(360 / rays) * i})`}>
            {/* La hoja apunta a 45° desde su base (507,384); se separa del centro para abrir el estallido. */}
            <path transform={`translate(${long ? 42 : 34} ${long ? -42 : -34}) scale(${long ? 0.86 : 0.5}) translate(-507 -384)`} fill={colors[i % colors.length]} d="M507 384 C500 295 560 205 680 188 C686 290 625 372 507 384 Z" />
          </g>
        );
      })}
    </svg>
  );
}
