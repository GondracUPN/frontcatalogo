import { GenericPageSkeleton } from "@/app/components/CatalogPageSkeleton";

// Esqueleto por ruta y no en app/loading.tsx: un loading en la raíz envolvería
// también /product/[slug] y su notFound() llegaría a Google como 200 (soft 404).
export default function Loading() {
  return <GenericPageSkeleton />;
}
