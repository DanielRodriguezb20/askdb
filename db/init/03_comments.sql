-- AskDB - Comentarios del esquema
-- Los comentarios mejoran mucho la calidad del SQL generado por el modelo.

COMMENT ON SCHEMA retail IS 'Datos de demostración de Tienda Andina (tienda ficticia peruana).';

COMMENT ON TABLE retail.categories IS 'Categorías de productos.';
COMMENT ON COLUMN retail.categories.name IS 'Nombre único de la categoría.';

COMMENT ON TABLE retail.products IS 'Catálogo de productos.';
COMMENT ON COLUMN retail.products.price IS 'Precio de venta actual, en soles.';
COMMENT ON COLUMN retail.products.cost IS 'Costo de adquisición, en soles.';
COMMENT ON COLUMN retail.products.active IS 'Si el producto se sigue vendiendo.';

COMMENT ON TABLE retail.customers IS 'Clientes de la tienda.';
COMMENT ON COLUMN retail.customers.region IS 'Región del Perú: Lima, Arequipa, Cusco, etc.';
COMMENT ON COLUMN retail.customers.created_at IS 'Fecha en que el cliente se registró.';

COMMENT ON TABLE retail.stores IS 'Tiendas físicas.';
COMMENT ON COLUMN retail.stores.region IS 'Región donde está la tienda.';

COMMENT ON TABLE retail.orders IS 'Pedidos de clientes. Un pedido tiene varias líneas en order_items.';
COMMENT ON COLUMN retail.orders.channel IS 'Canal de venta: tienda, web o app.';
COMMENT ON COLUMN retail.orders.status IS 'pagado, pendiente o cancelado. Las ventas reales son los pagados.';
COMMENT ON COLUMN retail.orders.ordered_at IS 'Fecha y hora del pedido.';

COMMENT ON TABLE retail.order_items IS 'Líneas de cada pedido: producto, cantidad y precio unitario.';
COMMENT ON COLUMN retail.order_items.unit_price IS 'Precio unitario al momento de la venta, en soles.';

COMMENT ON TABLE app.query_history IS 'Auditoría de cada pregunta: SQL generado, estado y motivo de rechazo.';
COMMENT ON TABLE app.favorites IS 'Consultas guardadas como favoritas por sesión.';
