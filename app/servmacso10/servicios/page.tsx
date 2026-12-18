import { redirect } from "next/navigation";
import { getSessionUser, logoutAction, listStaged, listAdminCatalog } from "../../actions";
export const dynamic = "force-dynamic";
import InventoryCatalogPanels from "./InventoryCatalogPanels";
import AdminToolbar from "./AdminToolbar";
import PreventaManualButton from "./PreventaManualButton";
import PromotionsButton from "./PromotionsButton";
import ContactAlertsPanel from "./ContactAlertsPanel";
import SoldProductsPanel from "./SoldProductsPanel";
import ButtonClickFeedback from "./ButtonClickFeedback";
import QuickAccessButton from "./QuickAccessButton";
import SellerSettingsButton from "./SellerSettingsButton";
import DeleteRequestsPanel from "./DeleteRequestsPanel";
import { getSellerSkuPrefixAction } from "./seller-actions";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-4 py-3 bg-gray-50 rounded-xl border">
      <div className="text-xs text-gray-700">{label}</div>
      <div className="text-lg font-semibold text-gray-900">{value}</div>
    </div>
  );
}

export default async function ServiciosPage({ searchParams }: { searchParams: Promise<{ owner?: string }> }) {
  const requestedOwner = (await searchParams)?.owner;
  const me = await getSessionUser();
  if (!me || !["admin", "vendedor"].includes(String(me.role).toLowerCase())) redirect("/servmacso10?next=/servmacso10/servicios");
  const isAdmin = String(me.role).toLowerCase() === "admin";
  // external: vendedor no afiliado, dueño de su inventario; team: cuenta de su equipo; affiliated: trabaja con el inventario de Macsomenos.
  const kind = me.sellerKind || (isAdmin ? "admin" : me.canViewServiceInventory ? "affiliated" : me.parentUserId ? "team" : "external");
  const isExternal = kind === "external";
  // Solo el admin y el vendedor externo dueño eliminan directamente; los demás envían una solicitud.
  const deleteMode = isAdmin || isExternal ? "direct" : "request";
  const skuPrefix = isExternal || kind === "team" ? await getSellerSkuPrefixAction() : "";
  const [{ items }, { items: published }] = await Promise.all([
    listStaged({ pageSize: "all" }),
    listAdminCatalog().catch(() => ({ items: [] as any[] })),
  ]);
  const sealedPresets = [...items, ...published.map((row: any) => row?.staged).filter(Boolean)];

  return (
    <div className="services-panel mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-8">
      <ButtonClickFeedback />
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">Panel de Servicios</h1>
          <p className="mt-0.5 text-sm text-gray-600 md:hidden">{me.username} · {me.role}</p>
        </div>
        <div className="ml-auto hidden md:flex gap-3">
          <Stat label="Usuario" value={me.username} />
          <Stat label="Rol" value={me.role} />
        </div>
        <nav aria-label="Accesos del panel" className="panel-actions">
          {isAdmin && <AdminToolbar />}
          <PreventaManualButton independent={!isAdmin && !me.canViewServiceInventory} skuPrefix={skuPrefix} />
          <QuickAccessButton />
          <PromotionsButton isAdmin={isAdmin} />
          <a href="/servmacso10/solicitudes" className="bg-[#0071e3] hover:bg-[#0a84ff] text-white rounded px-4 py-2">Solicitudes</a>
          {isExternal && <SellerSettingsButton />}
          {(isAdmin || isExternal || kind === "team") && <a href="/servmacso10/analisis" className="bg-[#0071e3] hover:bg-[#0a84ff] text-white rounded px-4 py-2">Análisis</a>}
          {isAdmin && <a href="/servmacso10/contenidos" className="bg-gray-900 hover:bg-black text-white rounded px-4 py-2">Configurar contenidos</a>}
          {isAdmin && <a href="/servmacso10/apariencia" className="bg-gray-900 hover:bg-black text-white rounded px-4 py-2">Apariencia</a>}
          {isAdmin && <a href="/servmacso10/configuracion/experiencia" className="bg-gray-900 hover:bg-black text-white rounded px-4 py-2">Configuración: Experiencia y SEO</a>}
          <form action={logoutAction}>
            <input type="hidden" name="next" value="/servmacso10" />
            <button className="bg-red-600 hover:bg-red-700 text-white rounded px-4 py-2">Cerrar sesión</button>
          </form>
        </nav>
      </div>

      {(isAdmin || isExternal) && <DeleteRequestsPanel />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <SoldProductsPanel initialSales={[]} isAdmin={isAdmin} initialOwner={isAdmin ? requestedOwner : undefined} />
        <ContactAlertsPanel initialItems={[]} />
      </div>

      <InventoryCatalogPanels
        inventoryItems={items}
        catalogItems={published}
        sealedPresets={sealedPresets}
        canDelete
        deleteMode={deleteMode}
      />
    </div>
  );
}






