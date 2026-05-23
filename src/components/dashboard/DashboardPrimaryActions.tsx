import Link from "next/link";

/** Acciones de ventas/cobros en el panel (un solo primary por barra). */
export function DashboardPrimaryActions({
  includeNuevoCliente = true,
}: {
  includeNuevoCliente?: boolean;
}) {
  return (
    <div className="toolbar-responsive w-full sm:w-auto">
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
