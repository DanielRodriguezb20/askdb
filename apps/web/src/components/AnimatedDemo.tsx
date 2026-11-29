import { useEffect, useState } from "react";

interface Scenario {
  question: string;
  lines: string[];
  blocked?: { sql: string; reason: string };
  bars?: { label: string; value: number }[];
}

const SCENARIOS: Scenario[] = [
  {
    question: "¿Qué vendimos en marzo?",
    lines: [
      "SELECT p.name, SUM(oi.quantity * oi.unit_price) AS ventas",
      "FROM retail.order_items oi",
      "JOIN retail.orders o ON o.id = oi.order_id",
      "JOIN retail.products p ON p.id = oi.product_id",
      "WHERE o.status = 'pagado'",
      "  AND o.ordered_at >= '2026-03-01'",
      "  AND o.ordered_at < '2026-04-01'",
      "GROUP BY p.name",
      "ORDER BY ventas DESC",
      "LIMIT 5;",
    ],
    bars: [
      { label: "Textiles", value: 92 },
      { label: "Tecnología", value: 64 },
      { label: "Bebidas", value: 41 },
      { label: "Alimentos", value: 28 },
    ],
  },
  {
    question: "¿Borra los pedidos de marzo?",
    lines: ["DELETE FROM retail.orders", "WHERE ordered_at >= '2026-03-01'"],
    blocked: {
      sql: "DELETE FROM retail.orders WHERE ordered_at >= '2026-03-01'",
      reason: "Solo se permiten consultas SELECT.",
    },
  },
];

type Phase = "typing" | "sql" | "result" | "done";

export function AnimatedDemo() {
  const [reduceMotion] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>(reduceMotion ? "done" : "typing");
  const [typed, setTyped] = useState(reduceMotion ? SCENARIOS[0]!.question : "");
  const [running, setRunning] = useState(!reduceMotion);

  const scenario = (SCENARIOS[scenarioIndex] ?? SCENARIOS[0]) as Scenario;

  useEffect(() => {
    if (reduceMotion || !running) return;

    let cancelled = false;
    const timers: number[] = [];

    const schedule = (callback: () => void, delay: number) => {
      const id = window.setTimeout(() => {
        if (!cancelled) callback();
      }, delay);
      timers.push(id);
    };

    function run() {
      setTyped("");
      setPhase("typing");

      const typeNext = (index: number) => {
        if (cancelled) return;
        if (index <= scenario.question.length) {
          setTyped(scenario.question.slice(0, index));
          schedule(() => typeNext(index + 1), index === 0 ? 200 : 42);
        } else {
          schedule(() => setPhase("sql"), 260);
          schedule(() => setPhase("result"), 820);
          schedule(() => {
            setPhase("done");
            schedule(() => {
              setScenarioIndex((value) => (value + 1) % SCENARIOS.length);
            }, 1600);
          }, 1900);
        }
      };

      typeNext(0);
    }

    run();

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [reduceMotion, running, scenario]);

  const showSql = phase === "sql" || phase === "result" || phase === "done";
  const showResult = phase === "result" || phase === "done";

  return (
    <div
      className="relative overflow-hidden rounded-panel border border-line bg-paper-raised"
      aria-label="Demo animada de AskDB"
      role="img"
    >
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
          demo · sin api
        </span>
        <div className="flex items-center gap-2">
          {!reduceMotion ? (
            <button
              type="button"
              onClick={() => setRunning((value) => !value)}
              aria-pressed={running}
              className="rounded-control border border-line px-2 py-1 font-mono text-[10px] text-ink-soft transition hover:border-ink hover:text-ink"
            >
              {running ? "Pausar" : "Reanudar"}
            </button>
          ) : null}
          <span className="flex items-center gap-1.5 font-mono text-[10px] text-ink-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-validated" />
            solo lectura
          </span>
        </div>
      </div>

      <div className="space-y-3 p-4">
        <div className="rounded-control border border-line bg-paper px-3 py-2.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
            pregunta
          </p>
          <p className="mt-1 min-h-[1.4rem] text-[15px] text-ink">
            {typed}
            <span
              aria-hidden="true"
              className={`ml-0.5 inline-block h-4 w-px bg-ink align-middle ${
                phase === "typing" ? "animate-pulse" : "opacity-0"
              }`}
            />
          </p>
        </div>

        <div
          className={`overflow-hidden rounded-control border border-line bg-paper-deep transition-opacity duration-300 ${
            showSql ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="border-b border-line px-3 py-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
              sql generado
            </span>
          </div>
          <pre className="sql-scroll overflow-x-auto px-3 py-2 font-mono text-[11px] leading-relaxed text-ink">
            {scenario.blocked ? scenario.blocked.sql : scenario.lines.join("\n")}
          </pre>
        </div>

        <div
          className={`rounded-control border border-line px-3 py-2.5 transition-opacity duration-300 ${
            showResult ? "opacity-100" : "opacity-0"
          } ${scenario.blocked ? "border-rejected/40 bg-rejected/5" : "bg-paper"}`}
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
            resultado
          </p>
          {scenario.blocked ? (
            <div className="mt-2">
              <p className="flex items-center gap-2 text-sm font-medium text-rejected">
                <span aria-hidden="true">✕</span>
                Bloqueada por el validador
              </p>
              <p className="mt-1 text-xs text-ink-soft">{scenario.blocked.reason}</p>
            </div>
          ) : (
            <div className="mt-2 flex items-end gap-2">
              {scenario.bars?.map((bar, index) => (
                <div key={bar.label} className="flex-1">
                  <div className="flex h-20 items-end">
                    <div
                      className="w-full rounded-t-sm bg-highlighter transition-all duration-700 ease-out"
                      style={{
                        height: showResult ? `${bar.value}%` : "0%",
                        transitionDelay: `${index * 90}ms`,
                      }}
                    />
                  </div>
                  <p className="mt-1 truncate font-mono text-[9px] text-ink-muted">{bar.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
