"use client";

import React from "react";
import CatalogManager from "./CatalogManager";
import StagedManager from "./StagedManager";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl border bg-white p-3 sm:p-5">
      <h2 className="mb-3 text-lg sm:text-xl font-semibold text-gray-900">{title}</h2>
      {children}
    </div>
  );
}

export default function InventoryCatalogPanels({ inventoryItems, catalogItems, sealedPresets, canDelete, deleteMode = "direct", category }: {
  inventoryItems: any[];
  catalogItems: any[];
  sealedPresets: any[];
  canDelete: boolean;
  /** "request": el botón de eliminar envía una solicitud de aprobación en vez de borrar. */
  deleteMode?: "direct" | "request";
  category?: string;
}) {
  const [search, setSearch] = React.useState("");

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border bg-white p-4">
        <label className="block text-sm font-medium text-gray-700">Buscar por SKU o título en inventario y catálogo</label>
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Ej. MS-365, MacBook Pro, M5 o 13"
          className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <Section title="Inventario">
          <StagedManager onlyCategory={category} initialItems={inventoryItems} sealedPresets={sealedPresets} canDelete={canDelete} deleteMode={deleteMode} search={search} />
        </Section>
        <Section title="Catálogo">
          <CatalogManager onlyCategory={category} initialItems={catalogItems} inventoryItems={inventoryItems} canDelete={canDelete} deleteMode={deleteMode} search={search} />
        </Section>
      </div>
    </div>
  );
}
