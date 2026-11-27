import { z } from "zod";

import { buildSystemPrompt, buildUserPrompt } from "./prompt";
import { type LlmOutput, LlmUnavailableError, type LlmProvider, type LlmRequest } from "./types";

const llmResponseSchema = z.object({
  sql: z.string().nullable(),
  explanation: z.string().min(1),
  chart: z.enum(["bar", "line", "kpi", "table"]),
});

interface GeminiPart {
  text?: string;
  thought?: boolean;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: GeminiPart[];
    };
  }>;
}

export interface GeminiProviderOptions {
  apiKey: string;
  model: string;
  timeoutMs?: number;
  maxRetries?: number;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractJson(text: string): string {
  const trimmed = text.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenced?.[1] ?? trimmed;
}

export class GeminiProvider implements LlmProvider {
  private readonly apiKey: string;
  private readonly model: string;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;

  constructor(options: GeminiProviderOptions) {
    this.apiKey = options.apiKey;
    this.model = options.model;
    this.timeoutMs = options.timeoutMs ?? 20_000;
    this.maxRetries = options.maxRetries ?? 2;
  }

  async generateSql(request: LlmRequest): Promise<LlmOutput> {
    const url =
      "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(this.model) +
      ":generateContent";

    const body = {
      systemInstruction: {
        parts: [{ text: buildSystemPrompt(request.schema) }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: buildUserPrompt(request) }],
        },
      ],
      generationConfig: {
        temperature: 0,
        responseMimeType: "application/json",
        maxOutputTokens: 2048,
      },
    };

    const response = await this.requestWithRetry(url, body);
    const data = (await response.json()) as GeminiResponse;

    const text =
      data.candidates?.[0]?.content?.parts
        ?.filter((part) => !part.thought)
        .map((part) => part.text ?? "")
        .join("") ?? "";

    if (!text.trim()) {
      throw new LlmUnavailableError("La IA devolvió una respuesta vacía.");
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(extractJson(text));
    } catch {
      throw new LlmUnavailableError("La IA no devolvió un JSON válido.");
    }

    const result = llmResponseSchema.safeParse(parsed);
    if (!result.success) {
      throw new LlmUnavailableError("La respuesta de la IA no tiene el formato esperado.");
    }

    return {
      sql: result.data.sql,
      explanation: result.data.explanation,
      chart: result.data.chart,
    };
  }

  private async requestWithRetry(url: string, body: unknown): Promise<Response> {
    let lastError: unknown;

    for (let attempt = 0; attempt <= this.maxRetries; attempt += 1) {
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-goog-api-key": this.apiKey,
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(this.timeoutMs),
        });

        if (response.ok) return response;

        if (response.status === 429 || response.status >= 500) {
          lastError = new LlmUnavailableError(`El servicio de IA respondió ${response.status}.`);
          if (attempt < this.maxRetries) {
            await delay(400 * 3 ** attempt);
            continue;
          }
          throw lastError;
        }

        throw new LlmUnavailableError(`El servicio de IA respondió ${response.status}.`);
      } catch (error) {
        if (error instanceof LlmUnavailableError && attempt >= this.maxRetries) throw error;
        lastError = error;
        if (attempt < this.maxRetries) {
          await delay(400 * 3 ** attempt);
          continue;
        }
      }
    }

    throw new LlmUnavailableError("El servicio de IA no está disponible.", lastError);
  }
}
