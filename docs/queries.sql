-- AskDB - 15 consultas de referencia escritas a mano
-- Sirven para conocer el dataset y como base del conjunto de evaluación.
--
-- Ejecutar:
--   docker exec -i askdb-db psql -U askdb_readonly -d askdb < docs/queries.sql

-- 1. ¿Cuántos clientes hay por región?
SELECT region, COUNT(*) AS clientes
FROM retail.customers
GROUP BY region
ORDER BY clientes DESC;

-- 2. ¿Cuáles son los 10 productos más vendidos (unidades)?
SELECT p.name, SUM(oi.quantity) AS unidades
FROM retail.order_items oi
JOIN retail.orders o ON o.id = oi.order_id
JOIN retail.products p ON p.id = oi.product_id
WHERE o.status = 'pagado'
GROUP BY p.name
ORDER BY unidades DESC
LIMIT 10;

-- 3. ¿Cuánto vendimos cada mes del último año?
SELECT date_trunc('month', o.ordered_at)::date AS mes,
       SUM(oi.quantity * oi.unit_price) AS ventas
FROM retail.orders o
JOIN retail.order_items oi ON oi.order_id = o.id
WHERE o.status = 'pagado'
  AND o.ordered_at >= date_trunc('month', CURRENT_DATE) - INTERVAL '12 months'
GROUP BY mes
ORDER BY mes;

-- 4. ¿Qué categoría genera más ganancia?
SELECT c.name AS categoria,
       SUM(oi.quantity * oi.unit_price) AS ingresos,
       SUM(oi.quantity * p.cost) AS costo,
       SUM(oi.quantity * (oi.unit_price - p.cost)) AS ganancia
FROM retail.order_items oi
JOIN retail.orders o ON o.id = oi.order_id
JOIN retail.products p ON p.id = oi.product_id
JOIN retail.categories c ON c.id = p.category_id
WHERE o.status = 'pagado'
GROUP BY c.name
ORDER BY ganancia DESC;

-- 5. ¿Qué canal tiene más pedidos pagados?
SELECT channel, COUNT(*) AS pedidos
FROM retail.orders
WHERE status = 'pagado'
GROUP BY channel
ORDER BY pedidos DESC;

-- 6. ¿Cuál es el ticket promedio por región?
SELECT cu.region,
       ROUND(AVG(total)::numeric, 2) AS ticket_promedio
FROM (
  SELECT o.id, o.customer_id, SUM(oi.quantity * oi.unit_price) AS total
  FROM retail.orders o
  JOIN retail.order_items oi ON oi.order_id = o.id
  WHERE o.status = 'pagado'
  GROUP BY o.id, o.customer_id
) AS pedidos
JOIN retail.customers cu ON cu.id = pedidos.customer_id
GROUP BY cu.region
ORDER BY ticket_promedio DESC;

-- 7. ¿Qué clientes compraron más de 5 veces?
SELECT cu.full_name, COUNT(*) AS compras
FROM retail.orders o
JOIN retail.customers cu ON cu.id = o.customer_id
WHERE o.status = 'pagado'
GROUP BY cu.id, cu.full_name
HAVING COUNT(*) > 5
ORDER BY compras DESC;

-- 8. ¿Qué productos nunca se vendieron?
SELECT p.name
FROM retail.products p
WHERE NOT EXISTS (
  SELECT 1
  FROM retail.order_items oi
  JOIN retail.orders o ON o.id = oi.order_id
  WHERE oi.product_id = p.id
    AND o.status = 'pagado'
)
ORDER BY p.name;

-- 9. ¿Cuál es el porcentaje de pedidos cancelados por mes?
SELECT date_trunc('month', ordered_at)::date AS mes,
       COUNT(*) AS total,
       COUNT(*) FILTER (WHERE status = 'cancelado') AS cancelados,
       ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'cancelado') / COUNT(*), 2) AS porcentaje
FROM retail.orders
GROUP BY mes
ORDER BY mes;

-- 10. ¿Cuál fue la tienda con mayores ventas en marzo de 2026?
SELECT s.name AS tienda,
       SUM(oi.quantity * oi.unit_price) AS ventas
FROM retail.orders o
JOIN retail.order_items oi ON oi.order_id = o.id
JOIN retail.stores s ON s.id = o.store_id
WHERE o.status = 'pagado'
  AND o.ordered_at >= '2026-03-01'
  AND o.ordered_at < '2026-04-01'
GROUP BY s.name
ORDER BY ventas DESC
LIMIT 1;

-- 11. Ventas por categoría y trimestre (función de ventana)
SELECT c.name AS categoria,
       date_trunc('quarter', o.ordered_at)::date AS trimestre,
       SUM(oi.quantity * oi.unit_price) AS ventas,
       RANK() OVER (
         PARTITION BY date_trunc('quarter', o.ordered_at)
         ORDER BY SUM(oi.quantity * oi.unit_price) DESC
       ) AS puesto
FROM retail.order_items oi
JOIN retail.orders o ON o.id = oi.order_id
JOIN retail.products p ON p.id = oi.product_id
JOIN retail.categories c ON c.id = p.category_id
WHERE o.status = 'pagado'
GROUP BY c.name, date_trunc('quarter', o.ordered_at)
ORDER BY trimestre, puesto;

-- 12. Ranking de productos por ingresos dentro de su categoría
SELECT categoria, producto, ingresos, puesto
FROM (
  SELECT c.name AS categoria,
         p.name AS producto,
         SUM(oi.quantity * oi.unit_price) AS ingresos,
         ROW_NUMBER() OVER (
           PARTITION BY c.name
           ORDER BY SUM(oi.quantity * oi.unit_price) DESC
         ) AS puesto
  FROM retail.order_items oi
  JOIN retail.orders o ON o.id = oi.order_id
  JOIN retail.products p ON p.id = oi.product_id
  JOIN retail.categories c ON c.id = p.category_id
  WHERE o.status = 'pagado'
  GROUP BY c.name, p.name
) AS ranking
WHERE puesto <= 3
ORDER BY categoria, puesto;

-- 13. Crecimiento mensual de ventas (LAG)
WITH ventas_mes AS (
  SELECT date_trunc('month', o.ordered_at)::date AS mes,
         SUM(oi.quantity * oi.unit_price) AS ventas
  FROM retail.orders o
  JOIN retail.order_items oi ON oi.order_id = o.id
  WHERE o.status = 'pagado'
  GROUP BY mes
)
SELECT mes,
       ventas,
       LAG(ventas) OVER (ORDER BY mes) AS mes_anterior,
       ROUND(100.0 * (ventas - LAG(ventas) OVER (ORDER BY mes)) / NULLIF(LAG(ventas) OVER (ORDER BY mes), 0), 2) AS variacion_pct
FROM ventas_mes
ORDER BY mes;

-- 14. Cliente que más gastó en cada región
SELECT DISTINCT ON (cu.region)
       cu.region,
       cu.full_name,
       SUM(oi.quantity * oi.unit_price) AS gasto
FROM retail.orders o
JOIN retail.order_items oi ON oi.order_id = o.id
JOIN retail.customers cu ON cu.id = o.customer_id
WHERE o.status = 'pagado'
GROUP BY cu.region, cu.id, cu.full_name
ORDER BY cu.region, gasto DESC;

-- 15. Días promedio entre pedidos por cliente (mínimo 3 pedidos)
WITH pedidos AS (
  SELECT customer_id,
         ordered_at,
         LAG(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at) AS anterior
  FROM retail.orders
  WHERE status = 'pagado'
)
SELECT cu.full_name,
       COUNT(*) AS intervalos,
       ROUND(AVG(EXTRACT(EPOCH FROM (ordered_at - anterior)) / 86400)::numeric, 1) AS dias_promedio
FROM pedidos
JOIN retail.customers cu ON cu.id = pedidos.customer_id
WHERE anterior IS NOT NULL
GROUP BY cu.id, cu.full_name
HAVING COUNT(*) >= 2
ORDER BY dias_promedio
LIMIT 20;
