import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyInstance } from "fastify";
import { z } from "zod";

import { type Config } from "./config/env";
import { QueryExecutor, QueryTimeoutError } from "./modules/executor/QueryExecutor";
import { HistoryRepository } from "./modules/history/HistoryRepository";
import { createLlmProvider } from "./modules/llm/createLlmProvider";
import { LlmUnavailableError, type LlmProvider } from "./modules/llm/types";
import { NotAnswerableError, QueryService, SqlRejectedError } from "./modules/query/QueryService";
import { SchemaService } from "./modules/schema/SchemaService";
import { validateSql } from "./modules/validator/validateSql";

const rawQuerySchema = z.object({
  sql: z.string().min(1, "El SQL es obligatorio.").max(2000, "El SQL es demasiado largo."),
});

const questionSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, "La pregunta es demasiado corta.")
    .max(500, "La pregunta es demasiado larga."),
});

const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

const idSchema = z.coerce.number().int().positive();
const favoriteSchema = z.object({ favorite: z.boolean() });
const sessionSchema = z.string().trim().min(1).max(128);

export interface AppDependencies {
  executor?: QueryExecutor;
  schema?: SchemaService;
  history?: HistoryRepository;
  llm?: LlmProvider;
}

function sessionIdFrom(headers: Record<string, unknown>): string {
  const parsed = sessionSchema.safeParse(headers["x-session-id"]);
  return parsed.success ? parsed.data : "anonimo";
}

function invalidInput(message: string): { error: string; message: string } {
  return { error: "INVALID_INPUT", message };
}

export function buildApp(config: Config, dependencies: AppDependencies = {}): FastifyInstance {
  const app = Fastify({
    logger:
      config.NODE_ENV === "test"
        ? false
        : { level: config.NODE_ENV === "production" ? "info" : "debug" },
  });

  const executor =
    dependencies.executor ??
    new QueryExecutor({
      connectionString: config.DEMO_DATABASE_URL,
      timeoutMs: config.QUERY_TIMEOUT_MS,
      maxRows: config.MAX_ROWS,
    });

  const schema =
    dependencies.schema ?? new SchemaService({ connectionString: config.DEMO_DATABASE_URL });

  const history =
    dependencies.history ?? new HistoryRepository({ connectionString: config.APP_DATABASE_URL });

  const llm = dependencies.llm ?? createLlmProvider(config);

  const queryService = new QueryService({ schema, llm, executor, history });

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

  app.post("/api/query", async (request, reply) => {
    const parsed = questionSchema.safeParse(request.body);
    if (!parsed.success) {
      reply.code(400);
      return invalidInput("Envía una pregunta de entre 3 y 500 caracteres.");
    }

    try {
      const result = await queryService.run(parsed.data.question, sessionIdFrom(request.headers));
      return result;
    } catch (error) {
      if (error instanceof NotAnswerableError) {
        reply.code(422);
        return { error: "NOT_ANSWERABLE", message: error.message };
      }
      if (error instanceof SqlRejectedError) {
        reply.code(422);
        return { error: "SQL_REJECTED", message: error.message, sql: error.sql };
      }
      if (error instanceof QueryTimeoutError) {
        reply.code(504);
        return { error: "QUERY_TIMEOUT", message: error.message };
      }
      if (error instanceof LlmUnavailableError) {
        reply.code(502);
        return {
          error: "LLM_UNAVAILABLE",
          message: "El servicio de IA no responde. Intenta de nuevo en unos segundos.",
        };
      }
      request.log.error({ err: error }, "Error al procesar la consulta");
      reply.code(500);
      return { error: "QUERY_ERROR", message: "No se pudo procesar la consulta." };
    }
  });

  app.get("/api/schema", async () => {
    const snapshot = await schema.getSchema();
    return { tables: snapshot.tables, loadedAt: snapshot.loadedAt };
  });

  app.get("/api/history", async (request, reply) => {
    const parsed = paginationSchema.safeParse(request.query);
    if (!parsed.success) {
      reply.code(400);
      return invalidInput("Parámetros de paginación inválidos.");
    }

    const records = await history.list(
      sessionIdFrom(request.headers),
      parsed.data.limit,
      parsed.data.offset,
    );
    return { records };
  });

  app.get("/api/history/favorites", async (request) => {
    const records = await history.listFavorites(sessionIdFrom(request.headers));
    return { records };
  });

  app.post("/api/history/:id/favorite", async (request, reply) => {
    const id = idSchema.safeParse((request.params as { id?: string }).id);
    const body = favoriteSchema.safeParse(request.body);

    if (!id.success || !body.success) {
      reply.code(400);
      return invalidInput("Indica un id válido y el campo booleano 'favorite'.");
    }

    const favorite = await history.setFavorite(
      sessionIdFrom(request.headers),
      id.data,
      body.data.favorite,
    );
    return { id: id.data, favorite };
  });

  // Endpoint temporal para probar validador + ejecutor sin IA.
  // Nunca se registra en producción.
  if (config.NODE_ENV !== "production") {
    app.post("/api/query/raw", async (request, reply) => {
      const parsed = rawQuerySchema.safeParse(request.body);
      if (!parsed.success) {
        reply.code(400);
        return invalidInput("Envía un objeto JSON con el campo 'sql' (máximo 2000 caracteres).");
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
    await Promise.all([
      dependencies.executor ? undefined : executor.close(),
      dependencies.schema ? undefined : schema.close(),
      dependencies.history ? undefined : history.close(),
    ]);
  });

  return app;
}
