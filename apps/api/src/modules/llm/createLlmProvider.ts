import { type Config } from "../../config/env";
import { DailyCappedLlmProvider } from "./DailyCappedLlmProvider";
import { GeminiProvider } from "./GeminiProvider";
import { MockLlmProvider } from "./MockLlmProvider";
import { type LlmProvider } from "./types";

export function createLlmProvider(config: Config): LlmProvider {
  const cap = config.DAILY_LLM_CALL_CAP;

  if (config.GEMINI_API_KEY) {
    return new DailyCappedLlmProvider(
      new GeminiProvider({
        apiKey: config.GEMINI_API_KEY,
        model: config.GEMINI_MODEL,
      }),
      cap,
    );
  }

  if (config.NODE_ENV === "production") {
    throw new Error("GEMINI_API_KEY es obligatoria en producción.");
  }

  return new DailyCappedLlmProvider(new MockLlmProvider(), cap);
}
