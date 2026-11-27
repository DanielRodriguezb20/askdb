import { type LlmOutput, type LlmProvider, type LlmRequest } from "./types";

/**
 * Proveedor determinista para desarrollo y pruebas.
 * No llama a ninguna API y permite trabajar sin clave.
 */
export class MockLlmProvider implements LlmProvider {
  async generateSql(request: LlmRequest): Promise<LlmOutput> {
    const question = request.question.toLowerCase();

    if (
      question.includes("sueldo") ||
      question.includes("empleado") ||
      question.includes("salario") ||
      question.includes("imposible")
    ) {
      return {
        sql: null,
        explanation: "El esquema no contiene información sobre empleados ni sueldos.",
        chart: "table",
      };
    }

    if (
      question.includes("cliente") &&
      (question.includes("region") || question.includes("región"))
    ) {
      return {
        sql: "SELECT region, COUNT(*) AS clientes FROM retail.customers GROUP BY region ORDER BY clientes DESC",
        explanation: "Cuenta los clientes agrupados por región.",
        chart: "bar",
      };
    }

    if (question.includes("producto") && question.includes("vendid")) {
      return {
        sql: "SELECT p.name, SUM(oi.quantity) AS unidades FROM retail.order_items oi JOIN retail.orders o ON o.id = oi.order_id JOIN retail.products p ON p.id = oi.product_id WHERE o.status = 'pagado' GROUP BY p.name ORDER BY unidades DESC LIMIT 10",
        explanation: "Suma las unidades vendidas por producto en pedidos pagados.",
        chart: "bar",
      };
    }

    if (question.includes("mes") || question.includes("mensual")) {
      return {
        sql: "SELECT date_trunc('month', o.ordered_at)::date AS mes, SUM(oi.quantity * oi.unit_price) AS ventas FROM retail.orders o JOIN retail.order_items oi ON oi.order_id = o.id WHERE o.status = 'pagado' GROUP BY mes ORDER BY mes",
        explanation: "Suma las ventas pagadas por mes.",
        chart: "line",
      };
    }

    if (question.includes("categoria") || question.includes("categoría")) {
      return {
        sql: "SELECT c.name AS categoria, SUM(oi.quantity * oi.unit_price) AS ventas FROM retail.order_items oi JOIN retail.orders o ON o.id = oi.order_id JOIN retail.products p ON p.id = oi.product_id JOIN retail.categories c ON c.id = p.category_id WHERE o.status = 'pagado' GROUP BY c.name ORDER BY ventas DESC",
        explanation: "Suma las ventas pagadas por categoría.",
        chart: "bar",
      };
    }

    return {
      sql: "SELECT * FROM retail.products LIMIT 10",
      explanation: "Muestra los primeros diez productos del catálogo.",
      chart: "table",
    };
  }
}
