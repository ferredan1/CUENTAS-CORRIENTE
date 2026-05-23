import { formatFechaCorta, formatFechaLargaHoy, formatMoneda } from "@/lib/format";
import { getServerUserId } from "@/lib/get-server-user-id";
import { obtenerActividadReciente } from "@/services/dashboard-metrics";
import { DashboardPanelTopBar } from "@/components/dashboard/DashboardPanelTopBar";
import { DashboardPrimaryActions } from "@/components/dashboard/DashboardPrimaryActions";
import { ChequesBannerServer } from "./ChequesBannerServer";
import { FacturasProveedorBannerServer } from "./FacturasProveedorBannerServer";
import { resumenCarteraPanel } from "@/services/clientes";
import { contarProveedores, resumirProveedores } from "@/services/proveedores";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const userId = await getServerUserId();
  if (!userId) redirect("/login");

  const { q } = await searchParams;
  const busqueda = q?.trim();
  if (busqueda) {
    redirect(`/dashboard/clientes?q=${encodeURIComponent(busqueda)}`);
  }

  const [carteraKpis, actividad, proveedoresResumen, proveedoresCount] = await Promise.all([
    resumenCarteraPanel(),
    obtenerActividadReciente(),
    resumirProveedores(),
    contarProveedores(),
  ]);

  const totalCartera = carteraKpis.totalCartera;
  const morosos = carteraKpis.morosos;
  const posicionNeta = totalCartera - proveedoresResumen.totalAPagar;
  const panelVacio = carteraKpis.clientesCount === 0 && proveedoresCount === 0;
  const fechaHoy = formatFechaLargaHoy();

  return (
    <div className="page-shell space-y-6 md:space-y-8">
      <header className="space-y-5 border-b border-slate-200/80 pb-6 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav className="text-sm text-slate-500 dark:text-slate-400" aria-label="Migas de pan">
            <span className="font-medium text-slate-800 dark:text-slate-100">Panel</span>
            <span className="mx-2 text-slate-300 dark:text-slate-600">/</span>
            <span>Resumen operativo</span>
          </nav>
          <time className="text-sm tabular-nums text-slate-500 dark:text-slate-400" dateTime={new Date().toISOString()}>
            {fechaHoy}
          </time>
        </div>
        <DashboardPanelTopBar initialQ="">
          <DashboardPrimaryActions />
        </DashboardPanelTopBar>
      </header>

      {panelVacio ? (
        <div className="panel-empty-hint rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-10 dark:border-slate-700 dark:bg-slate-900/40">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Sin datos cargados aún</p>
          <p className="mt-1 text-xs text-slate-500">
            Creá un cliente o un proveedor para ver métricas. Podés empezar por acá:
          </p>
          <div className="toolbar-cluster mt-4">
            <Link href="/dashboard/clientes" className="btn-primary">
              Ir a clientes
            </Link>
            <Link href="/dashboard/proveedores" className="btn-secondary">
              Ir a proveedores
            </Link>
            <Link href="/dashboard/upload" className="btn-tertiary">
              Nueva venta
            </Link>
            <Link href="/dashboard/carga" className="btn-tertiary">
              Registrar cobro
            </Link>
          </div>
        </div>
      ) : null}

      {!panelVacio ? (
        <section aria-labelledby="posicion-fin-heading" className="space-y-4">
          <h2 id="posicion-fin-heading" className="ui-label-strong text-slate-500">
            Posición financiera
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <div className="stat-kpi border-l-[4px] border-emerald-600 dark:border-emerald-500">
              <p className="stat-kpi-label text-emerald-800 dark:text-emerald-400">Posición neta</p>
              <p
                className={`stat-kpi-value ${
                  posicionNeta >= 0 ? "" : "text-rose-700 dark:text-rose-300"
                }`}
              >
                {formatMoneda(posicionNeta)}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Lo que te deben los clientes menos lo que debés a proveedores.
              </p>
            </div>

            <Link
              href="/dashboard/clientes"
              className="stat-kpi border-l-[4px] border-rose-500 transition-shadow hover:shadow-md dark:border-rose-500"
            >
              <p className="stat-kpi-label">Me deben (clientes)</p>
              <p
                className={`stat-kpi-value ${
                  totalCartera > 0 ? "text-rose-700 dark:text-rose-300" : ""
                }`}
              >
                {formatMoneda(totalCartera)}
              </p>
              {morosos > 0 ? (
                <span className="mt-2 inline-flex rounded-full bg-rose-100 px-2 py-0.5 text-[0.65rem] font-semibold text-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
                  {morosos} con deuda
                </span>
              ) : (
                <span className="mt-2 text-xs text-emerald-700 dark:text-emerald-400">Ver clientes →</span>
              )}
            </Link>

            <Link
              href="/dashboard/proveedores"
              className={`stat-kpi border-l-[4px] transition-shadow hover:shadow-md ${
                proveedoresResumen.totalAPagar > 0
                  ? "border-amber-600 dark:border-amber-500"
                  : "border-slate-300 dark:border-slate-600"
              }`}
            >
              <p className="stat-kpi-label">Debo (proveedores)</p>
              <p
                className={`stat-kpi-value ${
                  proveedoresResumen.totalAPagar > 0 ? "text-rose-800 dark:text-rose-200" : ""
                }`}
              >
                {formatMoneda(proveedoresResumen.totalAPagar)}
              </p>
              <span className="mt-2 text-xs text-slate-500 dark:text-slate-400">Ver proveedores →</span>
            </Link>
          </div>
        </section>
      ) : null}

      {!panelVacio ? (
        <section
          aria-labelledby="alertas-heading"
          className="border-t border-slate-200/80 pt-8 dark:border-slate-800"
        >
          <div className="mb-4">
            <h2 id="alertas-heading" className="section-title">
              Alertas
            </h2>
            <p className="mt-1 max-w-3xl text-xs text-slate-500 dark:text-slate-400">
              Cheques por vencer, facturas de proveedor y otros avisos automáticos.
            </p>
          </div>
          <div className="space-y-3">
            <ChequesBannerServer />
            <FacturasProveedorBannerServer />
          </div>
        </section>
      ) : null}

      {!panelVacio ? (
        <section
          aria-labelledby="actividad-reciente-heading"
          className="border-t border-slate-200/80 pt-8 dark:border-slate-800"
        >
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 id="actividad-reciente-heading" className="section-title">
                Actividad reciente
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Últimos registros en el sistema</p>
            </div>
            <div className="toolbar-cluster text-xs">
              <Link href="/dashboard/clientes" className="link-app font-medium">
                Todos los clientes
              </Link>
              <span className="text-slate-300">·</span>
              <Link href="/dashboard/proveedores" className="link-app font-medium">
                Todos los proveedores
              </Link>
            </div>
          </div>
          <div className="card-compact divide-y divide-slate-100 dark:divide-slate-800">
            <ul className="space-y-0 text-sm text-slate-700 dark:text-slate-200">
              <li className="flex gap-3 py-3 first:pt-0">
                <span className="w-10 shrink-0 text-[0.65rem] font-bold uppercase tracking-wide text-slate-400">
                  Mov.
                </span>
                <span className="min-w-0">
                  {actividad.ultimoMovimiento ? (
                    <>
                      <span className="capitalize">{actividad.ultimoMovimiento.tipo}</span>
                      {" · "}
                      {formatFechaCorta(actividad.ultimoMovimiento.fecha)}
                      <br />
                      <Link
                        href={`/dashboard/clientes/${actividad.ultimoMovimiento.clienteId}`}
                        className="font-semibold text-emerald-800 hover:underline dark:text-emerald-400"
                      >
                        {actividad.ultimoMovimiento.clienteNombre}
                      </Link>
                      <span className="text-slate-500 dark:text-slate-400">
                        {" "}
                        — {actividad.ultimoMovimiento.descripcion.slice(0, 72)}
                        {actividad.ultimoMovimiento.descripcion.length > 72 ? "…" : ""}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-500">Sin movimientos aún.</span>
                  )}
                </span>
              </li>
              <li className="flex gap-3 py-3">
                <span className="w-10 shrink-0 text-[0.65rem] font-bold uppercase tracking-wide text-slate-400">
                  Prov.
                </span>
                <span className="min-w-0">
                  {actividad.ultimoMovimientoProveedor ? (
                    <>
                      <span className="capitalize">{actividad.ultimoMovimientoProveedor.tipo}</span>
                      {" · "}
                      {formatFechaCorta(actividad.ultimoMovimientoProveedor.fecha)}
                      <br />
                      <Link
                        href={`/dashboard/proveedores/${actividad.ultimoMovimientoProveedor.proveedorId}`}
                        className="font-semibold text-amber-900 hover:underline dark:text-amber-200"
                      >
                        {actividad.ultimoMovimientoProveedor.proveedorNombre}
                      </Link>
                      <span className="text-slate-500 dark:text-slate-400">
                        {" "}
                        — {actividad.ultimoMovimientoProveedor.descripcion.slice(0, 72)}
                        {actividad.ultimoMovimientoProveedor.descripcion.length > 72 ? "…" : ""}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-500">Sin movimientos proveedor aún.</span>
                  )}
                </span>
              </li>
              <li className="flex gap-3 py-3">
                <span className="w-10 shrink-0 text-[0.65rem] font-bold uppercase tracking-wide text-slate-400">
                  PDF
                </span>
                <span className="min-w-0">
                  {actividad.ultimoPdf ? (
                    <>
                      {formatFechaCorta(actividad.ultimoPdf.createdAt)}
                      {" · "}
                      <span className="font-medium">{actividad.ultimoPdf.nombre ?? "Archivo"}</span>
                      <br />
                      <Link
                        href={`/dashboard/clientes/${actividad.ultimoPdf.clienteId}`}
                        className="text-emerald-800 hover:underline dark:text-emerald-400"
                      >
                        {actividad.ultimoPdf.clienteNombre}
                      </Link>
                    </>
                  ) : (
                    <span className="text-slate-500">Sin PDFs aún.</span>
                  )}
                </span>
              </li>
              <li className="flex gap-3 py-3">
                <span className="w-10 shrink-0 text-[0.65rem] font-bold uppercase tracking-wide text-slate-400">
                  Alta
                </span>
                <span className="min-w-0">
                  {actividad.ultimoCliente ? (
                    <>
                      Cliente{" "}
                      <Link
                        href={`/dashboard/clientes/${actividad.ultimoCliente.id}`}
                        className="font-semibold text-emerald-800 hover:underline dark:text-emerald-400"
                      >
                        {actividad.ultimoCliente.nombre}
                      </Link>
                      <span className="text-slate-500 dark:text-slate-400">
                        {" "}
                        · {formatFechaCorta(actividad.ultimoCliente.createdAt)}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </span>
              </li>
              <li className="flex gap-3 py-3 last:pb-0">
                <span className="w-10 shrink-0 text-[0.65rem] font-bold uppercase tracking-wide text-slate-400">
                  Alta
                </span>
                <span className="min-w-0">
                  {actividad.ultimoProveedor ? (
                    <>
                      Proveedor{" "}
                      <Link
                        href={`/dashboard/proveedores/${actividad.ultimoProveedor.id}`}
                        className="font-semibold text-amber-900 hover:underline dark:text-amber-200"
                      >
                        {actividad.ultimoProveedor.nombre}
                      </Link>
                      <span className="text-slate-500 dark:text-slate-400">
                        {" "}
                        · {formatFechaCorta(actividad.ultimoProveedor.createdAt)}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </span>
              </li>
            </ul>
          </div>
        </section>
      ) : null}
    </div>
  );
}
