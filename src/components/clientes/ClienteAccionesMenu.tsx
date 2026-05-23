"use client";

import { BorrarClienteButton } from "@/components/BorrarClienteButton";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

type Props = {
  clienteId: string;
  nombre: string;
  saldo: number;
};

export function ClienteAccionesMenu({ clienteId, nombre, saldo }: Props) {
  const [masOpen, setMasOpen] = useState(false);
  const menuId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);

  const cargaBase = `/dashboard/carga?clienteId=${clienteId}`;

  useEffect(() => {
    if (!masOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setMasOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMasOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("keydown", onKey);
    };
  }, [masOpen]);

  return (
    <div className="toolbar-cluster shrink-0">
      <Link href={`/dashboard/upload?clienteId=${clienteId}`} className="btn-primary">
        Nueva venta
      </Link>
      <Link href={cargaBase} className="btn-secondary">
        Registrar cobro
      </Link>
      <div ref={wrapRef} className="relative">
        <button
          type="button"
          className="btn-tertiary"
          aria-expanded={masOpen}
          aria-haspopup="menu"
          aria-controls={menuId}
          onClick={() => setMasOpen((v) => !v)}
        >
          Más ▾
        </button>
        {masOpen ? (
          <div
            id={menuId}
            role="menu"
            className="absolute right-0 z-50 mt-2 min-w-[15rem] overflow-hidden rounded-xl border border-slate-200/90 bg-white py-1 shadow-xl ring-1 ring-slate-900/5 dark:border-slate-700 dark:bg-slate-950"
          >
            <Link
              href={`${cargaBase}&tipo=saldo_anterior`}
              role="menuitem"
              className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-900"
              onClick={() => setMasOpen(false)}
            >
              Deuda / saldo anterior
            </Link>
            <Link
              href={`${cargaBase}&tipo=devolucion`}
              role="menuitem"
              className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-900"
              onClick={() => setMasOpen(false)}
            >
              Devolución manual
            </Link>
            <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
            <Link
              href={`/dashboard/clientes/${clienteId}/estado-cuenta`}
              role="menuitem"
              target="_blank"
              rel="noopener noreferrer"
              className="block px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-900"
              onClick={() => setMasOpen(false)}
            >
              Estado de cuenta (PDF)
            </Link>
            <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
            <div className="px-2 py-1.5" role="none">
              <BorrarClienteButton
                clienteId={clienteId}
                nombre={nombre}
                saldo={saldo}
                alExito="lista-clientes"
                etiqueta="Eliminar cliente"
                className="btn-ghost btn-danger-ghost w-full justify-start rounded-lg px-2 py-2 text-sm"
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
