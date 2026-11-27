import { z } from "zod";

export const chartTypeSchema = z.enum(["bar", "line", "kpi", "table"]);
export type ChartType = z.infer<typeof chartTypeSchema>;

export const columnTypeSchema = z.enum(["text", "number", "boolean", "date", "json", "unknown"]);
export type ColumnType = z.infer<typeof columnTypeSchema>;

export const queryColumnSchema = z.object({
  name: z.string(),
  type: columnTypeSchema,
});
export type QueryColumn = z.infer<typeof queryColumnSchema>;

export const queryResponseSchema = z.object({
  id: z.number().int(),
  sql: z.string(),
  explanation: z.string(),
  columns: z.array(queryColumnSchema),
  rows: z.array(z.array(z.unknown())),
  truncated: z.boolean(),
  chart: chartTypeSchema,
  durationMs: z.number(),
  retried: z.boolean(),
});
export type QueryResponse = z.infer<typeof queryResponseSchema>;

export const historyStatusSchema = z.enum(["ok", "rejected", "error"]);
export type HistoryStatus = z.infer<typeof historyStatusSchema>;

export const historyRecordSchema = z.object({
  id: z.number().int(),
  question: z.string(),
  generatedSql: z.string().nullable(),
  explanation: z.string().nullable(),
  status: historyStatusSchema,
  rejectReason: z.string().nullable(),
  rowsReturned: z.number().nullable(),
  durationMs: z.number().nullable(),
  retried: z.boolean(),
  createdAt: z.string(),
  favorite: z.boolean(),
});
export type HistoryRecord = z.infer<typeof historyRecordSchema>;

export const historyResponseSchema = z.object({
  records: z.array(historyRecordSchema),
});
export type HistoryResponse = z.infer<typeof historyResponseSchema>;

export const schemaColumnSchema = z.object({
  name: z.string(),
  type: z.string(),
  nullable: z.boolean(),
  comment: z.string().nullable(),
});
export type SchemaColumn = z.infer<typeof schemaColumnSchema>;

export const schemaTableSchema = z.object({
  schema: z.string(),
  name: z.string(),
  comment: z.string().nullable(),
  columns: z.array(schemaColumnSchema),
});
export type SchemaTable = z.infer<typeof schemaTableSchema>;

export const schemaResponseSchema = z.object({
  tables: z.array(schemaTableSchema),
  loadedAt: z.number(),
});
export type SchemaResponse = z.infer<typeof schemaResponseSchema>;

export const favoriteResponseSchema = z.object({
  id: z.number().int(),
  favorite: z.boolean(),
});
export type FavoriteResponse = z.infer<typeof favoriteResponseSchema>;

export { chooseChart } from "./chart";
export const apiErrorSchema = z.object({
  error: z.string(),
  message: z.string(),
  sql: z.string().optional(),
});
export type ApiErrorBody = z.infer<typeof apiErrorSchema>;
