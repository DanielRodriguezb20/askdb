import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyInstance } from "fastify";
import { z } from "zod";

import { type Config } from "./config/env";
import { QueryExecutor, QueryTimeoutError } from "./modules/executor/QueryExecutor";
import { validateSql } from "./modules/validator/validateSql";

const rawQuerySchema = z.object({
  sql: z.string().min(1, "El SQL es obligatorio.").max(2000, "El SQL es demasiado largo."),
});

export function buildApp(config: Config): FastifyInstance {
  const app = Fastify({
    logger:
      config.NODE_ENV === "test"
        ? false
        : { level: config.NODE_ENV === "production" ? "info" : "debug" },
  });

  const executor = new QueryExecutor({
    connectionString: config.DEMO_DATABASE_URL,
    timeoutMs: config.QUERY_TIMEOUT_MS,
    maxRows: config.MAX_ROWS,
  });

  app.register(helmet);
  app.register(cors, { origin: config.CORS_ORIGIN });
  app.register(rateLimit, {
    max: config.RATE_LIMIT_PER_MINUTE,
    timeWindow: "1 minute",
  });

  app.get("/api/health", async (_request, reply) => {
    try {
      await executor.ping();
      return { status: "ok", database: "up" };
    } catch {
      reply.code(503);
      return { status: "degraded", database: "down" };
    }
  });

  // Endpoint temporal para probar validador + ejecutor sin IA.
  // Nunca se registra en producción.
  if (config.NODE_ENV !== "production") {
    app.post("/api/query/raw", async (request, reply) => {
      const parsed = rawQuerySchema.safeParse(request.body);
      if (!parsed.success) {
        reply.code(400);
        return {
          error: "INVALID_INPUT",
          message: "Envía un objeto JSON con el campo 'sql' (máximo 2000 caracteres).",
        };
      }

      const validation = validateSql(parsed.data.sql);
      if (!validation.ok) {
        reply.code(422);
        return {
          error: "SQL_REJECTED",
          message: validation.reason,
          sql: parsed.data.sql,
        };
      }

      try {
        const result = await executor.run(validation.sql);
        return { sql: validation.sql, ...result };
      } catch (error) {
        if (error instanceof QueryTimeoutError) {
          reply.code(504);
          return { error: "QUERY_TIMEOUT", message: error.message };
        }
        request.log.error({ err: error }, "Error al ejecutar la consulta");
        reply.code(500);
        return {
          error: "QUERY_EXECUTION_ERROR",
          message: "No se pudo ejecutar la consulta.",
        };
      }
    });
  }

  app.addHook("onClose", async () => {
    await executor.close();
  });

  return app;
}
