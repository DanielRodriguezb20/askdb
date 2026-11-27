import type { ReactNode } from "react";

interface LoadingStateProps {
  label: string;
}

export function LoadingState({ label }: LoadingStateProps) {
  return (
    <div
      className="result-enter rounded-panel border border-line bg-paper-raised p-6"
      role="status"
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">{label}</p>
      <div className="mt-4 space-y-2.5">
        <div className="h-3 w-2/3 animate-pulse rounded-sm bg-paper-deep" />
        <div className="h-3 w-5/6 animate-pulse rounded-sm bg-paper-deep" />
        <div className="h-3 w-1/2 animate-pulse rounded-sm bg-paper-deep" />
      </div>
      <span className="sr-only">Cargando resultados</span>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  children?: ReactNode;
}

export function EmptyState({ title, children }: EmptyStateProps) {
  return (
    <div className="rounded-panel border border-dashed border-line-strong bg-paper-raised/60 p-6">
      <p className="text-[15px] font-semibold text-ink">{title}</p>
      {children ? <div className="mt-2 max-w-prose text-sm text-ink-soft">{children}</div> : null}
    </div>
  );
}

export function InlineError({ message }: { message: string }) {
  return (
    <p className="rounded-control border border-rejected/30 bg-rejected/5 px-3 py-2 text-sm text-rejected">
      {message}
    </p>
  );
}
