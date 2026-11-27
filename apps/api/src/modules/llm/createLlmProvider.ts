import { type Config } from "../../config/env";
import { GeminiProvider } from "./GeminiProvider";
import { MockLlmProvider } from "./MockLlmProvider";
import { type LlmProvider } from "./types";

export function createLlmProvider(config: Config): LlmProvider {
  if (config.GEMINI_API_KEY) {
    return new GeminiProvider({
      apiKey: config.GEMINI_API_KEY,
      model: config.GEMINI_MODEL,
    });
  }

  if (config.NODE_ENV === "production") {
    throw new Error("GEMINI_API_KEY es obligatoria en producción.");
  }

  return new MockLlmProvider();
}
