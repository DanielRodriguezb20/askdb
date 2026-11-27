import { useState, type FormEvent, type KeyboardEvent } from "react";

export const EXAMPLE_QUESTIONS = [
  "¿Cuántos clientes hay por región?",
  "¿Cuáles son los 5 productos más vendidos?",
  "¿Cuánto vendimos cada mes del último año?",
  "¿Qué categorías generan más ventas?",
];

const MAX_LENGTH = 500;

interface QueryInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (question: string) => void;
  pending: boolean;
}

export function QueryInput({ value, onChange, onSubmit, pending }: QueryInputProps) {
  const [touched, setTouched] = useState(false);
  const trimmed = value.trim();
  const valid = trimmed.length >= 3 && trimmed.length <= MAX_LENGTH;
  const showHint = touched && trimmed.length > 0 && trimmed.length < 3;

  function submit() {
    setTouched(true);
    if (!valid || pending) return;
    onSubmit(trimmed);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-panel border border-line bg-paper-raised shadow-[0_1px_0_0_rgba(20,33,61,0.08)] transition focus-within:border-ink"
    >
      <div className="px-4 pt-3">
        <label htmlFor="question" className="sr-only">
          Pregunta en español
        </label>
        <textarea
          id="question"
          name="question"
          rows={2}
          maxLength={MAX_LENGTH}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => setTouched(true)}
          placeholder="Ej. ¿Cuántos clientes hay por región?"
          aria-describedby="question-hint"
          className="w-full resize-none bg-transparent text-lg leading-snug text-ink placeholder:text-ink-muted/70 focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-3 border-t border-line px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {EXAMPLE_QUESTIONS.slice(0, 3).map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => onChange(example)}
              className="rounded-control border border-transparent px-1.5 py-1 text-left text-xs text-ink-soft underline decoration-line decoration-dotted underline-offset-4 transition hover:border-line hover:bg-paper hover:text-ink"
            >
              {example}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="font-mono text-[11px] tabular-nums text-ink-muted">
            {value.length}/{MAX_LENGTH}
          </span>
          <button
            type="submit"
            disabled={pending || !valid}
            className="rounded-control border border-ink bg-highlighter px-4 py-2 text-sm font-semibold text-ink shadow-lift transition active:translate-x-px active:translate-y-px active:shadow-lift-pressed disabled:cursor-not-allowed disabled:border-line-strong disabled:bg-paper-deep disabled:text-ink-muted disabled:shadow-none"
          >
            {pending ? "Consultando…" : "Consultar"}
          </button>
        </div>
      </div>

      <div className="px-4 pb-2">
        <p id="question-hint" className="text-[11px] text-ink-muted">
          {showHint
            ? "Escribe al menos 3 caracteres."
            : "Enter para consultar · Shift + Enter para una línea nueva"}
        </p>
      </div>
    </form>
  );
}
