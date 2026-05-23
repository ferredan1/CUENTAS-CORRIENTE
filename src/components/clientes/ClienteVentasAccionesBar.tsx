"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

type Props = {
  clienteId: string;
  obraId?: string | null;
  /** En grilla de movimientos: opciones de columnas y pago parcial */
  gridExtras?: {
    showChequeCols: boolean;
    onToggleChequeCols: () => void;
    showNotasCols: boolean;
    onToggleNotasCols: () => void;
    showExtraMobileCols: boolean;
    onToggleExtraMobileCols: () => void;
    onPagoParcial: () => void;
  };
};

export function ClienteVentasAccionesBar({ clienteId, obraId, gridExtras }: Props) {
  const [optsOpen, setOptsOpen] = useState(false);
  const optsId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);

  const uploadHref = obraId
    ? `/dashboard/upload?clienteId=${clienteId}&obraId=${obraId}`
    : `/dashboard/upload?clienteId=${clienteId}`;
  const cargaHref = obraId
    ? `/dashboard/carga?clienteId=${clienteId}&obraId=${obraId}`
    : `/dashboard/carga?clienteId=${clienteId}`;

  useEffect(() => {
    if (!optsOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOptsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOptsOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("keydown", onKey);
    };
  }, [optsOpen]);

  return (
    <div className={`toolbar-responsive ${gridExtras ? "sticky-mobile-toolbar" : ""}`}>
      <Link href={uploadHref} className="btn-primary">
        Nueva venta
      </Link>
      <Link href={cargaHref} className="btn-secondary">
        Registrar cobro
      </Link>
      {gridExtras ? (
        <div ref={wrapRef} className="relative">
          <button
            type="button"
            className="btn-tertiary"
            aria-expanded={optsOpen}
            aria-haspopup="menu"
            aria-controls={optsId}
            onClick={() => setOptsOpen((v) => !v)}
          >
            Más opciones ▾
          </button>
          {optsOpen ? (
            <div
              id={optsId}
              role="menu"
              className="absolute right-0 z-50 mt-2 min-w-[14rem] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-slate-200/90 bg-white py-1 shadow-xl dark:border-slate-700 dark:bg-slate-950 sm:max-w-none"
            >
              <button
                type="button"
                role="menuitem"
                className="block w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-900"
                onClick={() => {
                  gridExtras.onPagoParcial();
                  setOptsOpen(false);
                }}
              >
                Pago parcial / imputar
              </button>
              <button
                type="button"
                role="menuitem"
                className="block w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-900"
                onClick={() => {
                  gridExtras.onToggleChequeCols();
                  setOptsOpen(false);
                }}
              >
                {gridExtras.showChequeCols ? "Ocultar columnas de cheque" : "Mostrar columnas de cheque"}
              </button>
              <button
                type="button"
                role="menuitem"
                className="block w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-900 xl:hidden"
                onClick={() => {
                  gridExtras.onToggleExtraMobileCols();
                  setOptsOpen(false);
                }}
              >
                {gridExtras.showExtraMobileCols ? "Menos columnas (móvil)" : "Más columnas (móvil)"}
              </button>
              <button
                type="button"
                role="menuitem"
                className="block w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-900"
                onClick={() => {
                  gridExtras.onToggleNotasCols();
                  setOptsOpen(false);
                }}
              >
                {gridExtras.showNotasCols ? "Ocultar notas" : "Mostrar notas"}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
