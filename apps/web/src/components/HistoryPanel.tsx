import type { HistoryRecord, HistoryStatus } from "@askdb/shared";
import { useState } from "react";

import { formatDateTime } from "../lib/format";
import { InlineError, LoadingState } from "./States";

const STATUS_LABEL: Record<HistoryStatus, string> = {
  ok: "Ejecutada",
  rejected: "Bloqueada",
  error: "Error",
};

interface HistoryPanelProps {
  records: HistoryRecord[];
  favorites: HistoryRecord[];
  loading: boolean;
  error?: boolean;
  onSelect: (question: string) => void;
  onToggleFavorite: (record: HistoryRecord) => void;
  togglingId: number | null;
}

export function HistoryPanel({
  records,
  favorites,
  loading,
  error = false,
  onSelect,
  onToggleFavorite,
  togglingId,
}: HistoryPanelProps) {
  const [tab, setTab] = useState<"recent" | "favorites">("recent");
  const favoriteIds = new Set(favorites.map((record) => record.id));
  const visible = tab === "recent" ? records : favorites;

  return (
    <div>
      <div className="flex border-b border-line" role="tablist" aria-label="Historial de consultas">
        {(
          [
            { id: "recent", label: "Recientes", count: records.length },
            { id: "favorites", label: "Favoritas", count: favorites.length },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`-mb-px flex-1 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
              tab === item.id
                ? "border-highlighter text-ink"
                : "border-transparent text-ink-muted hover:text-ink"
            }`}
          >
            {item.label}
            <span className="ml-1.5 font-mono text-[10px] text-ink-muted">{item.count}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="p-4">
          <LoadingState label="Cargando historial" />
        </div>
      ) : error ? (
        <div className="p-4">
          <InlineError message="No se pudo cargar el historial." />
        </div>
      ) : visible.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-ink-muted">
          {tab === "recent"
            ? "Aún no hay consultas en esta sesión."
            : "Marca una consulta con la estrella para guardarla aquí."}
        </p>
      ) : (
        <ul className="max-h-[28rem] overflow-y-auto">
          {visible.map((record) => {
            const isFavorite = favoriteIds.has(record.id);
            return (
              <li key={record.id} className="border-b border-line/70 last:border-b-0">
                <div className="flex items-start gap-1.5 px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => onSelect(record.question)}
                    className="group min-w-0 flex-1 text-left"
                    title="Usar esta pregunta"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          record.status === "ok" ? "bg-validated" : "bg-rejected"
                        }`}
                      />
                      <span className="text-[11px] font-medium text-ink-muted">
                        {STATUS_LABEL[record.status]}
                      </span>
                      <span className="font-mono text-[10px] text-ink-muted">
                        {formatDateTime(record.createdAt)}
                      </span>
                    </span>
                    <span className="mt-1 block text-[13px] leading-snug text-ink decoration-line underline-offset-4 group-hover:underline">
                      {record.question}
                    </span>
                    <span className="mt-0.5 block font-mono text-[10px] text-ink-muted">
                      {record.rowsReturned !== null
                        ? `${record.rowsReturned} filas`
                        : (record.rejectReason ?? "Sin resultados")}
                      {record.retried ? " · reintentada" : ""}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(record)}
                    disabled={togglingId === record.id}
                    aria-pressed={isFavorite}
                    aria-label={isFavorite ? "Quitar de favoritas" : "Marcar como favorita"}
                    title={isFavorite ? "Quitar de favoritas" : "Marcar como favorita"}
                    className={`rounded-control px-1.5 py-1 text-base leading-none transition disabled:opacity-40 ${
                      isFavorite
                        ? "text-ink hover:bg-paper-deep"
                        : "text-line-strong hover:bg-paper-deep hover:text-ink"
                    }`}
                  >
                    {isFavorite ? "★" : "☆"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
