import type { QueryResponse } from "@askdb/shared";
import { chooseChart } from "@askdb/shared";

import { ApiError } from "../lib/api";
import { formatDuration } from "../lib/format";
import { ChartPanel } from "./ChartPanel";
import { KpiCard } from "./KpiCard";
import { ResultsTable } from "./ResultsTable";
import { SqlViewer } from "./SqlViewer";
import { EmptyState, LoadingState } from "./States";

interface ResultPanelProps {
  result: QueryResponse | null;
  error: unknown;
  pending: boolean;
}

interface ErrorDescription {
  title: string;
  message: string;
  sql?: string;
  tone: "neutral" | "error";
}

function describeError(error: unknown): ErrorDescription {
  if (error instanceof ApiError) {
    if (error.status === 429) {
      return {
        title: "Demasiadas consultas seguidas",
        message: "Espera un minuto y vuelve a intentarlo. El límite protege la cuota de la IA.",
        tone: "error",
      };
    }

    switch (error.code) {
      case "NOT_ANSWERABLE":
        return {
          title: "No se puede responder con este esquema",
          message: error.message,
          tone: "neutral",
        };
      case "SQL_REJECTED":
        return {
          title: "El validador bloqueó la consulta",
          message: error.message,
          sql: error.sql,
          tone: "error",
        };
      case "LLM_UNAVAILABLE":
        return {
          title: "El servicio de IA no responde",
          message: error.message,
          tone: "error",
        };
      case "QUERY_TIMEOUT":
        return {
          title: "La consulta tardó demasiado",
          message: "Prueba con un rango de fechas más corto o una pregunta más concreta.",
          tone: "error",
        };
      case "NETWORK_ERROR":
        return { title: "Sin conexión con la API", message: error.message, tone: "error" };
      default:
        return { title: "No se pudo completar la consulta", message: error.message, tone: "error" };
    }
  }

  if (error) {
    return {
      title: "Algo salió mal",
      message: "Ocurrió un error inesperado. Intenta de nuevo.",
      tone: "error",
    };
  }

  return {
    title: "Sin resultado",
    message: "Escribe una pregunta para empezar.",
    tone: "neutral",
  };
}

export function ResultPanel({ result, error, pending }: ResultPanelProps) {
  if (pending) {
    return <LoadingState label="Generando SQL y validando" />;
  }

  if (error) {
    const description = describeError(error);
    const isNeutral = description.tone === "neutral";
    return (
      <div className="result-enter space-y-3" role="alert">
        <div
          className={`rounded-panel border border-line bg-paper-raised p-5 ${
            isNeutral ? "border-l-4 border-l-highlighter" : "border-l-4 border-l-rejected"
          }`}
        >
          <p className="text-[15px] font-semibold text-ink">{description.title}</p>
          <p className="mt-1 max-w-prose text-sm text-ink-soft">{description.message}</p>
        </div>
        {description.sql ? <SqlViewer sql={description.sql} label="SQL bloqueado" /> : null}
      </div>
    );
  }

  const chartType =
    result && result.rows.length > 0 ? chooseChart(result.columns, result.rows) : "table";

  if (!result) {
    return (
      <EmptyState title="Tu primera consulta empieza arriba">
        <ol className="mt-1 space-y-1.5">
          <li>1. Escribe la pregunta como se la harías a un compañero.</li>
          <li>2. AskDB genera el SQL y lo revisa antes de ejecutarlo.</li>
          <li>3. Ves la tabla y puedes leer el SQL completo.</li>
        </ol>
        <p className="mt-3 text-xs text-ink-muted">
          Nada se ejecuta sin pasar por el validador y la conexión de solo lectura.
        </p>
      </EmptyState>
    );
  }

  return (
    <div className="result-enter space-y-3" role="status" aria-live="polite">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-ink-muted">
        <span>consulta #{result.id}</span>
        <span aria-hidden="true">·</span>
        <span>{formatDuration(result.durationMs)}</span>
        <span aria-hidden="true">·</span>
        <span>
          {result.rows.length} {result.rows.length === 1 ? "fila" : "filas"}
        </span>
        {result.retried ? (
          <span className="rounded-control border border-highlighter bg-highlighter/30 px-1.5 py-0.5 text-[10px] text-ink">
            corregida tras un fallo
          </span>
        ) : null}
      </div>

      <p className="max-w-prose text-[15px] leading-relaxed text-ink-soft">{result.explanation}</p>

      <SqlViewer sql={result.sql} />

      {chartType === "kpi" ? <KpiCard columns={result.columns} rows={result.rows} /> : null}
      {chartType === "bar" || chartType === "line" ? (
        <ChartPanel columns={result.columns} rows={result.rows} />
      ) : null}

      <ResultsTable columns={result.columns} rows={result.rows} truncated={result.truncated} />
    </div>
  );
}
