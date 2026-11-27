import { afterAll, describe, expect, it } from "vitest";

import { buildApp } from "../src/app";
import { loadConfig } from "../src/config/env";

const config = loadConfig({
  NODE_ENV: "test",
  RATE_LIMIT_PER_MINUTE: "1000",
  QUERY_TIMEOUT_MS: "5000",
  MAX_ROWS: "1000",
});

const app = buildApp(config);

afterAll(async () => {
  await app.close();
});

describe("API", () => {
  it("GET /api/health responde ok", async () => {
    const response = await app.inject({ method: "GET", url: "/api/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok", database: "up" });
  });

  it("POST /api/query/raw ejecuta SQL válido", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/query/raw",
      payload: {
        sql: "SELECT region, COUNT(*) AS clientes FROM retail.customers GROUP BY region ORDER BY clientes DESC",
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.sql).toContain("SELECT");
    expect(Array.isArray(body.rows)).toBe(true);
    expect(body.rows.length).toBeGreaterThan(0);
    expect(body.columns[0].name).toBe("region");
  });

  it("POST /api/query/raw rechaza SQL peligroso con 422", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/query/raw",
      payload: { sql: "DELETE FROM retail.orders" },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json()).toMatchObject({ error: "SQL_REJECTED" });
  });

  it("POST /api/query/raw rechaza entradas inválidas con 400", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/query/raw",
      payload: { sql: "" },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ error: "INVALID_INPUT" });
  });
});
