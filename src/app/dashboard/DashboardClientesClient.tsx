"use client";

import { ClientesTable, type ClienteTablaRow } from "@/components/clientes/ClientesTable";
import { FiltrosClientesPopup } from "@/components/clientes/FiltrosClientesPopup";
import { IconSearch } from "@/components/UiIcons";
import type { FiltroClientesTabla, OrdenClientesTabla } from "@/types/clientes-tabla";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}

const PAGE_LIMIT = 50;

function mapApiToRow(raw: Record<string, unknown>): ClienteTablaRow {
  const ult = raw.ultimoMovimientoFecha;
  return {
    id: String(raw.id),
    nombre: String(raw.nombre ?? ""),
    tipo: String(raw.tipo ?? ""),
    cuit: (raw.cuit as string | null) ?? null,
    telefono: (raw.telefono as string | null) ?? null,
    saldo: Number(raw.saldo ?? 0),
    deudaMas90: raw.deudaMas90 != null ? Number(raw.deudaMas90) : undefined,
    estadoCobranza: raw.estadoCobranza as ClienteTablaRow["estadoCobranza"],
    ultimoMovimientoFecha:
      ult === null || ult === undefined
        ? null
        : typeof ult === "string"
          ? ult
          : (ult as Date).toISOString?.() ?? String(ult),
    obrasCount: Number(raw.obrasCount ?? 0),
  };
}

function buildListUrl(q: string, filtro: FiltroClientesTabla, orderBy: OrdenClientesTabla, base: string) {
  const params = new URLSearchParams();
  if (q.trim()) params.set("q", q.trim());
  if (filtro !== "todos") params.set("filtro", filtro);
  if (orderBy !== "nombre") params.set("orderBy", orderBy);
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

export function DashboardClientesClient({
  initialQ,
  initialFiltro,
  initialOrderBy,
  initialClientes,
  initialNextCursor,
  showCargarPagoButton = false,
  hideSearchBar = false,
  listBasePath = "/dashboard/clientes",
}: {
  initialQ: string;
  initialFiltro: FiltroClientesTabla;
  initialOrderBy: OrdenClientesTabla;
  initialClientes: ClienteTablaRow[];
  initialNextCursor: string | null;
  showCargarPagoButton?: boolean;
  hideSearchBar?: boolean;
  listBasePath?: string;
}) {
  const router = useRouter();
  const [q, setQ] = useState(initialQ);
  const debouncedQ = useDebouncedValue(q, 300);
  const [filtro, setFiltro] = useState<FiltroClientesTabla>(initialFiltro);
  const [orderBy, setOrderBy] = useState<OrdenClientesTabla>(
    initialOrderBy === "dias_sin_pagar" ? "nombre" : initialOrderBy,
  );
  const [clientes, setClientes] = useState<ClienteTablaRow[]>(initialClientes);
  const [nextCursor, setNextCursor] = useState<string | null>(initialNextCursor);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const nextCursorRef = useRef<string | null>(initialNextCursor);

  useEffect(() => {
    nextCursorRef.current = nextCursor;
  }, [nextCursor]);

  useEffect(() => {
    setQ(initialQ);
  }, [initialQ]);

  useEffect(() => {
    setFiltro(initialFiltro);
    setOrderBy(initialOrderBy === "dias_sin_pagar" ? "nombre" : initialOrderBy);
  }, [initialFiltro, initialOrderBy]);

  const hayBusqueda = Boolean(q.trim());

  useEffect(() => {
    if (hideSearchBar) return;
    if (typeof window === "undefined") return;
    if (window.innerWidth > 768) {
      searchInputRef.current?.focus();
    }
  }, [hideSearchBar]);

  const syncUrl = useCallback(
    (nextQ: string, nextFiltro: FiltroClientesTabla, nextOrder: OrdenClientesTabla) => {
      if (hideSearchBar) return;
      router.replace(buildListUrl(nextQ, nextFiltro, nextOrder, listBasePath), { scroll: false });
    },
    [hideSearchBar, listBasePath, router],
  );

  const fetchPage = useCallback(
    async (opts: {
      q: string;
      filtro: FiltroClientesTabla;
      orderBy: OrdenClientesTabla;
      cursor: string | null;
      append: boolean;
      signal: AbortSignal;
    }) => {
      const params = new URLSearchParams();
      params.set("pageMode", "cursor");
      params.set("listMode", "tabla");
      params.set("limit", String(PAGE_LIMIT));
      params.set("filtro", opts.filtro);
      params.set("orderBy", opts.orderBy);
      if (opts.q.trim()) params.set("q", opts.q.trim());
      if (opts.cursor) params.set("cursor", opts.cursor);

      const res = await fetch(`/api/clientes?${params.toString()}`, {
        credentials: "same-origin",
        signal: opts.signal,
      });
      const data = (await res.json()) as {
        clientes?: Record<string, unknown>[];
        nextCursor?: string | null;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Error");
      const rows = (data.clientes ?? []).map(mapApiToRow);
      const nc = data.nextCursor ?? null;
      if (opts.append) {
        setClientes((prev) => {
          const seen = new Set(prev.map((c) => c.id));
          const extra = rows.filter((r) => !seen.has(r.id));
          return [...prev, ...extra];
        });
      } else {
        setClientes(rows);
      }
      setNextCursor(nc);
    },
    [],
  );

  useEffect(() => {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setLoading(true);
    setError(null);
    syncUrl(debouncedQ, filtro, orderBy);
    void (async () => {
      try {
        await fetchPage({
          q: debouncedQ,
          filtro,
          orderBy,
          cursor: null,
          append: false,
          signal: ac.signal,
        });
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setError(e instanceof Error ? e.message : "Error");
      } finally {
        if (!ac.signal.aborted) setLoading(false);
      }
    })();
    return () => ac.abort();
  }, [debouncedQ, filtro, orderBy, fetchPage, syncUrl]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const hit = entries.some((e) => e.isIntersecting);
        const cur = nextCursorRef.current;
        if (!hit || loadingMore || loading || !cur) return;
        setLoadingMore(true);
        setError(null);
        const ac = new AbortController();
        void (async () => {
          try {
            await fetchPage({
              q: debouncedQ,
              filtro,
              orderBy,
              cursor: cur,
              append: true,
              signal: ac.signal,
            });
          } catch (e) {
            setError(e instanceof Error ? e.message : "Error");
          } finally {
            setLoadingMore(false);
          }
        })();
      },
      { root: null, rootMargin: "120px", threshold: 0 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [loadingMore, loading, debouncedQ, filtro, orderBy, fetchPage, nextCursor]);

  return (
    <section className="space-y-4">
      {!hideSearchBar ? (
        <div className="card-compact space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <IconSearch className="size-5" />
              </span>
              <input
                id="q"
                ref={searchInputRef}
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Nombre, CUIT, teléfono o comprobante…"
                className="input-app h-11 pl-11"
                autoComplete="off"
              />
            </div>
            <div className="toolbar-responsive w-full sm:w-auto sm:shrink-0">
              <FiltrosClientesPopup
                filtro={filtro}
                orderBy={orderBy}
                disabled={loading}
                onApply={(f, o) => {
                  setFiltro(f);
                  setOrderBy(o);
                }}
              />
              {hayBusqueda ? (
                <button type="button" className="btn-tertiary" onClick={() => setQ("")}>
                  Limpiar búsqueda
                </button>
              ) : null}
              {showCargarPagoButton ? (
                <Link href="/dashboard/carga" className="btn-tertiary">
                  Registrar cobro
                </Link>
              ) : null}
            </div>
          </div>
          <p className="text-xs text-slate-500">
            {loading ? "Actualizando lista…" : (
              <>
                <span className="font-medium text-slate-700 dark:text-slate-300">{clientes.length}</span> cliente
                {clientes.length === 1 ? "" : "s"} · clic en una fila para abrir la ficha
              </>
            )}
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FiltrosClientesPopup
            filtro={filtro}
            orderBy={orderBy}
            disabled={loading}
            onApply={(f, o) => {
              setFiltro(f);
              setOrderBy(o);
            }}
          />
          {hideSearchBar && hayBusqueda ? (
            <button
              type="button"
              className="btn-tertiary text-xs"
              onClick={() => {
                setQ("");
                router.replace("/dashboard", { scroll: false });
              }}
            >
              Limpiar búsqueda
            </button>
          ) : null}
        </div>
      )}

      {error ? (
        <p className="alert-error" role="alert">
          {error}
        </p>
      ) : null}

      {(clientes.length > 0 || loading) && (
        <ClientesTable
          rows={clientes}
          orderBy={orderBy}
          onOrderByChange={setOrderBy}
          sentinelRef={sentinelRef}
          loadingMore={loadingMore}
        />
      )}

      {clientes.length === 0 && !loading ? (
        <div className="empty-state rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-12 dark:border-slate-700 dark:bg-slate-900/30">
          <p className="empty-state-title">
            {debouncedQ.trim() || filtro !== "todos" ? "Sin resultados" : "Todavía no hay clientes"}
          </p>
          <p className="empty-state-hint">
            {debouncedQ.trim() || filtro !== "todos"
              ? "Probá otra búsqueda o limpiá los filtros."
              : "Creá un cliente y registrá una venta o un cobro."}
          </p>
        </div>
      ) : null}
    </section>
  );
}
