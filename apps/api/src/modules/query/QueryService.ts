import {
  type ColumnInfo,
  QueryExecutionError,
  QueryExecutor,
  QueryTimeoutError,
} from "../executor/QueryExecutor";
import { type HistoryRepository } from "../history/HistoryRepository";
import { type LlmProvider } from "../llm/types";
import { type SchemaService } from "../schema/SchemaService";
import { validateSql } from "../validator/validateSql";
import { chooseChart } from "./chooseChart";
import { type ChartType } from "../llm/types";

export class NotAnswerableError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "NotAnswerableError";
  }
}

export class SqlRejectedError extends Error {
  readonly sql: string;

  constructor(reason: string, sql: string) {
    super(`La consulta no se ejecutó: ${reason}`);
    this.name = "SqlRejectedError";
    this.sql = sql;
  }
}

export interface QueryResponse {
  id: number;
  sql: string;
  explanation: string;
  columns: ColumnInfo[];
  rows: unknown[][];
  truncated: boolean;
  chart: ChartType;
  durationMs: number;
  retried: boolean;
}

export interface QueryServiceDependencies {
  schema: SchemaService;
  llm: LlmProvider;
  executor: QueryExecutor;
  history: HistoryRepository;
}

export class QueryService {
  private readonly schema: SchemaService;
  private readonly llm: LlmProvider;
  private readonly executor: QueryExecutor;
  private readonly history: HistoryRepository;

  constructor(dependencies: QueryServiceDependencies) {
    this.schema = dependencies.schema;
    this.llm = dependencies.llm;
    this.executor = dependencies.executor;
    this.history = dependencies.history;
  }

  async run(question: string, sessionId: string): Promise<QueryResponse> {
    const schema = await this.schema.getSchema();
    const startedAt = performance.now();
    let retried = false;
    let lastSql: string | null = null;
    let lastError: string | undefined;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      let output;
      try {
        output = await this.llm.generateSql({
          question,
          schema: schema.text,
          ...(attempt === 1 && lastSql ? { previousSql: lastSql, error: lastError } : {}),
        });
      } catch (error) {
        await this.record({
          sessionId,
          question,
          generatedSql: lastSql,
          status: "error",
          rejectReason: "LLM_UNAVAILABLE",
          durationMs: this.elapsed(startedAt),
          retried,
        });
        throw error;
      }

      if (output.sql === null) {
        await this.record({
          sessionId,
          question,
          generatedSql: null,
          explanation: output.explanation,
          status: "rejected",
          rejectReason: output.explanation,
          durationMs: this.elapsed(startedAt),
          retried,
        });
        throw new NotAnswerableError(output.explanation);
      }

      lastSql = output.sql;
      const validation = validateSql(output.sql);

      if (!validation.ok) {
        lastError = validation.reason;
        if (attempt === 0) {
          retried = true;
          continue;
        }
        await this.record({
          sessionId,
          question,
          generatedSql: lastSql,
          explanation: output.explanation,
          status: "rejected",
          rejectReason: lastError,
          durationMs: this.elapsed(startedAt),
          retried,
        });
        throw new SqlRejectedError(lastError, lastSql);
      }

      try {
        const result = await this.executor.run(validation.sql);
        const chart = chooseChart(result.columns, result.rows);
        const durationMs = this.elapsed(startedAt);

        const id = await this.history.save({
          sessionId,
          question,
          generatedSql: validation.sql,
          explanation: output.explanation,
          status: "ok",
          rejectReason: null,
          rowsReturned: result.rows.length,
          durationMs,
          retried,
        });

        return {
          id,
          sql: validation.sql,
          explanation: output.explanation,
          columns: result.columns,
          rows: result.rows,
          truncated: result.truncated,
          chart,
          durationMs,
          retried,
        };
      } catch (error) {
        if (error instanceof QueryTimeoutError) {
          await this.record({
            sessionId,
            question,
            generatedSql: lastSql,
            explanation: output.explanation,
            status: "error",
            rejectReason: "QUERY_TIMEOUT",
            durationMs: this.elapsed(startedAt),
            retried,
          });
          throw error;
        }

        if (error instanceof QueryExecutionError) {
          lastError = error.detail ?? "Error al ejecutar la consulta.";
          if (attempt === 0) {
            retried = true;
            continue;
          }
          await this.record({
            sessionId,
            question,
            generatedSql: lastSql,
            explanation: output.explanation,
            status: "error",
            rejectReason: lastError,
            durationMs: this.elapsed(startedAt),
            retried,
          });
          throw error;
        }

        throw error;
      }
    }

    throw new Error("Flujo de consulta inesperado.");
  }

  private elapsed(startedAt: number): number {
    return Math.round(performance.now() - startedAt);
  }

  private async record(entry: {
    sessionId: string;
    question: string;
    generatedSql: string | null;
    explanation?: string;
    status: "rejected" | "error";
    rejectReason: string;
    durationMs: number;
    retried: boolean;
  }): Promise<void> {
    await this.history.save({
      sessionId: entry.sessionId,
      question: entry.question,
      generatedSql: entry.generatedSql,
      explanation: entry.explanation ?? null,
      status: entry.status,
      rejectReason: entry.rejectReason,
      rowsReturned: null,
      durationMs: entry.durationMs,
      retried: entry.retried,
    });
  }
}
