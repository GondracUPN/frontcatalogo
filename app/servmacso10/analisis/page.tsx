import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "../../actions";
import AnalyticsDashboard from "./AnalyticsDashboard";

export const dynamic = "force-dynamic";

export default async function AnalisisPage() {
  const me = await getSessionUser();
  if (!me || !["admin","vendedor"].includes(String(me.role).toLowerCase())) redirect("/servmacso10?next=/servmacso10/analisis");
  // Análisis: el administrador y las tiendas (vendedor externo y su equipo, vinculado a él), que ven
  // solo sus productos y ventas. Los afiliados ven sus ventas en el panel de Servicios.
  const isAdminRole = String(me.role).toLowerCase() === "admin";
  const kind = me.sellerKind || (isAdminRole ? "admin" : me.canViewServiceInventory ? "affiliated" : me.parentUserId ? "team" : "external");
  if (!isAdminRole && kind !== "external" && kind !== "team") redirect("/servmacso10/servicios");

  const isAdmin = String(me.role).toUpperCase() === "ADMIN";
  return (
    <div className="mx-auto max-w-7xl space-y-4 px-3 py-5 sm:px-6 sm:py-8">
      <div>
        <Link href="/servmacso10/servicios" className="text-sm text-gray-600 hover:text-gray-900">← Panel</Link>
        <h1 className="mt-1 text-2xl font-semibold text-gray-900">{isAdmin ? "Análisis" : "Mi análisis"}</h1>
        <p className="mt-1 text-sm text-gray-600">{isAdmin ? "Tráfico y ventas de Macsomenos y sus vendedores." : "Las visitas a tus productos, de dónde llegan y tus ventas con su ganancia. Solo ves tus propios datos."}</p>
      </div>
      <AnalyticsDashboard isAdmin={isAdmin} />
    </div>
  );
}
