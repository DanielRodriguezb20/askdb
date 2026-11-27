export type ChartType = "bar" | "line" | "kpi" | "table";

export interface LlmRequest {
  question: string;
  schema: string;
  /** SQL del intento anterior, para la auto-corrección. */
  previousSql?: string;
  /** Motivo del fallo anterior, para la auto-corrección. */
  error?: string;
}

export interface LlmOutput {
  sql: string | null;
  explanation: string;
  chart: ChartType;
}

export interface LlmProvider {
  generateSql(request: LlmRequest): Promise<LlmOutput>;
}

export class LlmUnavailableError extends Error {
  override readonly cause?: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = "LlmUnavailableError";
    this.cause = cause;
  }
}
