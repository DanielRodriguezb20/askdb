/**
 * Seed reproducible del dataset "Tienda Andina".
 *
 * Genera datos 100 % sintéticos con una semilla fija para que el resultado
 * sea idéntico en cualquier máquina. Uso:
 *
 *   pnpm db:seed
 *
 * Requiere la base levantada con `docker compose up -d`.
 */
import { fakerES as faker } from "@faker-js/faker";
import pg from "pg";

const { Client } = pg;
type Db = InstanceType<typeof Client>;

const SEED = 20260101;
const CONNECTION =
  process.env.SEED_DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/askdb";

const ORDER_WINDOW_START = new Date("2024-11-01T00:00:00Z");
const ORDER_WINDOW_END = new Date("2026-10-31T23:59:59Z");
const CUSTOMER_WINDOW_START = new Date("2022-01-01T00:00:00Z");
const CUSTOMER_WINDOW_END = new Date("2024-10-31T23:59:59Z");

const REGIONS = [
  "Lima",
  "Arequipa",
  "Cusco",
  "La Libertad",
  "Piura",
  "Junín",
  "Puno",
  "Lambayeque",
] as const;

const REGION_WEIGHTS = [40, 12, 10, 9, 9, 7, 7, 6];

const DISTRICTS: Record<string, string[]> = {
  Lima: [
    "Miraflores",
    "San Isidro",
    "Santiago de Surco",
    "La Molina",
    "San Borja",
    "Jesús María",
    "Lince",
    "Pueblo Libre",
    "Callao",
    "Comas",
    "San Juan de Lurigancho",
    "Villa El Salvador",
  ],
  Arequipa: ["Cercado", "Cayma", "Yanahuara", "Miraflores", "Paucarpata", "José Luis Bustamante"],
  Cusco: ["Cusco", "Wanchaq", "San Sebastián", "San Jerónimo", "Santiago"],
  "La Libertad": ["Trujillo", "Víctor Larco", "La Esperanza", "El Porvenir"],
  Piura: ["Piura", "Castilla", "Veintiséis de Octubre", "Sullana"],
  Junín: ["Huancayo", "El Tambo", "Chilca"],
  Puno: ["Puno", "Juliaca"],
  Lambayeque: ["Chiclayo", "Lambayeque", "La Victoria"],
};

const CATALOG: Record<string, string[]> = {
  Abarrotes: [
    "Arroz extra 5 kg",
    "Azúcar rubia 1 kg",
    "Aceite vegetal 1 L",
    "Fideos tallarín 500 g",
    "Atún en lata 170 g",
    "Leche evaporada 400 g",
    "Sal yodada 1 kg",
    "Harina sin preparar 1 kg",
    "Lentejas 500 g",
    "Frijol canario 500 g",
    "Quinua 500 g",
    "Avena 500 g",
    "Café de altura 250 g",
    "Chocolate en polvo 200 g",
    "Mermelada de fresa 250 g",
  ],
  Bebidas: [
    "Agua mineral 625 ml",
    "Gaseosa cola 1.5 L",
    "Gaseosa limón 1.5 L",
    "Jugo de naranja 1 L",
    "Inca Kola 1.5 L",
    "Cerveza rubia 650 ml",
    "Cerveza negra 650 ml",
    "Vino tinto 750 ml",
    "Pisco quebranta 700 ml",
    "Chicha morada 1 L",
    "Té filtrante 25 unidades",
    "Bebida energizante 500 ml",
    "Agua con gas 625 ml",
    "Jugo de mango 1 L",
    "Refresco de camu camu 1 L",
  ],
  Lácteos: [
    "Leche entera 1 L",
    "Leche descremada 1 L",
    "Yogur natural 1 kg",
    "Yogur de fresa 1 kg",
    "Queso fresco 500 g",
    "Queso paria 500 g",
    "Mantequilla 250 g",
    "Crema de leche 200 ml",
    "Manjar blanco 500 g",
    "Queso mozzarella 500 g",
    "Leche condensada 400 g",
    "Leche en polvo 400 g",
    "Yogur griego 500 g",
    "Requesón 500 g",
    "Flan de vainilla 120 g",
  ],
  Panadería: [
    "Pan francés 10 unidades",
    "Pan de molde 500 g",
    "Pan integral 500 g",
    "Pan de yema 6 unidades",
    "Torta de chocolate 1 kg",
    "Queque de naranja 500 g",
    "Galletas de soda 300 g",
    "Galletas de avena 300 g",
    "Alfajores 6 unidades",
    "Empanada de carne 6 unidades",
    "Pan de camote 6 unidades",
    "Bizcocho de vainilla 500 g",
    "Croissant 4 unidades",
    "Pan pita 6 unidades",
    "Tostadas 250 g",
  ],
  Limpieza: [
    "Detergente 1 kg",
    "Jabón de lavar 250 g",
    "Lejía 1 L",
    "Limpiador multiuso 500 ml",
    "Desinfectante 1 L",
    "Suavizante 1 L",
    "Lava vajillas 500 ml",
    "Escoba de plástico",
    "Trapeador de microfibra",
    "Bolsas de basura 30 unidades",
    "Papel toalla 2 rollos",
    "Esponja de cocina 3 unidades",
    "Guantes de limpieza",
    "Ambientador 300 ml",
    "Cera para piso 1 L",
  ],
  "Cuidado personal": [
    "Jabón de tocador 3 unidades",
    "Shampoo 750 ml",
    "Acondicionador 750 ml",
    "Pasta dental 150 g",
    "Cepillo de dientes 2 unidades",
    "Desodorante 150 ml",
    "Papel higiénico 4 rollos",
    "Toallas sanitarias 10 unidades",
    "Crema corporal 400 ml",
    "Protector solar 120 ml",
    "Gel de afeitar 200 ml",
    "Colonia 100 ml",
    "Alcohol en gel 500 ml",
    "Hisopos 100 unidades",
    "Pañuelos 10 unidades",
  ],
  Textiles: [
    "Polo de algodón",
    "Camisa de vestir",
    "Pantalón de jean",
    "Casaca de abrigo",
    "Chompa de alpaca",
    "Bufanda de alpaca",
    "Gorro de lana",
    "Medias de algodón 3 pares",
    "Pijama de franela",
    "Blusa de mujer",
    "Falda de lana",
    "Short deportivo",
    "Polera con capucha",
    "Guantes de lana",
    "Manta de alpaca",
  ],
  Tecnología: [
    "Audífonos inalámbricos",
    "Cargador USB-C",
    "Cable HDMI 2 m",
    "Mouse inalámbrico",
    "Teclado USB",
    "Memoria USB 64 GB",
    "Parlante Bluetooth",
    "Reloj inteligente",
    "Foco LED inteligente",
    "Regleta con interruptor",
    "Webcam HD",
    "Pad mouse",
    "Soporte para laptop",
    "Batería portátil 10000 mAh",
    "Hub USB 4 puertos",
  ],
};

const PRICE_RANGE: Record<string, [number, number]> = {
  Abarrotes: [3, 25],
  Bebidas: [2, 45],
  Lácteos: [4, 30],
  Panadería: [3, 40],
  Limpieza: [3, 30],
  "Cuidado personal": [5, 45],
  Textiles: [25, 180],
  Tecnología: [20, 220],
};

const STORES: Array<[string, (typeof REGIONS)[number]]> = [
  ["Andina Lima Centro", "Lima"],
  ["Andina Miraflores", "Lima"],
  ["Andina Surco", "Lima"],
  ["Andina San Isidro", "Lima"],
  ["Andina Arequipa Cercado", "Arequipa"],
  ["Andina Cayma", "Arequipa"],
  ["Andina Cusco", "Cusco"],
  ["Andina Trujillo", "La Libertad"],
  ["Andina Piura", "Piura"],
  ["Andina Huancayo", "Junín"],
  ["Andina Puno", "Puno"],
  ["Andina Chiclayo", "Lambayeque"],
];

const COUNTS = {
  categories: 8,
  products: 120,
  customers: 2000,
  stores: STORES.length,
  orders: 15000,
};

// Los últimos 8 productos no se venden nunca: así la pregunta
// "¿Qué productos nunca se vendieron?" devuelve un resultado interesante.
const SELLABLE_PRODUCTS = COUNTS.products - 8;

function money(value: number): number {
  return Number(value.toFixed(2));
}

function pick<T>(items: readonly T[]): T {
  const item = faker.helpers.arrayElement(items);
  return item;
}

function weighted<T>(entries: ReadonlyArray<readonly [T, number]>): T {
  return faker.helpers.weightedArrayElement(entries.map(([value, weight]) => ({ value, weight })));
}

async function insertRows(
  db: Db,
  table: string,
  columns: string[],
  rows: ReadonlyArray<ReadonlyArray<unknown>>,
  chunkSize = 500,
): Promise<void> {
  for (let offset = 0; offset < rows.length; offset += chunkSize) {
    const chunk = rows.slice(offset, offset + chunkSize);
    const placeholders = chunk.map((row, rowIndex) => {
      const values = row.map((_, columnIndex) => `$${rowIndex * columns.length + columnIndex + 1}`);
      return `(${values.join(", ")})`;
    });
    const values = chunk.flat();
    await db.query(
      `INSERT INTO ${table} (${columns.join(", ")}) VALUES ${placeholders.join(", ")}`,
      values,
    );
  }
}

async function setSequence(db: Db, table: string): Promise<void> {
  await db.query(
    `SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM ${table}), 1))`,
  );
}

async function main(): Promise<void> {
  faker.seed(SEED);

  const db = new Client({ connectionString: CONNECTION });
  await db.connect();
  const startedAt = Date.now();

  try {
    await db.query("BEGIN");
    await db.query(
      "TRUNCATE retail.order_items, retail.orders, retail.products, retail.customers, retail.stores, retail.categories RESTART IDENTITY CASCADE",
    );

    // Categorías
    const categoryNames = Object.keys(CATALOG);
    const categoryRows = categoryNames.map((name, index) => [index + 1, name]);
    await insertRows(db, "retail.categories", ["id", "name"], categoryRows);

    // Productos
    const products: Array<{ id: number; categoryId: number; price: number }> = [];
    const productRows: unknown[][] = [];
    let productId = 1;
    categoryNames.forEach((category, categoryIndex) => {
      const [minPrice, maxPrice] = PRICE_RANGE[category]!;
      CATALOG[category]!.forEach((name) => {
        const price = money(
          faker.number.float({ min: minPrice, max: maxPrice, fractionDigits: 2 }),
        );
        const cost = money(price * faker.number.float({ min: 0.55, max: 0.8, fractionDigits: 2 }));
        productRows.push([
          productId,
          categoryIndex + 1,
          name,
          price,
          cost,
          faker.datatype.boolean({ probability: 0.92 }),
        ]);
        products.push({ id: productId, categoryId: categoryIndex + 1, price });
        productId += 1;
      });
    });
    await insertRows(
      db,
      "retail.products",
      ["id", "category_id", "name", "price", "cost", "active"],
      productRows,
    );

    // Tiendas
    const storeRows = STORES.map(([name, region], index) => [index + 1, name, region]);
    await insertRows(db, "retail.stores", ["id", "name", "region"], storeRows);

    // Clientes
    const customers: Array<{ id: number; region: string }> = [];
    const customerRows: unknown[][] = [];
    for (let id = 1; id <= COUNTS.customers; id += 1) {
      const region = weighted(
        REGIONS.map((value, index) => [value, REGION_WEIGHTS[index]!] as const),
      );
      const district = pick(DISTRICTS[region]!);
      const createdAt = faker.date.between({
        from: CUSTOMER_WINDOW_START,
        to: CUSTOMER_WINDOW_END,
      });
      customerRows.push([
        id,
        faker.person.fullName(),
        region,
        district,
        createdAt.toISOString().slice(0, 10),
      ]);
      customers.push({ id, region });
    }
    await insertRows(
      db,
      "retail.customers",
      ["id", "full_name", "region", "district", "created_at"],
      customerRows,
    );

    // Pedidos y líneas
    const orderRows: unknown[][] = [];
    const itemRows: unknown[][] = [];
    let itemId = 1;
    const storesByRegion = new Map<string, number[]>();
    for (const [index, [, region]] of STORES.entries()) {
      const list = storesByRegion.get(region) ?? [];
      list.push(index + 1);
      storesByRegion.set(region, list);
    }

    for (let orderId = 1; orderId <= COUNTS.orders; orderId += 1) {
      const customer = pick(customers);
      const channel = weighted([
        ["tienda", 45],
        ["web", 35],
        ["app", 20],
      ] as const);
      const status = weighted([
        ["pagado", 80],
        ["pendiente", 10],
        ["cancelado", 10],
      ] as const);
      const orderedAt = faker.date.between({
        from: ORDER_WINDOW_START,
        to: ORDER_WINDOW_END,
      });

      let storeId: number | null = null;
      if (channel === "tienda") {
        const candidates = storesByRegion.get(customer.region) ?? [];
        storeId = candidates.length > 0 ? pick(candidates) : faker.number.int({ min: 1, max: 12 });
      }

      orderRows.push([orderId, customer.id, storeId, channel, status, orderedAt]);

      const lineCount = weighted([
        [1, 20],
        [2, 35],
        [3, 25],
        [4, 15],
        [5, 5],
      ] as const);

      const used = new Set<number>();
      while (used.size < lineCount) {
        used.add(faker.number.int({ min: 1, max: SELLABLE_PRODUCTS }));
      }

      for (const pickedProductId of used) {
        const product = products[pickedProductId - 1]!;
        const quantity = weighted([
          [1, 40],
          [2, 25],
          [3, 15],
          [4, 10],
          [5, 6],
          [6, 4],
        ] as const);
        const unitPrice = money(
          product.price * faker.number.float({ min: 0.9, max: 1, fractionDigits: 2 }),
        );
        itemRows.push([itemId, orderId, pickedProductId, quantity, unitPrice]);
        itemId += 1;
      }
    }

    await insertRows(
      db,
      "retail.orders",
      ["id", "customer_id", "store_id", "channel", "status", "ordered_at"],
      orderRows,
    );
    await insertRows(
      db,
      "retail.order_items",
      ["id", "order_id", "product_id", "quantity", "unit_price"],
      itemRows,
    );

    for (const table of [
      "retail.categories",
      "retail.products",
      "retail.customers",
      "retail.stores",
      "retail.orders",
      "retail.order_items",
    ]) {
      await setSequence(db, table);
    }

    await db.query(
      "ANALYZE retail.categories, retail.products, retail.customers, retail.stores, retail.orders, retail.order_items",
    );
    await db.query("COMMIT");

    const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
    console.log("Seed completado en " + seconds + " s");
    console.log("  categorías:  " + categoryRows.length);
    console.log("  productos:   " + productRows.length);
    console.log("  clientes:    " + customerRows.length);
    console.log("  tiendas:     " + storeRows.length);
    console.log("  pedidos:     " + orderRows.length);
    console.log("  líneas:      " + itemRows.length);
  } catch (error) {
    await db.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    await db.end();
  }
}

main().catch((error: unknown) => {
  console.error("Error al ejecutar el seed:", error);
  process.exitCode = 1;
});
