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
  if (saldo > 0) return "bg-rose-50/50 active:bg-rose-50/80 dark:bg-rose-950/20";
  if (saldo < 0) return "bg-emerald-50/40 active:bg-emerald-50/70 dark:bg-emerald-950/15";
  return "bg-white active:bg-slate-50/90 dark:bg-slate-950";
}

function ultimoMov(c: ClienteTablaRow): string {
  if (c.ultimoMovimientoFecha == null) return "—";
  return formatFechaCorta(
    typeof c.ultimoMovimientoFecha === "string"
      ? c.ultimoMovimientoFecha
      : c.ultimoMovimientoFecha.toISOString(),
  );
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
    <>
      {/* Lista tipo tarjeta en móvil */}
      <ul className="divide-y divide-slate-200/90 overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm md:hidden dark:divide-slate-800 dark:border-slate-800">
        {rows.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              className={`flex w-full items-center gap-3 px-4 py-3.5 text-left touch-manipulation ${rowBg(c.saldo)}`}
              onClick={() => router.push(`/dashboard/clientes/${c.id}`)}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-slate-900 dark:text-slate-100">{c.nombre}</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {ultimoMov(c) !== "—" ? `Últ. mov. ${ultimoMov(c)}` : "Sin movimientos"}
                  {c.obrasCount > 0 ? ` · ${c.obrasCount} obra${c.obrasCount === 1 ? "" : "s"}` : ""}
                </p>
                {(c.deudaMas90 ?? 0) > 0 ? (
                  <span className="mt-1.5 inline-flex rounded-md bg-rose-100 px-1.5 py-0.5 text-[0.65rem] font-semibold text-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
                    Deuda +90 d
                  </span>
                ) : null}
              </div>
              <span
                className={`shrink-0 rounded-lg px-2.5 py-1.5 font-mono text-sm font-bold tabular-nums ${saldoClasses(c.saldo)}`}
              >
                {formatMoneda(c.saldo)}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {/* Tabla en tablet/desktop */}
      <p className="mb-2 hidden text-xs text-slate-500 md:block dark:text-slate-400">
        Orden:{" "}
        <button type="button" className="font-medium text-emerald-800 hover:underline dark:text-emerald-400" onClick={() => onOrderByChange("nombre")}>
          nombre {iconOrder(orderBy, "nombre")}
        </button>
        {" · "}
        <button type="button" className="font-medium text-emerald-800 hover:underline dark:text-emerald-400" onClick={() => onOrderByChange("saldo")}>
          saldo {iconOrder(orderBy, "saldo")}
        </button>
      </p>
      <div className="table-shell hidden touch-pan-x overflow-hidden md:block">
        <table className="table-app w-full lg:min-w-[36rem]">
          <thead>
            <tr className="bg-slate-50/95 dark:bg-slate-900/80">
              <th className="p-3 text-left text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                Cliente
              </th>
              <th className="w-[9rem] p-3 text-right text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                Saldo
              </th>
              <th className="hidden w-[6.5rem] p-3 text-left text-xs font-bold uppercase tracking-wide text-slate-600 lg:table-cell dark:text-slate-400">
                Últ. mov.
              </th>
              <th className="hidden w-[4.5rem] p-3 text-right text-xs font-bold uppercase tracking-wide text-slate-600 lg:table-cell dark:text-slate-400">
                Obras
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr
                key={c.id}
                className={`group cursor-pointer border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50/80 dark:border-slate-800/80 dark:hover:bg-slate-900/50 ${rowBg(c.saldo)}`}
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
                <td className="hidden p-3 text-xs text-slate-600 lg:table-cell dark:text-slate-400">
                  {ultimoMov(c)}
                </td>
                <td className="hidden p-3 text-right text-xs tabular-nums text-slate-600 lg:table-cell dark:text-slate-400">
                  {c.obrasCount}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div ref={sentinelRef} className="h-4 w-full" aria-hidden />
      {loadingMore ? (
        <p className="py-3 text-center text-xs text-slate-500">Cargando más…</p>
      ) : null}
    </>
  );
}
