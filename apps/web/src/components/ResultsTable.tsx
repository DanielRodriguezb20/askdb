import type { QueryColumn } from "@askdb/shared";
import { useMemo, useState } from "react";

import { formatCell } from "../lib/format";

const PAGE_SIZE = 10;

type SortDirection = "asc" | "desc";

interface SortState {
  index: number;
  direction: SortDirection;
}

interface ResultsTableProps {
  columns: QueryColumn[];
  rows: unknown[][];
  truncated?: boolean;
}

function isNumeric(value: unknown): boolean {
  return (
    typeof value === "number" ||
    (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value)))
  );
}

function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  if (isNumeric(a) && isNumeric(b)) return Number(a) - Number(b);
  return String(a).localeCompare(String(b), "es", { sensitivity: "base", numeric: true });
}

export function ResultsTable({ columns, rows, truncated = false }: ResultsTableProps) {
  const [sort, setSort] = useState<SortState | null>(null);
  const [page, setPage] = useState(0);

  const sortedRows = useMemo(() => {
    if (!sort) return rows;
    const copy = [...rows];
    const factor = sort.direction === "asc" ? 1 : -1;
    copy.sort((a, b) => compareValues(a[sort.index], b[sort.index]) * factor);
    return copy;
  }, [rows, sort]);

  const total = sortedRows.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const start = currentPage * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, total);
  const visibleRows = sortedRows.slice(start, end);

  function toggleSort(index: number) {
    setSort((previous) => {
      if (!previous || previous.index !== index) return { index, direction: "asc" };
      return { index, direction: previous.direction === "asc" ? "desc" : "asc" };
    });
    setPage(0);
  }

  function ariaSort(index: number): "ascending" | "descending" | "none" {
    if (!sort || sort.index !== index) return "none";
    return sort.direction === "asc" ? "ascending" : "descending";
  }

  function handleExport() {
    if (total === 0) return;
    const escape = (value: unknown): string => {
      const text = value === null || value === undefined ? "" : String(value);
      return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const header = columns.map((column) => escape(column.name)).join(",");
    const body = sortedRows.map((row) => row.map(escape).join(",")).join("\n");
    const blob = new Blob([`\ufeff${header}\n${body}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "askdb-resultados.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="overflow-hidden rounded-panel border border-line bg-paper-raised">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="bg-paper-deep">
              {columns.map((column, index) => (
                <th
                  key={`${column.name}-${index}`}
                  scope="col"
                  aria-sort={ariaSort(index)}
                  className={`border-b border-line px-3 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted ${
                    column.type === "number" ? "text-right" : "text-left"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(index)}
                    className={`inline-flex items-center gap-1.5 transition hover:text-ink ${
                      column.type === "number" ? "flex-row-reverse" : ""
                    }`}
                  >
                    <span>{column.name}</span>
                    <span aria-hidden="true" className="text-[10px] text-line-strong">
                      {sort?.index === index ? (sort.direction === "asc" ? "↑" : "↓") : "↕"}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={Math.max(columns.length, 1)}
                  className="px-3 py-8 text-center text-sm text-ink-muted"
                >
                  La consulta no devolvió filas.
                </td>
              </tr>
            ) : (
              visibleRows.map((row, rowIndex) => (
                <tr
                  key={`${start}-${rowIndex}`}
                  className="border-b border-line/70 last:border-b-0 hover:bg-paper"
                >
                  {columns.map((column, columnIndex) => (
                    <td
                      key={`${column.name}-${columnIndex}`}
                      className={`px-3 py-2 align-top ${
                        column.type === "number"
                          ? "text-right font-mono tabular-nums"
                          : "text-left text-ink-soft"
                      }`}
                    >
                      {formatCell(row[columnIndex])}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2 border-t border-line px-3 py-2 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
          <span>{total === 0 ? "0 filas" : `${start + 1}–${end} de ${total} filas`}</span>
          {truncated ? (
            <span className="rounded-control border border-highlighter bg-highlighter/25 px-1.5 py-0.5 text-[10px] text-ink">
              Truncado por límite
            </span>
          ) : null}
          <button
            type="button"
            onClick={handleExport}
            disabled={total === 0}
            className="rounded-control border border-line px-2 py-1 text-[10px] font-medium text-ink-soft transition hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            Exportar CSV
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPage((value) => Math.max(0, value - 1))}
            disabled={currentPage === 0}
            className="rounded-control border border-line px-2 py-1 transition hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            Anterior
          </button>
          <span className="font-mono tabular-nums">
            {currentPage + 1}/{pageCount}
          </span>
          <button
            type="button"
            onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))}
            disabled={currentPage >= pageCount - 1}
            className="rounded-control border border-line px-2 py-1 transition hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>
  );
}
