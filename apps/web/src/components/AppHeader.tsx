import { Link } from "react-router-dom";

import { getSessionId, shortSessionId } from "../lib/session";

export function AppHeader() {
  const session = getSessionId();

  return (
    <header className="border-b border-line bg-paper/95 backdrop-blur-[2px]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/app" className="group flex items-baseline gap-2.5">
          <span className="text-xl font-bold tracking-tight text-ink">
            Ask<span className="marker">DB</span>
          </span>
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted sm:inline">
            demo · retail
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <span
            className="hidden items-center gap-1.5 font-mono text-[10px] text-ink-muted sm:flex"
            title="Identificador de tu sesión anónima"
          >
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-validated" />
            sesión {shortSessionId(session)}
          </span>
          <a
            href="https://github.com/DanielRodriguezb20/askdb"
            target="_blank"
            rel="noreferrer"
            className="rounded-control border border-line px-2.5 py-1 text-xs font-medium text-ink-soft transition hover:border-ink hover:text-ink"
          >
            GitHub
          </a>
        </div>
      </div>
    </header>
  );
}
