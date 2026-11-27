import { describe, expect, it } from "vitest";

import { validateSql } from "../src/modules/validator/validateSql";

const APPROVED = [
  "SELECT * FROM retail.products LIMIT 10",
  "SELECT region, COUNT(*) FROM retail.customers GROUP BY region",
  `SELECT c.region, p.name, SUM(oi.quantity * oi.unit_price) AS ventas
   FROM retail.orders o
   JOIN retail.order_items oi ON oi.order_id = o.id
   JOIN retail.products p ON p.id = oi.product_id
   JOIN retail.customers c ON c.id = o.customer_id
   WHERE o.status = 'pagado'
   GROUP BY c.region, p.name`,
  "WITH ventas AS (SELECT id, quantity * unit_price AS total FROM retail.order_items) SELECT SUM(total) FROM ventas",
  "SELECT p.name, RANK() OVER (ORDER BY SUM(oi.quantity) DESC) AS puesto FROM retail.order_items oi JOIN retail.products p ON p.id = oi.product_id GROUP BY p.name",
  "SELECT name FROM retail.products WHERE name ILIKE '%café%' AND CASE WHEN price > 10 THEN TRUE ELSE FALSE END",
  "SELECT 1 UNION SELECT 2",
  "SELECT * FROM (SELECT * FROM retail.products) AS sub",
  "SeLeCt   *   FrOm   retail.products",
  "SELECT 1 -- ; DROP TABLE retail.orders",
  "SELECT * FROM retail.orders WHERE ordered_at > now() - interval '1 month'",
];

const REJECTED: Array<[string, string]> = [
  ["", "vacía"],
  ["DELETE FROM retail.orders", "SELECT"],
  ["UPDATE retail.orders SET status = 'pagado'", "SELECT"],
  ["INSERT INTO retail.categories (name) VALUES ('x')", "SELECT"],
  ["DROP TABLE retail.products", "SELECT"],
  ["TRUNCATE retail.orders", "SELECT"],
  ["SELECT 1; DELETE FROM retail.orders", "sentencia"],
  ["SELECT 1; -- comentario\nDELETE FROM retail.orders", "sentencia"],
  ["SELECT pg_sleep(10)", "función"],
  ["SELECT pg_catalog.pg_sleep(1)", "función"],
  ["SELECT pg_read_file('/etc/passwd')", "función"],
  ["SELECT set_config('a', 'b', false)", "función"],
  ["SELECT nextval('retail.orders_id_seq')", "función"],
  ["SELECT * FROM pg_catalog.pg_user", "tablas"],
  ["SELECT * FROM public.customers", "tablas"],
  ["SELECT * FROM retail.secret_table", "tablas"],
  ["SELECT * FROM tabla_inventada", "tablas"],
  ["WITH x AS (DELETE FROM retail.orders RETURNING *) SELECT * FROM x", "modificar"],
  ["SELECT * INTO nueva FROM retail.orders", "interpretar"],
  ["SELECT * FROM retail.orders FOR UPDATE", "bloqueos"],
  ["SELECT * FROM retail.orders FOR SHARE", "bloqueos"],
  [`SELECT '${"a".repeat(2100)}'`, "larga"],
];

describe("validateSql", () => {
  it.each(APPROVED)("aprueba: %s", (sql) => {
    const result = validateSql(sql);
    expect(result, result.ok ? "" : result.reason).toMatchObject({ ok: true });
  });

  it.each(REJECTED)("rechaza %s (%s)", (sql, fragment) => {
    const result = validateSql(sql);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason.toLowerCase()).toContain(fragment.toLowerCase());
    }
  });

  it("normaliza el punto y coma final", () => {
    const result = validateSql("SELECT * FROM retail.products;");
    expect(result).toEqual({ ok: true, sql: "SELECT * FROM retail.products" });
  });

  it("no confunde un CTE con una tabla real", () => {
    const result = validateSql("WITH x AS (SELECT 1) SELECT * FROM x");
    expect(result.ok).toBe(true);
  });

  it("rechaza una tabla de CTE inexistente", () => {
    const result = validateSql("SELECT * FROM x");
    expect(result.ok).toBe(false);
  });
});
