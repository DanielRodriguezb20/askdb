import { type LlmOutput, type LlmProvider, type LlmRequest, LlmUnavailableError } from "./types";

function currentDay(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Limita el número de llamadas a la IA por día (UTC). Evita sorpresas de
 * coste si el servicio se usa más de lo previsto.
 */
export class DailyCappedLlmProvider implements LlmProvider {
  private count = 0;
  private day = currentDay();

  constructor(
    private readonly inner: LlmProvider,
    private readonly cap: number,
  ) {}

  async generateSql(request: LlmRequest): Promise<LlmOutput> {
    this.rollDay();
    if (this.count >= this.cap) {
      throw new LlmUnavailableError(
        "Se alcanzó el tope diario de consultas a la IA. Vuelve mañana.",
      );
    }
    this.count += 1;
    try {
      return await this.inner.generateSql(request);
    } catch (error) {
      // No contamos llamadas que fallan por indisponibilidad del servicio.
      if (error instanceof LlmUnavailableError) this.count = Math.max(0, this.count - 1);
      throw error;
    }
  }

  private rollDay(): void {
    const today = currentDay();
    if (today !== this.day) {
      this.day = today;
      this.count = 0;
    }
  }
}
