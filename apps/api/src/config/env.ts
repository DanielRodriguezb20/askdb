import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),

  DEMO_DATABASE_URL: z
    .string()
    .default("postgres://askdb_readonly:askdb_readonly_dev@localhost:5432/askdb"),
  APP_DATABASE_URL: z.string().default("postgres://askdb_app:askdb_app_dev@localhost:5432/askdb"),

  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-3.5-flash-lite"),

  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(10),
  DAILY_LLM_CALL_CAP: z.coerce.number().int().positive().default(300),
  QUERY_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
  MAX_ROWS: z.coerce.number().int().positive().max(10_000).default(1000),
});

export type Config = z.infer<typeof envSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Configuración inválida: ${details}`);
  }
  return parsed.data;
}
