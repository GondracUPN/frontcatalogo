// Metadatos de las páginas públicas. Next reemplaza `openGraph` completo en cada
// página: sin esto, las que no lo definían heredaban el título y la URL de la
// portada, y las que sí lo definían perdían la imagen y el nombre del sitio.
import type { Metadata } from "next";

type PageSeo = {
  title: string;
  description: string;
  /** Ruta canónica («/ofertas»). */
  path: string;
  /** El título ya lleva la marca: no se le añade «| Macsomenos». */
  absolute?: boolean;
  images?: string[];
  robots?: Metadata["robots"];
};

export function pageMetadata({ title, description, path, absolute, images, robots }: PageSeo): Metadata {
  return {
    title: absolute ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    ...(robots ? { robots } : {}),
    openGraph: {
      type: "website",
      locale: "es_PE",
      siteName: "Macsomenos",
      title,
      description,
      url: path,
      images: images?.length ? images.map((url) => ({ url })) : [{ url: "/logo.png", width: 1024, height: 1024, alt: "Macsomenos" }],
    },
  };
}

/** JSON-LD seguro para incrustar en <script>. */
export function jsonLdHtml(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
