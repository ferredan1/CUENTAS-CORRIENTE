"use client";

import { ObraMovimientosClient } from "@/app/dashboard/obras/[id]/ObraMovimientosClient";
import { formatFechaCorta, formatMoneda } from "@/lib/format";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ClienteAccionesMenu, ClienteAccionesMobileDock } from "@/components/clientes/ClienteAccionesMenu";
import { BorrarObraButton } from "@/components/BorrarObraButton";
import { BorrarComprobanteButton } from "./BorrarComprobanteButton";
import { MarcarComprobanteButton } from "./MarcarComprobanteButton";
import { DatosClienteForm } from "./DatosClienteForm";
import { NuevaObraForm } from "./NuevaObraForm";
import { ETIQUETA_ESTADO_GESTION } from "@/types/estado-gestion-cuenta";
type ArchivoDTO = {
  id: string;
  nombre: string | null;
  createdAt: string;
  obra: { id: string; nombre: string } | null;
  comprobante: string | null;
  ventasCount: number;
  ventasPagadas: number;
};

type ObraSaldoDTO = {
  id: string;
  nombre: string;
  saldo: number;
  estadoSaldo: "sin_facturar" | "cerrado_facturado" | "enviado_pendiente_pago";
};

type PagoHistorialDTO = {
  id: string;
  fecha: string;
  total: number;
  medioPago: string | null;
  comprobante: string | null;
  descripcion: string;
  obra: { id: string; nombre: string } | null;
  imputadoAVentas: number;
  anticipo: number;
  excluirDeAnticipoCartera: boolean;
};

type DevolucionDTO = {
  id: string;
  fecha: string;
  total: number;
  comprobante: string | null;
  descripcion: string;
  obra: { id: string; nombre: string } | null;
};

function etiquetaMedioPago(m: string | null | undefined): string {
  if (!m?.trim()) return "—";
  return m.replace(/_/g, " ");
}

export type ClienteFichaDTO = {
  id: string;
  nombre: string;
  tipo: string;
  nombrePersona: string | null;
  apellido: string | null;
  cuit: string | null;
  email: string | null;
  telefono: string | null;
  saldo: number;
  estadoCobranza: "al_dia" | "en_gestion" | "moroso" | "incobrable";
  saldoEfectivo: number;
  totalChequesPendientes: number;
  saldoSinObra: number;
  movimientosCount: number;
  updatedAt: string;
  archivos: ArchivoDTO[];
  obrasConSaldo: ObraSaldoDTO[];
  ultimoMovimiento: { fecha: string; descripcion: string; tipo: string } | null;
  antiguedadDeuda: {
    corriente: number;
    dias30a60: number;
    dias60a90: number;
    masde90: number;
  };
  ultimoPago: { fecha: string; total: number; medioPago: string | null } | null;
  promedioDiasPago: number | null;
  historialPagos: PagoHistorialDTO[];
  devoluciones: DevolucionDTO[];
};

const TABS = [
  { id: "resumen" as const, label: "Resumen" },
  { id: "movimientos" as const, label: "Movimientos" },
  { id: "pagos" as const, label: "Historial de pagos" },
  { id: "comprobantes" as const, label: "Comprobantes" },
  { id: "obras" as const, label: "Obras" },
  { id: "datos" as const, label: "Datos" },
];

type TabId = (typeof TABS)[number]["id"];

const TAB_LABEL_SHORT: Partial<Record<TabId, string>> = {
  movimientos: "Mov.",
  pagos: "Pagos",
  comprobantes: "PDF",
};

export function ClienteFichaClient({ c }: { c: ClienteFichaDTO }) {
  async function patchEstadoSaldoObra(obraId: string, estadoSaldo: ObraSaldoDTO["estadoSaldo"]) {
    try {
      const res = await fetch(`/api/obras/${obraId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ estadoSaldo }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "No se pudo actualizar");
      window.location.reload();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Error");
    }
  }
  const [tab, setTab] = useState<TabId>(() => {
    if (typeof window === "undefined") return "resumen";
    const raw = window.location.hash.replace(/^#/, "").trim();
    if (!raw) return "resumen";
    const found = TABS.find((t) => t.id === raw);
    return found?.id ?? "resumen";
  });

  const ultimoPdf = c.archivos[0] ?? null;
  const tabsWithCounts = useMemo(() => {
    const counts: Partial<Record<TabId, number>> = {
      movimientos: c.movimientosCount,
      pagos: c.historialPagos.length,
      comprobantes: c.archivos.length,
      obras: c.obrasConSaldo.length,
    };
    return TABS.map((t) => ({
      ...t,
      count: counts[t.id],
    }));
  }, [
    c.archivos.length,
    c.historialPagos.length,
    c.movimientosCount,
    c.obrasConSaldo.length,
  ]);

  useEffect(() => {
    const nextHash = `#${tab}`;
    if (window.location.hash === nextHash) return;
    const base = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(null, "", `${base}${nextHash}`);
  }, [tab]);

  const comprobantesRecientes = c.archivos.slice(0, 5);

  function estadoArchivo(a: ArchivoDTO): "Sin ventas" | "Pagado" | "Parcial" | "Pendiente" {
    if (a.ventasCount <= 0) return "Sin ventas";
    if (a.ventasPagadas >= a.ventasCount) return "Pagado";
    if (a.ventasPagadas > 0) return "Parcial";
    return "Pendiente";
  }

  const estadoSaldoLabel: Record<ObraSaldoDTO["estadoSaldo"], string> = {
    cerrado_facturado: ETIQUETA_ESTADO_GESTION.CUENTA_CERRADA,
    enviado_pendiente_pago: ETIQUETA_ESTADO_GESTION.FACTURADO_ENVIADO,
    sin_facturar: ETIQUETA_ESTADO_GESTION.FALTA_PAGO,
  };

  return (
    <div className={tab === "movimientos" ? "" : "page-mobile-dock-pad lg:pb-0"}>
      <nav className="breadcrumb-muted" aria-label="Migas de pan">
        <Link href="/dashboard/clientes">Clientes</Link>
        <span aria-hidden>/</span>
        <span className="text-slate-600 dark:text-slate-300">{c.nombre}</span>
      </nav>

      <header className="flex flex-col gap-5 border-b border-slate-200/80 pb-6 lg:flex-row lg:items-start lg:justify-between lg:gap-8 dark:border-slate-800">
        <div className="min-w-0 flex-1 space-y-3 lg:min-w-[min(100%,28rem)]">
          <h1 className="page-title truncate">{c.nombre}</h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="capitalize">{c.tipo}</span>
            <span className="mx-1.5">·</span>
            {c.obrasConSaldo.length} obra{c.obrasConSaldo.length === 1 ? "" : "s"}
            <span className="mx-1.5">·</span>
            {c.movimientosCount} mov.
          </p>
          <div className={`stat-kpi w-full max-w-md border-l-[4px] sm:max-w-lg ${
              c.saldo > 0
                ? "border-rose-600 bg-rose-50/30 dark:border-rose-500 dark:bg-rose-950/25"
                : c.saldo < 0
                  ? "border-emerald-600 bg-emerald-50/25 dark:border-emerald-500 dark:bg-emerald-950/20"
                  : "border-slate-300"
            }`}
          >
            <p className="stat-kpi-label">Saldo de cuenta</p>
            <p
              className={`stat-kpi-value ${
                c.saldo > 0 ? "text-rose-700 dark:text-rose-300" : c.saldo < 0 ? "text-emerald-700 dark:text-emerald-300" : ""
              }`}
            >
              {formatMoneda(c.saldo)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {c.saldo > 0 ? "El cliente te debe" : c.saldo < 0 ? "Saldo a favor del cliente" : "Sin saldo pendiente"}
            </p>
          </div>
        </div>
        <ClienteAccionesMenu
          clienteId={c.id}
          nombre={c.nombre}
          saldo={c.saldo}
          className="lg:pt-1"
        />
      </header>

      <div className="sticky-mobile-tabs">
        <div className="segmented flex w-full min-w-0 max-w-full touch-pan-x shadow-sm snap-x snap-mandatory">
        {tabsWithCounts.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`segmented-btn ${tab === t.id ? "segmented-btn-active" : ""}`}
          >
            <span className="inline-flex items-center gap-1.5 sm:gap-2">
              <span className="sm:hidden">{TAB_LABEL_SHORT[t.id] ?? t.label}</span>
              <span className="hidden sm:inline">{t.label}</span>
              {typeof t.count === "number" ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[0.65rem] font-bold tabular-nums ${
                    tab === t.id
                      ? "bg-white/20 text-white"
                      : "bg-slate-200/70 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                  }`}
                  aria-label={`${t.count}`}
                >
                  {t.count}
                </span>
              ) : null}
            </span>
          </button>
        ))}
        </div>
      </div>

      {tab === "resumen" && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div
              className={`rounded-xl border p-4 shadow-sm ${
                c.saldo > 0
                  ? "border-rose-200/80 bg-rose-50/20"
                  : "border-emerald-200/70 bg-emerald-50/15"
              }`}
            >
              <p className="text-[0.65rem] font-bold uppercase tracking-wide text-slate-500">
                Saldo total
              </p>
              <p
                className={`mt-1 font-mono text-3xl font-bold tabular-nums ${
                  c.saldo > 0 ? "text-rose-700" : c.saldo < 0 ? "text-emerald-700" : "text-slate-800"
                }`}
              >
                {formatMoneda(c.saldo)}
              </p>
              {c.totalChequesPendientes > 0 && (
                <div className="mt-3 rounded-lg border border-amber-200/70 bg-amber-50/70 px-3 py-2">
                  <p className="text-[0.65rem] font-bold uppercase tracking-wide text-amber-900">
                    Cheques pendientes
                  </p>
                  <p className="mt-1 text-xs text-amber-950/80">
                    Pendiente:{" "}
                    <span className="font-mono font-semibold tabular-nums">
                      {formatMoneda(c.totalChequesPendientes)}
                    </span>{" "}
                    · Saldo efectivo:{" "}
                    <span className="font-mono font-semibold tabular-nums">
                      {formatMoneda(c.saldoEfectivo)}
                    </span>
                  </p>
                </div>
              )}
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <p className="text-[0.65rem] font-bold uppercase tracking-wide text-slate-500">
                Actividad
              </p>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                <li>
                  <span className="text-slate-500">Último movimiento: </span>
                  {c.ultimoMovimiento ? (
                    <>
                      <span className="capitalize">{c.ultimoMovimiento.tipo}</span>
                      {" · "}
                      {formatFechaCorta(c.ultimoMovimiento.fecha)}
                      {" — "}
                      <span className="text-slate-600">{c.ultimoMovimiento.descripcion.slice(0, 80)}</span>
                      {c.ultimoMovimiento.descripcion.length > 80 ? "…" : ""}
                    </>
                  ) : (
                    "—"
                  )}
                </li>
                <li>
                  <span className="text-slate-500">Último PDF: </span>
                  {ultimoPdf ? (
                    <>
                      {formatFechaCorta(ultimoPdf.createdAt)}
                      {" · "}
                      <span className="font-medium">{ultimoPdf.nombre ?? "PDF"}</span>
                    </>
                  ) : (
                    "—"
                  )}
                </li>
                <li>
                  <span className="text-slate-500">Actualizado: </span>
                  {formatFechaCorta(c.updatedAt)}
                </li>
                <li>
                  <span className="text-slate-500">Último pago: </span>
                  {c.ultimoPago ? (
                    <>
                      <span className="font-mono font-semibold tabular-nums text-slate-900">
                        {formatMoneda(c.ultimoPago.total)}
                      </span>
                      <span className="text-slate-500">
                        {" "}
                        · {formatFechaCorta(c.ultimoPago.fecha)}
                        {c.ultimoPago.medioPago ? ` · ${c.ultimoPago.medioPago}` : ""}
                      </span>
                    </>
                  ) : (
                    <span className="font-semibold text-rose-700">Nunca pagó</span>
                  )}
                </li>
                <li>
                  <span className="text-slate-500">Promedio de pago: </span>
                  {typeof c.promedioDiasPago === "number" ? (
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {c.promedioDiasPago} días
                    </span>
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </li>
              </ul>
            </div>
          </div>

          <section className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <p className="text-[0.65rem] font-bold uppercase tracking-wide text-slate-500">
              Antigüedad de deuda (ventas pendientes)
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">&lt; 30 días</p>
                <p className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                  {formatMoneda(c.antiguedadDeuda.corriente ?? 0)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">30–60</p>
                <p className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                  {formatMoneda(c.antiguedadDeuda.dias30a60 ?? 0)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">60–90</p>
                <p className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                  {formatMoneda(c.antiguedadDeuda.dias60a90 ?? 0)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">&gt; 90</p>
                <p className="font-mono text-sm font-semibold tabular-nums text-rose-700">
                  {formatMoneda(c.antiguedadDeuda.masde90 ?? 0)}
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <div className="section-header border-0 pb-0">
              <h2 className="section-title">Obras activas</h2>
            </div>
            <div className="table-shell">
              <table className="table-app">
                <thead>
                  <tr>
                    <th>Obra</th>
                    <th className="w-36 text-right">Saldo</th>
                    <th className="w-32"> </th>
                  </tr>
                </thead>
                <tbody>
                  {c.obrasConSaldo.map((o) => (
                    <tr key={o.id}>
                      <td className="font-medium">{o.nombre}</td>
                      <td
                        className={`text-right font-mono tabular-nums ${
                          o.saldo > 0 ? "text-rose-700" : "text-emerald-700"
                        }`}
                      >
                        {formatMoneda(o.saldo)}
                      </td>
                      <td>
                        <Link href={`/dashboard/obras/${o.id}`} className="link-app text-sm">
                          Abrir →
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {c.obrasConSaldo.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-slate-500">
                        Sin obras. Creá una en la pestaña «Obras».
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3">
            <div className="section-header border-0 pb-0">
              <h2 className="section-title">Comprobantes recientes</h2>
            </div>
            <div className="table-shell">
              <table className="table-app w-full min-w-[min(100%,28rem)]">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Archivo</th>
                    <th>Obra</th>
                    <th className="w-20"> </th>
                  </tr>
                </thead>
                <tbody>
                  {comprobantesRecientes.map((a) => (
                    <tr key={a.id}>
                      <td className="whitespace-nowrap text-slate-600">
                        {formatFechaCorta(a.createdAt)}
                      </td>
                      <td className="max-w-[180px] truncate font-medium">{a.nombre ?? "—"}</td>
                      <td className="text-slate-600">{a.obra?.nombre ?? "—"}</td>
                      <td>
                        <a
                          href={`/api/archivos/${a.id}/file`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-app text-sm"
                        >
                          Abrir
                        </a>
                      </td>
                    </tr>
                  ))}
                  {comprobantesRecientes.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-500">
                        Sin comprobantes.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === "movimientos" && (
        <div className="space-y-4 pb-6 lg:pb-0">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Ventas, pagos, devoluciones y ajustes. Seleccioná filas para eliminar o registrar devoluciones por cantidad.
          </p>
          <ObraMovimientosClient todoCliente clienteId={c.id} saldoObra={c.saldo} bulkActions />
        </div>
      )}

      {tab === "pagos" && (
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Cobros registrados (marcar comprobante pagado, cargar pago, etc.), del más reciente al más antiguo.{" "}
            <span className="font-medium text-slate-700">A ventas</span> es lo imputado a facturas o comprobantes;{" "}
            <span className="font-medium text-slate-700">Anticipo</span> es la parte del cobro que quedó como saldo a
            favor del cliente dentro de ese mismo movimiento. Si se borró el PDF del comprobante, el cobro puede seguir
            listado con la etiqueta «Comprobante borrado»: no suma anticipo en el saldo.
          </p>
          <div className="table-shell overflow-x-auto">
            <table className="table-app min-w-[44rem]">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th className="text-right">Importe</th>
                  <th>Medio</th>
                  <th className="text-right">A ventas</th>
                  <th className="text-right">Anticipo</th>
                  <th>Comprobante</th>
                  <th>Obra</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {c.historialPagos.map((p) => (
                  <tr key={p.id}>
                    <td className="whitespace-nowrap text-slate-600">{formatFechaCorta(p.fecha)}</td>
                    <td className="text-right font-mono text-sm font-semibold tabular-nums text-slate-900">
                      {formatMoneda(p.total)}
                    </td>
                    <td className="text-slate-700">{etiquetaMedioPago(p.medioPago)}</td>
                    <td className="text-right font-mono text-sm tabular-nums text-slate-700">
                      {p.imputadoAVentas > 0 ? formatMoneda(p.imputadoAVentas) : "—"}
                    </td>
                    <td className="text-right font-mono text-sm tabular-nums text-emerald-800">
                      {p.anticipo > 0 ? formatMoneda(p.anticipo) : "—"}
                    </td>
                    <td className="max-w-[10rem] text-slate-700">
                      <div className="flex flex-col gap-0.5">
                        <span className="truncate font-mono text-xs tabular-nums" title={p.comprobante ?? undefined}>
                          {p.comprobante ?? "—"}
                        </span>
                        {p.excluirDeAnticipoCartera && (
                          <span className="inline-flex w-fit rounded border border-amber-200 bg-amber-50 px-1 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-900">
                            Comprobante borrado
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="max-w-[7rem] truncate text-slate-600">{p.obra?.nombre ?? "—"}</td>
                    <td className="max-w-[14rem] truncate text-sm text-slate-600" title={p.descripcion}>
                      {p.descripcion}
                    </td>
                  </tr>
                ))}
                {c.historialPagos.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      Todavía no hay pagos registrados para este cliente.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">
            Podés cargar un pago o deuda previa desde{" "}
            <Link href={`/dashboard/carga?clienteId=${c.id}`} className="link-app">
              Registrar movimiento
            </Link>
            {" · "}
            <Link href={`/dashboard/carga?clienteId=${c.id}&tipo=saldo_anterior`} className="link-app">
              Saldo anterior
            </Link>
            .
          </p>
        </div>
      )}

      {tab === "comprobantes" && (
        <div className="table-shell">
          <table className="table-app w-full max-w-full min-w-[min(100%,32rem)] sm:min-w-[560px]">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Comprobante</th>
                <th>Obra</th>
                <th className="w-28">Estado</th>
                <th className="w-24">Ver</th>
                <th className="w-24"> </th>
              </tr>
            </thead>
            <tbody>
              {c.archivos.map((a) => (
                <tr key={a.id}>
                  <td className="whitespace-nowrap text-slate-600">{formatFechaCorta(a.createdAt)}</td>
                  <td className="font-mono text-sm font-semibold tabular-nums">
                    {a.comprobante ?? "—"}
                  </td>
                  <td className="text-slate-600">{a.obra?.nombre ?? "—"}</td>
                  <td>
                    <span
                      className={
                        estadoArchivo(a) === "Pagado"
                          ? "badge-ok"
                          : estadoArchivo(a) === "Parcial"
                            ? "badge-warn"
                            : estadoArchivo(a) === "Pendiente"
                              ? "badge-debt"
                              : "badge-ok"
                      }
                    >
                      {estadoArchivo(a)}
                    </span>
                    {a.ventasCount > 0 ? (
                      <span className="ml-2 text-xs text-slate-500">
                        {a.ventasPagadas}/{a.ventasCount}
                      </span>
                    ) : null}
                  </td>
                  <td>
                    <a
                      href={`/api/archivos/${a.id}/file`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link-app text-sm"
                    >
                      Abrir
                    </a>
                  </td>
                  <td>
                    <div className="flex items-center justify-end gap-2">
                      {a.ventasPagadas < a.ventasCount ? (
                        <MarcarComprobanteButton archivoId={a.id} />
                      ) : null}
                      <BorrarComprobanteButton archivoId={a.id} />
                    </div>
                  </td>
                </tr>
              ))}
              {c.archivos.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Sin comprobantes. Subí un PDF desde el encabezado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === "obras" && (
        <div className="space-y-4">
          <NuevaObraForm clienteId={c.id} />
          <div className="table-shell">
            <table className="table-app">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th className="w-56">Estado saldo</th>
                  <th className="w-36 text-right">Saldo</th>
                  <th className="w-40"> </th>
                  <th className="w-28 text-right"> </th>
                </tr>
              </thead>
              <tbody>
                {c.obrasConSaldo.map((o) => (
                  <tr key={o.id}>
                    <td className="font-medium text-slate-900">{o.nombre}</td>
                    <td>
                      <select
                        className="select-app text-sm"
                        value={o.estadoSaldo}
                        onChange={(e) => void patchEstadoSaldoObra(o.id, e.target.value as ObraSaldoDTO["estadoSaldo"])}
                      >
                        <option value="cerrado_facturado">{estadoSaldoLabel.cerrado_facturado}</option>
                        <option value="enviado_pendiente_pago">{estadoSaldoLabel.enviado_pendiente_pago}</option>
                        <option value="sin_facturar">{estadoSaldoLabel.sin_facturar}</option>
                      </select>
                    </td>
                    <td
                      className={`text-right font-mono tabular-nums font-medium ${
                        o.saldo > 0 ? "text-rose-700" : "text-emerald-700"
                      }`}
                    >
                      {formatMoneda(o.saldo)}
                    </td>
                    <td>
                      <Link href={`/dashboard/obras/${o.id}`} className="link-app text-sm">
                        Ver obra
                      </Link>
                    </td>
                    <td className="text-right">
                      <BorrarObraButton
                        obraId={o.id}
                        nombre={o.nombre}
                        clienteId={c.id}
                        alExito="refrescar"
                        etiqueta="Eliminar"
                        className="btn-ghost btn-danger-ghost py-1 px-2 text-xs opacity-70 hover:opacity-100 disabled:opacity-50"
                      />
                    </td>
                  </tr>
                ))}
                {c.obrasConSaldo.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      Sin obras. Creá una arriba.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "datos" && (
        <DatosClienteForm
          clienteId={c.id}
          nombre={c.nombre}
          tipo={c.tipo}
          nombrePersona={c.nombrePersona}
          apellido={c.apellido}
          cuit={c.cuit}
          email={c.email}
          telefono={c.telefono}
        />
      )}

      <ClienteAccionesMobileDock
        clienteId={c.id}
        nombre={c.nombre}
        saldo={c.saldo}
        hidden={tab === "movimientos"}
      />
    </div>
  );
}
