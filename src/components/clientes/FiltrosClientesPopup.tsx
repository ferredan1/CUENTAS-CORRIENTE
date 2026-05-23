"use client";

import { CenteredFormModal } from "@/components/CenteredFormModal";
import type { FiltroClientesTabla, OrdenClientesTabla } from "@/types/clientes-tabla";
import { useEffect, useState } from "react";

const FILTROS: { id: FiltroClientesTabla; label: string; hint?: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "con_deuda", label: "Con deuda", hint: "Saldo positivo (nos deben)" },
  { id: "al_dia", label: "Al día", hint: "Sin deuda pendiente" },
  { id: "vencidos", label: "Vencidos (+15 d)", hint: "Sin pago reciente" },
  { id: "sin_movimientos", label: "Sin movimientos" },
];

const ORDENES: { id: OrdenClientesTabla; label: string }[] = [
  { id: "nombre", label: "Nombre (A–Z)" },
  { id: "saldo", label: "Saldo (mayor deuda primero)" },
];

type Props = {
  filtro: FiltroClientesTabla;
  orderBy: OrdenClientesTabla;
  onApply: (f: FiltroClientesTabla, o: OrdenClientesTabla) => void;
  disabled?: boolean;
};

export function FiltrosClientesPopup({ filtro, orderBy, onApply, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [draftFiltro, setDraftFiltro] = useState(filtro);
  const [draftOrder, setDraftOrder] = useState(orderBy);

  useEffect(() => {
    if (!open) return;
    setDraftFiltro(filtro);
    setDraftOrder(orderBy);
  }, [open, filtro, orderBy]);

  const activos =
    (filtro !== "todos" ? 1 : 0) + (orderBy !== "nombre" ? 1 : 0);

  function aplicar() {
    onApply(draftFiltro, draftOrder);
    setOpen(false);
  }

  function limpiar() {
    onApply("todos", "nombre");
    setDraftFiltro("todos");
    setDraftOrder("nombre");
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        className="btn-tertiary relative"
        disabled={disabled}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
      >
        Filtros
        {activos > 0 ? (
          <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-emerald-600 text-[0.65rem] font-bold text-white ring-2 ring-white dark:ring-slate-950">
            {activos}
          </span>
        ) : null}
      </button>

      <CenteredFormModal open={open} onClose={() => setOpen(false)} title="Filtrar y ordenar clientes">
        <div className="space-y-6">
          <div>
            <p className="ui-label-strong mb-3">Mostrar</p>
            <div className="space-y-2">
              {FILTROS.map((o) => (
                <label
                  key={o.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                    draftFiltro === o.id
                      ? "border-emerald-600/40 bg-emerald-50/80 ring-1 ring-emerald-600/20 dark:border-emerald-700/50 dark:bg-emerald-950/30"
                      : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600"
                  }`}
                >
                  <input
                    type="radio"
                    name="filtro-clientes"
                    className="mt-1"
                    checked={draftFiltro === o.id}
                    onChange={() => setDraftFiltro(o.id)}
                  />
                  <span>
                    <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {o.label}
                    </span>
                    {o.hint ? (
                      <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{o.hint}</span>
                    ) : null}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="ui-label-strong mb-3">Ordenar por</p>
            <div className="flex flex-wrap gap-2">
              {ORDENES.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className={
                    draftOrder === o.id
                      ? "rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm"
                      : "rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                  }
                  onClick={() => setDraftOrder(o.id)}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button type="button" className="btn-tertiary" onClick={limpiar}>
              Limpiar filtros
            </button>
            <button type="button" className="btn-secondary" onClick={aplicar}>
              Aplicar
            </button>
          </div>
        </div>
      </CenteredFormModal>
    </>
  );
}
