import { permanentRedirect } from "next/navigation";

// Los enlaces antiguos ya se redirigen en next.config.ts; esto cubre la navegación interna.
export default function CookiesPage() {
  permanentRedirect("/privacidad");
}
