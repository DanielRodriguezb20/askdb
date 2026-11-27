import { Highlight, type PrismTheme } from "prism-react-renderer";
import { useEffect, useState } from "react";

const paperTheme: PrismTheme = {
  plain: {
    color: "#14213D",
    backgroundColor: "transparent",
  },
  styles: [
    { types: ["comment"], style: { color: "#6B7A8F", fontStyle: "italic" } },
    { types: ["keyword", "operator"], style: { color: "#1F4D8F" } },
    { types: ["string"], style: { color: "#1F7A4D" } },
    { types: ["number", "boolean"], style: { color: "#B45309" } },
    { types: ["function"], style: { color: "#6D28D9" } },
    { types: ["punctuation"], style: { color: "#3F4D66" } },
    { types: ["class-name"], style: { color: "#14213D", fontWeight: "600" } },
  ],
};

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  document.execCommand("copy");
  area.remove();
}

export function SqlViewer({ sql, label = "SQL generado" }: { sql: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timeout = window.setTimeout(() => setState("idle"), 2000);
    return () => window.clearTimeout(timeout);
  }, [state]);

  async function handleCopy() {
    try {
      await copyText(sql);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="overflow-hidden rounded-panel border border-line bg-paper-deep">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
          {label}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="rounded-control border border-line px-2 py-1 text-[11px] font-medium text-ink-soft transition hover:border-ink hover:text-ink"
        >
          {state === "copied" ? "Copiado" : state === "failed" ? "No se pudo copiar" : "Copiar"}
        </button>
      </div>

      <Highlight code={sql.trim()} language="sql" theme={paperTheme}>
        {({ tokens, getLineProps, getTokenProps }) => (
          <pre className="sql-scroll overflow-x-auto px-4 py-3 font-mono text-[13px] leading-relaxed">
            <code>
              {tokens.map((line, lineIndex) => {
                const lineProps = getLineProps({ line });
                return (
                  <div key={lineIndex} {...lineProps}>
                    {line.map((token, tokenIndex) => {
                      const tokenProps = getTokenProps({ token });
                      return <span key={tokenIndex} {...tokenProps} />;
                    })}
                  </div>
                );
              })}
            </code>
          </pre>
        )}
      </Highlight>
    </div>
  );
}
