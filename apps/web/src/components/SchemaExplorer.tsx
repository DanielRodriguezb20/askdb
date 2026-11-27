import type { SchemaTable } from "@askdb/shared";
import { useMemo, useState } from "react";

import { InlineError, LoadingState } from "./States";

interface SchemaExplorerProps {
  tables: SchemaTable[];
  loading: boolean;
  error: boolean;
}

export function SchemaExplorer({ tables, loading, error }: SchemaExplorerProps) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return tables;
    return tables
      .map((table) => {
        const tableMatches =
          table.name.toLowerCase().includes(term) ||
          (table.comment?.toLowerCase().includes(term) ?? false);
        const columns = table.columns.filter(
          (column) =>
            column.name.toLowerCase().includes(term) ||
            (column.comment?.toLowerCase().includes(term) ?? false),
        );
        return tableMatches ? table : { ...table, columns };
      })
      .filter((table) => table.columns.length > 0);
  }, [search, tables]);

  if (loading) {
    return (
      <div className="p-4">
        <LoadingState label="Leyendo el esquema" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4">
        <InlineError message="No se pudo cargar el esquema. Revisa que la API esté en marcha." />
      </div>
    );
  }

  return (
    <div>
      <div className="border-b border-line p-3">
        <label htmlFor="schema-search" className="sr-only">
          Buscar en el esquema
        </label>
        <input
          id="schema-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar tabla o columna"
          className="w-full rounded-control border border-line bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-ink focus:outline-none"
        />
        <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
          {filtered.length} de {tables.length} tablas · retail
        </p>
      </div>

      <div className="max-h-[28rem] overflow-y-auto">
        {filtered.length === 0 ? (
          <p className="px-4 py-6 text-sm text-ink-muted">
            Ninguna tabla coincide con la búsqueda.
          </p>
        ) : (
          filtered.map((table) => (
            <details key={table.name} className="group border-b border-line last:border-b-0">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-3 px-4 py-2.5 transition hover:bg-paper [&::-webkit-details-marker]:hidden">
                <span>
                  <span className="block font-mono text-[13px] font-medium text-ink">
                    retail.{table.name}
                  </span>
                  {table.comment ? (
                    <span className="mt-0.5 block text-xs text-ink-muted">{table.comment}</span>
                  ) : null}
                </span>
                <span className="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-ink-muted">
                  {table.columns.length}
                  <span aria-hidden="true" className="inline-block transition group-open:rotate-90">
                    ▸
                  </span>
                </span>
              </summary>

              <ul className="border-t border-line/70 bg-paper px-4 py-2">
                {table.columns.map((column) => (
                  <li
                    key={column.name}
                    className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 border-b border-line/40 py-1.5 last:border-b-0"
                  >
                    <span className="font-mono text-xs text-ink">{column.name}</span>
                    <span className="rounded-control bg-paper-deep px-1.5 py-0.5 font-mono text-[10px] text-ink-soft">
                      {column.type}
                      {column.nullable ? "" : " · not null"}
                    </span>
                    {column.comment ? (
                      <span className="w-full text-[11px] text-ink-muted">{column.comment}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </details>
          ))
        )}
      </div>
    </div>
  );
}
