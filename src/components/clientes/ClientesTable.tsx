"use client";

import { formatFechaCorta, formatMoneda } from "@/lib/format";
import type { OrdenClientesTabla } from "@/types/clientes-tabla";
import type { EstadoCobranza } from "@/components/ClienteCobranzaBadge";
import { useRouter } from "next/navigation";

export type ClienteTablaRow = {
  id: string;
  nombre: string;
  tipo: string;
  cuit: string | null;
  telefono: string | null;
  saldo: number;
  deudaMas90?: number;
  estadoCobranza?: EstadoCobranza;
  obrasCount: number;
  ultimoMovimientoFecha: string | Date | null;
};

type Props = {
  rows: ClienteTablaRow[];
  orderBy: OrdenClientesTabla;
  onOrderByChange: (o: OrdenClientesTabla) => void;
  sentinelRef: React.RefObject<HTMLDivElement | null>;
  loadingMore: boolean;
};

function iconOrder(active: OrdenClientesTabla, col: OrdenClientesTabla): string {
  if (active !== col) return "↕";
  return "↓";
}

function saldoClasses(saldo: number): string {
  if (saldo > 0) return "bg-rose-100/90 text-rose-900 dark:bg-rose-950/40 dark:text-rose-100";
  if (saldo < 0) return "bg-emerald-100/80 text-emerald-900 dark:bg-emerald-950/35 dark:text-emerald-200";
  return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200";
}

function rowBg(saldo: number): string {
  if (saldo > 0) return "bg-rose-50/50 hover:bg-rose-50/80 dark:bg-rose-950/20 dark:hover:bg-rose-950/35";
  if (saldo < 0) return "bg-emerald-50/40 hover:bg-emerald-50/70 dark:bg-emerald-950/15 dark:hover:bg-emerald-950/30";
  return "bg-white hover:bg-slate-50/90 dark:bg-slate-950 dark:hover:bg-slate-900/80";
}

export function ClientesTable({
  rows,
  orderBy,
  onOrderByChange,
  sentinelRef,
  loadingMore,
}: Props) {
  const router = useRouter();

  return (
    <div className="table-shell touch-pan-x overflow-hidden rounded-xl border border-slate-200/90 shadow-sm dark:border-slate-800">
      <table className="table-app w-full min-w-[min(100%,20rem)] lg:min-w-[36rem]">
        <thead>
          <tr className="bg-slate-50/95 dark:bg-slate-900/80">
            <th className="p-3 text-left">
              <button
                type="button"
                className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                onClick={() => onOrderByChange("nombre")}
              >
                Cliente {iconOrder(orderBy, "nombre")}
              </button>
            </th>
            <th className="w-[9rem] p-3 text-right">
              <button
                type="button"
                className="inline-flex w-full items-center justify-end gap-1 text-xs font-bold uppercase tracking-wide text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                onClick={() => onOrderByChange("saldo")}
              >
                Saldo {iconOrder(orderBy, "saldo")}
              </button>
            </th>
            <th className="hidden w-[6.5rem] p-3 text-left text-xs font-bold uppercase tracking-wide text-slate-600 md:table-cell dark:text-slate-400">
              Últ. mov.
            </th>
            <th className="hidden w-[4.5rem] p-3 text-right text-xs font-bold uppercase tracking-wide text-slate-600 lg:table-cell dark:text-slate-400">
              Obras
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => {
            const ult =
              c.ultimoMovimientoFecha != null
                ? formatFechaCorta(
                    typeof c.ultimoMovimientoFecha === "string"
                      ? c.ultimoMovimientoFecha
                      : c.ultimoMovimientoFecha.toISOString(),
                  )
                : "—";
            return (
              <tr
                key={c.id}
                className={`group cursor-pointer border-b border-slate-100 transition-colors last:border-0 dark:border-slate-800/80 ${rowBg(c.saldo)}`}
                onClick={() => router.push(`/dashboard/clientes/${c.id}`)}
                title={`Abrir ${c.nombre}`}
              >
                <td className="p-3">
                  <div className="font-semibold text-slate-900 group-hover:text-emerald-800 dark:text-slate-100 dark:group-hover:text-emerald-400">
                    {c.nombre}
                  </div>
                  {[c.cuit, c.telefono].filter(Boolean).length > 0 ? (
                    <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      {[c.cuit, c.telefono].filter(Boolean).join(" · ")}
                    </div>
                  ) : null}
                  {(c.deudaMas90 ?? 0) > 0 ? (
                    <span className="mt-1.5 inline-flex rounded-md bg-rose-100 px-1.5 py-0.5 text-[0.65rem] font-semibold text-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
                      +90 d
                    </span>
                  ) : null}
                </td>
                <td className="p-3 text-right">
                  <span
                    className={`inline-flex rounded-lg px-2.5 py-1 font-mono text-sm font-bold tabular-nums ${saldoClasses(c.saldo)}`}
                  >
                    {formatMoneda(c.saldo)}
                  </span>
                </td>
                <td className="hidden p-3 text-xs text-slate-600 md:table-cell dark:text-slate-400">{ult}</td>
                <td className="hidden p-3 text-right text-xs tabular-nums text-slate-600 lg:table-cell dark:text-slate-400">
                  {c.obrasCount}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div ref={sentinelRef} className="h-4 w-full" aria-hidden />
      {loadingMore ? (
        <p className="py-3 text-center text-xs text-slate-500">Cargando más…</p>
      ) : null}
    </div>
  );
}
