import type { QueryColumn } from "@askdb/shared";

import { formatCell } from "../lib/format";

interface KpiCardProps {
  columns: QueryColumn[];
  rows: unknown[][];
}

export function KpiCard({ columns, rows }: KpiCardProps) {
  const label = columns[0]?.name ?? "Resultado";
  const value = rows[0]?.[0];

  return (
    <div className="rounded-panel border border-line bg-paper-raised p-6">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">{label}</p>
      <p className="mt-2 font-mono text-4xl font-semibold tabular-nums text-ink sm:text-5xl">
        {formatCell(value)}
      </p>
    </div>
  );
}
