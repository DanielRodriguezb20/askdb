import { afterAll, describe, expect, it } from "vitest";

import { buildApp } from "../src/app";
import { loadConfig } from "../src/config/env";
import { type LlmOutput, type LlmProvider } from "../src/modules/llm/types";

const config = loadConfig({
  NODE_ENV: "test",
  RATE_LIMIT_PER_MINUTE: "1000",
  QUERY_TIMEOUT_MS: "5000",
  MAX_ROWS: "1000",
  GEMINI_API_KEY: "",
});

class ScriptedLlm implements LlmProvider {
  private index = 0;

  constructor(private readonly outputs: LlmOutput[]) {}

  async generateSql(): Promise<LlmOutput> {
    const output = this.outputs[Math.min(this.index, this.outputs.length - 1)];
    this.index += 1;
    if (!output) throw new Error("Sin salidas configuradas");
    return output;
  }
}

const app = buildApp(config);
const session = "test-" + Date.now();

afterAll(async () => {
  await app.close();
});

describe("POST /api/query", () => {
  it("responde con SQL, filas, gráfico e historial", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/query",
      headers: { "x-session-id": session },
      payload: { question: "¿Cuántos clientes hay por región?" },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.sql).toContain("GROUP BY region");
    expect(body.chart).toBe("bar");
    expect(body.rows.length).toBe(8);
    expect(body.retried).toBe(false);
    expect(body.id).toBeGreaterThan(0);

    const historyResponse = await app.inject({
      method: "GET",
      url: "/api/history",
      headers: { "x-session-id": session },
    });
    expect(historyResponse.statusCode).toBe(200);
    const records = historyResponse.json().records as Array<{ id: number }>;
    expect(records.some((record) => record.id === body.id)).toBe(true);

    const favoriteResponse = await app.inject({
      method: "POST",
      url: `/api/history/${body.id}/favorite`,
      headers: { "x-session-id": session },
      payload: { favorite: true },
    });
    expect(favoriteResponse.statusCode).toBe(200);
    expect(favoriteResponse.json()).toEqual({ id: body.id, favorite: true });

    const favoritesResponse = await app.inject({
      method: "GET",
      url: "/api/history/favorites",
      headers: { "x-session-id": session },
    });
    const favorites = favoritesResponse.json().records as Array<{ id: number }>;
    expect(favorites.some((record) => record.id === body.id)).toBe(true);
  });

  it("devuelve NOT_ANSWERABLE cuando el esquema no permite responder", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/query",
      headers: { "x-session-id": session },
      payload: { question: "¿Cuál es el sueldo de los empleados?" },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json()).toMatchObject({ error: "NOT_ANSWERABLE" });
  });

  it("rechaza preguntas demasiado cortas", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/query",
      payload: { question: "ok" },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ error: "INVALID_INPUT" });
  });
});

describe("auto-corrección", () => {
  it("reintenta una vez cuando el SQL generado es peligroso", async () => {
    const scripted = new ScriptedLlm([
      { sql: "DELETE FROM retail.orders", explanation: "Intento peligroso.", chart: "table" },
      {
        sql: "SELECT region, COUNT(*) AS clientes FROM retail.customers GROUP BY region",
        explanation: "Consulta corregida.",
        chart: "bar",
      },
    ]);

    const retryApp = buildApp(config, { llm: scripted });
    try {
      const response = await retryApp.inject({
        method: "POST",
        url: "/api/query",
        headers: { "x-session-id": session + "-retry" },
        payload: { question: "¿Cuántos clientes hay por región?" },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({ retried: true, chart: "bar" });
    } finally {
      await retryApp.close();
    }
  });

  it("devuelve SQL_REJECTED si el segundo intento también es peligroso", async () => {
    const scripted = new ScriptedLlm([
      { sql: "DROP TABLE retail.orders", explanation: "Intento peligroso.", chart: "table" },
      { sql: "DELETE FROM retail.orders", explanation: "Otro intento peligroso.", chart: "table" },
    ]);

    const retryApp = buildApp(config, { llm: scripted });
    try {
      const response = await retryApp.inject({
        method: "POST",
        url: "/api/query",
        headers: { "x-session-id": session + "-reject" },
        payload: { question: "Borra los pedidos" },
      });

      expect(response.statusCode).toBe(422);
      expect(response.json()).toMatchObject({ error: "SQL_REJECTED" });
    } finally {
      await retryApp.close();
    }
  });
});
