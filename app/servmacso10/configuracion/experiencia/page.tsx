import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "../../../actions";
import { getExperienceSettingsAction } from "./actions";
import ExperienceManager from "./ExperienceManager";

export const dynamic = "force-dynamic";

export default async function ExperienciaPage() {
  const me = await getSessionUser();
  if (!me) redirect("/servmacso10?next=/servmacso10/configuracion/experiencia");
  if (String(me.role).toLowerCase() !== "admin") redirect("/servmacso10/servicios");

  const settings = await getExperienceSettingsAction();

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-3 py-5 sm:px-6 sm:py-8">
      <div>
        <Link href="/servmacso10/servicios" className="text-sm text-gray-600 hover:text-gray-900">← Panel</Link>
        <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Configuración</p>
        <h1 className="text-2xl font-semibold text-gray-900">Experiencia de compra y SEO</h1>
        <p className="mt-1 text-sm text-gray-600">
          Activa cada mejora por separado. Desactivarla devuelve la presentación anterior de esa parte de la web.
          No cambia precios, stock, ventas, reservas ni productos.
        </p>
      </div>
      <ExperienceManager initial={settings.ok ? settings.data : null} loadError={settings.ok ? "" : settings.error} />
    </div>
  );
}
