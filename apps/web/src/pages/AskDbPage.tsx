import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { HistoryRecord } from "@askdb/shared";
import { useState, useEffect } from "react";

import { AppHeader } from "../components/AppHeader";
import { HistoryPanel } from "../components/HistoryPanel";
import { QueryInput } from "../components/QueryInput";
import { ResultPanel } from "../components/ResultPanel";
import { SchemaExplorer } from "../components/SchemaExplorer";
import { InlineError } from "../components/States";
import { api } from "../lib/api";
import { queryKeys } from "../lib/queryClient";

type SidebarPanel = "schema" | "history";

const DATASET_STATS = [
  { label: "pedidos", value: "15 000" },
  { label: "clientes", value: "2 000" },
  { label: "productos", value: "120" },
];

export function AskDbPage() {
  const queryClient = useQueryClient();
  const [question, setQuestion] = useState("");
  const [panel, setPanel] = useState<SidebarPanel>("schema");

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.getElementById("question")?.focus();
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const schemaQuery = useQuery({
    queryKey: queryKeys.schema,
    queryFn: api.schema,
  });

  const historyQuery = useQuery({
    queryKey: queryKeys.history,
    queryFn: () => api.history(25, 0),
  });

  const favoritesQuery = useQuery({
    queryKey: queryKeys.favorites,
    queryFn: api.favorites,
  });

  const queryMutation = useMutation({
    mutationFn: (value: string) => api.query(value),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.history });
      void queryClient.invalidateQueries({ queryKey: queryKeys.favorites });
    },
  });

  const favoriteMutation = useMutation({
    mutationFn: (input: { id: number; favorite: boolean }) =>
      api.setFavorite(input.id, input.favorite),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.history });
      void queryClient.invalidateQueries({ queryKey: queryKeys.favorites });
    },
  });

  const history = historyQuery.data?.records ?? [];
  const favorites = favoritesQuery.data?.records ?? [];

  function handleSubmit(value: string) {
    queryMutation.mutate(value);
  }

  function handleSelectHistory(value: string) {
    setQuestion(value);
    requestAnimationFrame(() => {
      document.getElementById("question")?.focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  function handleToggleFavorite(record: HistoryRecord) {
    const isFavorite = favorites.some((entry) => entry.id === record.id) || record.favorite;
    favoriteMutation.mutate({ id: record.id, favorite: !isFavorite });
  }

  const togglingId = favoriteMutation.isPending ? (favoriteMutation.variables?.id ?? null) : null;

  return (
    <div className="min-h-screen">
      <AppHeader />

      <main className="ledger-grid min-h-[calc(100vh-3.25rem)]">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-8">
          <div className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
                pregunta en español · sql validado
              </p>
              <h1 className="mt-2 text-3xl font-bold leading-[1.1] tracking-tight text-ink sm:text-4xl">
                Pregúntale a tu base <span className="marker">de datos</span>.
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
                AskDB genera la consulta, la revisa con un validador AST y la ejecuta en solo
                lectura. Tú ves siempre el SQL.
              </p>
            </div>

            <dl className="hidden shrink-0 grid-cols-3 gap-6 border-l border-line pl-6 lg:grid">
              {DATASET_STATS.map((stat) => (
                <div key={stat.label}>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                    {stat.label}
                  </dt>
                  <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-ink">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <QueryInput
            value={question}
            onChange={setQuestion}
            onSubmit={handleSubmit}
            pending={queryMutation.isPending}
          />

          <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
            <section aria-label="Resultado de la consulta" className="min-w-0">
              <ResultPanel
                result={queryMutation.data ?? null}
                error={queryMutation.error}
                pending={queryMutation.isPending}
              />
            </section>

            <aside className="min-w-0 lg:sticky lg:top-4">
              <div className="overflow-hidden rounded-panel border border-line bg-paper-raised">
                <div
                  className="flex border-b border-line"
                  role="tablist"
                  aria-label="Panel lateral"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={panel === "schema"}
                    onClick={() => setPanel("schema")}
                    className={`-mb-px flex-1 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                      panel === "schema"
                        ? "border-highlighter text-ink"
                        : "border-transparent text-ink-muted hover:text-ink"
                    }`}
                  >
                    Esquema
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={panel === "history"}
                    onClick={() => setPanel("history")}
                    className={`-mb-px flex-1 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                      panel === "history"
                        ? "border-highlighter text-ink"
                        : "border-transparent text-ink-muted hover:text-ink"
                    }`}
                  >
                    Historial
                    <span className="ml-1.5 font-mono text-[10px] text-ink-muted">
                      {history.length}
                    </span>
                  </button>
                </div>

                {panel === "schema" ? (
                  <SchemaExplorer
                    tables={schemaQuery.data?.tables ?? []}
                    loading={schemaQuery.isPending}
                    error={schemaQuery.isError}
                  />
                ) : (
                  <>
                    {favoriteMutation.isError ? (
                      <div className="border-b border-line p-3">
                        <InlineError message="No se pudo actualizar la favorita." />
                      </div>
                    ) : null}
                    <HistoryPanel
                      records={history}
                      favorites={favorites}
                      loading={historyQuery.isPending}
                      error={historyQuery.isError}
                      onSelect={handleSelectHistory}
                      onToggleFavorite={handleToggleFavorite}
                      togglingId={togglingId}
                    />
                  </>
                )}
              </div>

              <p className="mt-2 px-1 font-mono text-[10px] leading-relaxed text-ink-muted">
                El historial se guarda en una base separada y se identifica con tu sesión anónima.
              </p>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
