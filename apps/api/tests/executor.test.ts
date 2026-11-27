import pg from "pg";
import { afterAll, describe, expect, it } from "vitest";

import { QueryExecutor, QueryTimeoutError } from "../src/modules/executor/QueryExecutor";

const { Client } = pg;

const CONNECTION =
  process.env.DEMO_DATABASE_URL ??
  "postgres://askdb_readonly:askdb_readonly_dev@localhost:5432/askdb";

const executor = new QueryExecutor({
  connectionString: CONNECTION,
  timeoutMs: 5000,
  maxRows: 1000,
});

afterAll(async () => {
  await executor.close();
});

describe("QueryExecutor", () => {
  it("devuelve columnas y filas", async () => {
    const result = await executor.run(
      "SELECT region, COUNT(*) AS clientes FROM retail.customers GROUP BY region ORDER BY clientes DESC",
    );

    expect(result.columns.map((column) => column.name)).toEqual(["region", "clientes"]);
    expect(result.columns[1]?.type).toBe("number");
    expect(result.rows.length).toBeGreaterThan(0);
    expect(result.truncated).toBe(false);
    expect(result.durationMs).toBeGreaterThanOrEqual(0);
  });

  it("trunca a MAX_ROWS e informa truncated", async () => {
    const result = await executor.run("SELECT generate_series(1, 5000) AS n");
    expect(result.rows).toHaveLength(1000);
    expect(result.truncated).toBe(true);
  });

  it("cancela consultas lentas con QueryTimeoutError", async () => {
    const slow = new QueryExecutor({
      connectionString: CONNECTION,
      timeoutMs: 200,
      maxRows: 10,
    });

    try {
      await expect(slow.run("SELECT pg_sleep(2)")).rejects.toBeInstanceOf(QueryTimeoutError);
    } finally {
      await slow.close();
    }
  });

  it("la base rechaza escrituras aunque se salte el validador", async () => {
    const client = new Client({ connectionString: CONNECTION });
    await client.connect();

    try {
      await expect(
        client.query("INSERT INTO retail.categories (name) VALUES ('hack')"),
      ).rejects.toMatchObject({ code: "25006" });
    } finally {
      await client.end();
    }
  });
});
