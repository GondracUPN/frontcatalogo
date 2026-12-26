"use client";

// Fuegos artificiales de Año Nuevo sobre toda la página. Un solo canvas: el cohete sube,
// se abre y las chispas caen. No captura clics, se detiene con la pestaña oculta y no
// aparece con «reducir movimiento». En páginas de lectura (ficha, carrito, pago) solo usa
// los márgenes de pantallas anchas, para no pasar por encima de precios ni botones.
import React from "react";
import { usePathname } from "next/navigation";
import { READING_PAGES } from "./ThemeEffects";

// Cada estallido lleva dorado: el rojo solo no se vería sobre los campos rojos.
const COLORS = [["#f2b200", "#ffdf70"], ["#e11d3a", "#f2b200"], ["#f2b200", "#ffffff"], ["#f2b200", "#ff8a9a"]];

type Rocket = { x: number; y: number; vy: number; top: number; colors: string[] };
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; color: string };

export default function NewYearFireworks() {
  const pathname = usePathname() || "/";
  const reading = READING_PAGES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  const ref = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, frame = 0, last = 0, wait = 0.6;
    let rockets: Rocket[] = [];
    let sparks: Spark[] = [];

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth; height = window.innerHeight;
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const launch = () => {
      const side = Math.random() < 0.5 ? 0.04 : 0.96;
      const top = height * (0.12 + Math.random() * 0.4);
      rockets.push({ x: width * (reading ? side : 0.08 + Math.random() * 0.84), y: height + 10, vy: -(height + 10 - top) / 0.95, top, colors: COLORS[Math.floor(Math.random() * COLORS.length)] });
    };
    const burst = (rocket: Rocket) => {
      const small = width < 768;
      const count = small ? 36 : 64;
      const force = (small ? 190 : 330) * (reading ? 0.45 : 0.8 + Math.random() * 0.4);
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const speed = force * (i % 2 ? 1 : 0.58);
        sparks.push({ x: rocket.x, y: rocket.top, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: 2 + Math.random() * 1.3, size: small ? 2.4 : 3.2, color: rocket.colors[i % 2] });
      }
    };
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      wait -= dt;
      if (wait <= 0) {
        launch();
        wait = (width < 768 ? 2.4 : 1.5) + Math.random() * 1.2;
      }
      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = "round";
      rockets = rockets.filter((rocket) => {
        rocket.y += rocket.vy * dt;
        if (rocket.y <= rocket.top) { burst(rocket); return false; }
        ctx.globalAlpha = 0.9; ctx.strokeStyle = rocket.colors[0]; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(rocket.x, rocket.y); ctx.lineTo(rocket.x, rocket.y + 26); ctx.stroke();
        return true;
      });
      const drag = Math.pow(0.22, dt);
      sparks = sparks.filter((spark) => {
        spark.age += dt;
        if (spark.age >= spark.life) return false;
        spark.vx *= drag; spark.vy = spark.vy * drag + 95 * dt;
        spark.x += spark.vx * dt; spark.y += spark.vy * dt;
        ctx.globalAlpha = Math.min(1, (spark.life - spark.age) * 1.3);
        ctx.strokeStyle = spark.color; ctx.lineWidth = spark.size;
        ctx.beginPath(); ctx.moveTo(spark.x, spark.y); ctx.lineTo(spark.x - spark.vx * 0.09, spark.y - spark.vy * 0.09); ctx.stroke();
        return true;
      });
      frame = requestAnimationFrame(draw);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      if (media.matches || document.hidden || (reading && width < 1280)) {
        rockets = []; sparks = [];
        ctx.clearRect(0, 0, width, height);
        return;
      }
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };
    const onResize = () => { resize(); sync(); };
    onResize();
    media.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      media.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("resize", onResize);
    };
  }, [reading]);

  return <canvas ref={ref} aria-hidden="true" data-fireworks className="pointer-events-none fixed inset-0 z-[5] h-full w-full" />;
}
