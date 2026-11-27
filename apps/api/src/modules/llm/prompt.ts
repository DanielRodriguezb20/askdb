const FEW_SHOT = `
Ejemplos:

Pregunta: ¿Cuántos clientes hay por región?
{"sql":"SELECT region, COUNT(*) AS clientes FROM retail.customers GROUP BY region ORDER BY clientes DESC","explanation":"Cuenta los clientes agrupados por región.","chart":"bar"}

Pregunta: ¿Cuáles son los 5 productos más vendidos en marzo de 2026?
{"sql":"SELECT p.name, SUM(oi.quantity) AS unidades FROM retail.order_items oi JOIN retail.orders o ON o.id = oi.order_id JOIN retail.products p ON p.id = oi.product_id WHERE o.status = 'pagado' AND o.ordered_at >= '2026-03-01' AND o.ordered_at < '2026-04-01' GROUP BY p.name ORDER BY unidades DESC LIMIT 5","explanation":"Suma las unidades vendidas por producto en pedidos pagados de marzo de 2026.","chart":"bar"}

Pregunta: ¿Cuánto vendimos cada mes del último año?
{"sql":"SELECT date_trunc('month', o.ordered_at)::date AS mes, SUM(oi.quantity * oi.unit_price) AS ventas FROM retail.orders o JOIN retail.order_items oi ON oi.order_id = o.id WHERE o.status = 'pagado' AND o.ordered_at >= date_trunc('month', CURRENT_DATE) - INTERVAL '12 months' GROUP BY mes ORDER BY mes","explanation":"Suma las ventas pagadas por mes durante los últimos doce meses.","chart":"line"}

Pregunta: ¿Cuál es el sueldo de los empleados?
{"sql":null,"explanation":"El esquema no tiene una tabla de empleados ni información de sueldos.","chart":"table"}
`.trim();

export function buildSystemPrompt(schema: string): string {
  return `Eres un asistente que convierte preguntas en español a consultas SQL de PostgreSQL.

Reglas:
- Devuelve únicamente un objeto JSON válido, sin texto adicional ni bloques de código.
- Genera solo una consulta SELECT. Nunca generes INSERT, UPDATE, DELETE, DDL ni funciones de sistema.
- Usa solo las tablas y columnas del esquema indicado. No inventes nombres.
- Califica siempre las tablas con el esquema: retail.orders, no orders.
- Cuando el usuario hable de "ventas", usa solo pedidos con status = 'pagado'.
- Los montos están en soles (S/).
- Si la pregunta no se puede responder con este esquema, devuelve "sql": null y explica por qué.
- La explicación debe ser una o dos frases en español, clara y sin jerga innecesaria.

Formato de salida:
{"sql":"SELECT ..." | null,"explanation":"...","chart":"bar" | "line" | "kpi" | "table"}

${FEW_SHOT}

Esquema:
${schema}`;
}

export function buildUserPrompt(request: {
  question: string;
  previousSql?: string;
  error?: string;
}): string {
  if (!request.previousSql) return request.question;

  return `${request.question}

La consulta anterior falló.
SQL: ${request.previousSql}
Error: ${request.error ?? "error desconocido"}
Corrige la consulta siguiendo las mismas reglas y devuelve el JSON.`;
}
