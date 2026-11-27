import { describe, expect, it } from "vitest";

import { queryResponseSchema } from "../src/index";

const validResponse = {
  id: 1,
  sql: "SELECT 1",
  explanation: "Prueba.",
  columns: [{ name: "uno", type: "number" }],
  rows: [[1]],
  truncated: false,
  chart: "kpi",
  durationMs: 12,
  retried: false,
};

describe("queryResponseSchema", () => {
  it("acepta una respuesta válida de la API", () => {
    expect(queryResponseSchema.safeParse(validResponse).success).toBe(true);
  });

  it("rechaza un tipo de gráfico desconocido", () => {
    const parsed = queryResponseSchema.safeParse({ ...validResponse, chart: "pie" });
    expect(parsed.success).toBe(false);
  });

  it("rechaza filas que no son listas", () => {
    const parsed = queryResponseSchema.safeParse({ ...validResponse, rows: [{ a: 1 }] });
    expect(parsed.success).toBe(false);
  });
});
