import type { ChartType, ColumnType } from "./index";

interface ColumnLike {
  type: ColumnType;
}

/**
 * Regla determinista de elección de gráfico. La IA sugiere, pero el frontend
 * decide a partir de la forma real de los datos devueltos.
 */
export function chooseChart(columns: ColumnLike[], rows: unknown[][]): ChartType {
  const numeric = columns.filter((column) => column.type === "number");
  const text = columns.filter((column) => column.type === "text" || column.type === "unknown");
  const dates = columns.filter((column) => column.type === "date");

  if (rows.length === 1 && columns.length === 1 && numeric.length === 1) {
    return "kpi";
  }

  if (dates.length >= 1 && numeric.length >= 1 && text.length === 0) {
    return "line";
  }

  if (text.length >= 1 && numeric.length >= 1) {
    return "bar";
  }

  return "table";
}
