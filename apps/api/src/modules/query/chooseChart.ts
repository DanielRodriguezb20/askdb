import { type ColumnInfo } from "../executor/QueryExecutor";
import { type ChartType } from "../llm/types";

/**
 * Regla determinista de elección de gráfico. La sugerencia de la IA no manda:
 * lo que define la visualización es la forma real de los datos.
 */
export function chooseChart(columns: ColumnInfo[], rows: unknown[][]): ChartType {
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
