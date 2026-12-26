import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  compress: true,
  // NEXT_DIST_DIR permite un segundo servidor de pruebas (e2e) sin pisar el de desarrollo.
  distDir: process.env.NEXT_DIST_DIR || (process.env.NODE_ENV === "development" ? ".next-dev" : ".next"),
  poweredByHeader: false,
  // Redirecciones en configuración: redirect() dentro de una página con loading.tsx
  // se transmite como 200 + meta refresh, y Google lo marca como soft 404.
  async redirects() {
    return [
      { source: "/accesorios", destination: "/c/accesorios", permanent: true },
      { source: "/ayuda", destination: "/preguntas-frecuentes", permanent: true },
      // La política de cookies es ahora una sección de la de privacidad.
      { source: "/cookies", destination: "/privacidad", permanent: true },
      { source: "/checkout", destination: "/cart", permanent: false },
      { source: "/login", destination: "/servmacso10", permanent: false },
    ];
  },
  outputFileTracingRoot: process.cwd(),
  images: {
    formats: ["image/avif", "image/webp"],
    // 90 solo para las fotos de detalles estéticos (rayones y marcas).
    qualities: [75, 90],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    deviceSizes: [360, 414, 640, 768, 1024, 1280],
    imageSizes: [32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
};

export default nextConfig;
