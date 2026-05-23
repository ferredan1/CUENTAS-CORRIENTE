import Link from "next/link";

/** Acciones de ventas/cobros en el panel (un solo primary por barra). */
export function DashboardPrimaryActions({
  includeNuevoCliente = true,
}: {
  includeNuevoCliente?: boolean;
}) {
  return (
    <div className="toolbar-cluster shrink-0 flex-wrap justify-end">
      <Link href="/dashboard/upload" className="btn-primary">
        Nueva venta
      </Link>
      <Link href="/dashboard/carga" className="btn-secondary">
        Registrar cobro
      </Link>
      {includeNuevoCliente ? (
        <Link href="/dashboard/clientes" className="btn-tertiary">
          Clientes
        </Link>
      ) : null}
    </div>
  );
}
