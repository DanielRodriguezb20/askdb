# AskDB

> **Pregúntale a tu base de datos en español.** AskDB convierte tu pregunta en SQL, la valida, la ejecuta de forma segura y te muestra el resultado en una tabla o un gráfico.

AskDB es una aplicación full-stack que traduce preguntas en lenguaje natural a consultas SQL sobre PostgreSQL. Lo importante no es la IA: es todo lo que ocurre alrededor. **El SQL generado por un modelo nunca es de confianza.**

## Cómo funciona

1. Escribes una pregunta en español.
2. El backend envía al modelo **solo metadatos** (tablas, columnas, tipos y comentarios).
3. El SQL devuelto se analiza con un **parser (AST)**, no con expresiones regulares.
4. Se ejecuta con un **usuario de solo lectura**, en una transacción `READ ONLY`, con timeout y límite de filas.
5. Ves el SQL, la explicación, la tabla de resultados y un gráfico sugerido.

## Seguridad en capas

| Capa | Qué hace |
|---|---|
| 1. Rol de base de datos | `askdb_readonly` no puede escribir, incluso si todo lo demás falla |
| 2. Validador AST | Solo `SELECT`, tablas de `retail`, sin funciones peligrosas |
| 3. Ejecución controlada | `BEGIN READ ONLY`, `statement_timeout`, `LIMIT 1001`, `ROLLBACK` |
| 4. Contexto de IA | Solo metadatos, nunca filas de datos |
| 5. Protección HTTP | Rate limit, helmet, CORS restringido, tope diario de IA |
| 6. Auditoría | Cada pregunta y SQL quedan en `app.query_history` |

> La IA propone. El sistema decide.

## Stack

- **Frontend:** React + TypeScript + Vite + Tailwind CSS + TanStack Query + Recharts
- **Backend:** Node.js + TypeScript + Fastify + Zod + `pg`
- **Base de datos:** PostgreSQL 16
- **Herramientas:** pnpm workspaces, Docker Compose, Vitest, GitHub Actions

## Requisitos

- Node.js 20 o superior
- pnpm 9 o superior
- Docker

## Cómo ejecutarlo en local

```bash
pnpm install
cp .env.example .env
docker compose up -d
pnpm dev
```

La base de datos queda disponible en `localhost:5432` con el esquema de demostración `retail` y el esquema de la aplicación `app`.

## Datos de demostración

El dataset "Tienda Andina" se genera con `@faker-js/faker` y una semilla fija, así que el resultado es reproducible:

```bash
pnpm db:seed
```

Volumen generado:

- 8 categorías y 120 productos
- 2 000 clientes y 12 tiendas
- 15 000 pedidos y ~37 000 líneas de pedido
- 24 meses de historia (noviembre 2024 – octubre 2026)

El script es idempotente: vacía y vuelve a cargar las tablas de `retail`. El rol `askdb_readonly` solo puede leerlas.

En `docs/queries.sql` hay 15 consultas de referencia (JOIN, agregaciones, subconsultas y funciones de ventana) para explorar los datos.

## API

La API vive en `apps/api` (Fastify + TypeScript):

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/health` | Estado del servicio y de la base de datos |
| `POST` | `/api/query` | Pregunta en español → SQL → resultados |
| `GET` | `/api/schema` | Tablas y columnas del esquema `retail` con sus comentarios |
| `GET` | `/api/history` | Historial de consultas de la sesión (`limit`, `offset`) |
| `GET` | `/api/history/favorites` | Consultas marcadas como favoritas |
| `POST` | `/api/history/:id/favorite` | Marca o desmarca una consulta como favorita |
| `POST` | `/api/query/raw` | Valida y ejecuta SQL directamente (solo fuera de producción) |

La sesión se identifica con la cabecera `x-session-id` (por defecto `anonimo`).

```bash
pnpm --filter @askdb/api dev
```

Ejemplo:

```bash
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -H "x-session-id: demo" \
  -d '{"question":"¿Cuántos clientes hay por región?"}'
```

Respuesta:

```json
{
  "id": 1,
  "sql": "SELECT region, COUNT(*) AS clientes FROM retail.customers GROUP BY region ORDER BY clientes DESC",
  "explanation": "Cuenta los clientes agrupados por región.",
  "columns": [{ "name": "region", "type": "text" }, { "name": "clientes", "type": "number" }],
  "rows": [["Lima", 812], ["Arequipa", 305]],
  "truncated": false,
  "chart": "bar",
  "durationMs": 12,
  "retried": false
}
```

Si el SQL generado no pasa el validador o falla al ejecutarse, se reintenta **una sola vez** enviando el error a la IA (`retried: true`). Los fallos quedan registrados en el historial con estado `rejected` o `error`.

### Google Gemini

Configura la clave en `.env` (nunca se sube al repositorio):

```bash
GEMINI_API_KEY=tu_clave
GEMINI_MODEL=gemini-3.5-flash-lite
```

Sin `GEMINI_API_KEY`, en desarrollo se usa un proveedor simulado (`MockLlmProvider`), útil para probar el flujo sin gastar cuota. En producción la clave es obligatoria.

### Defensa en capas

1. **Validador AST** (`pgsql-ast-parser`): una sola sentencia, solo `SELECT`/CTE/UNION, tablas de `retail`, sin funciones peligrosas, sin `FOR UPDATE`, sin catálogos del sistema.
2. **Ejecutor**: conexión con `askdb_readonly`, `BEGIN TRANSACTION READ ONLY`, `statement_timeout`, `LIMIT 1001`, `ROLLBACK` siempre.
3. **Base de datos**: aunque se saltara el validador, el rol no puede escribir.

```bash
pnpm --filter @askdb/api test
```

## Frontend (Fase 4)

La interfaz vive en `apps/web` (React + Vite + Tailwind):

```bash
pnpm --filter @askdb/web dev
```

Rutas:

- `/` → landing page (Fase 6).
- `/app` → herramienta: pregunta, SQL, tabla, esquema, historial y favoritos.

Variables de entorno (opcionales):

```bash
VITE_API_URL=http://localhost:3000   # si no se define, usa el proxy de Vite en dev
```

En desarrollo, Vite hace proxy de `/api` a `http://localhost:3000`, por lo que basta con arrancar la API y el frontend en dos terminales:

```bash
pnpm --filter @askdb/api dev
pnpm --filter @askdb/web dev
```

La interfaz se basa en `docs/design.md` (papel contable, cuadrícula sutil, un solo resaltador amarillo). Los contratos compartidos con la API están en `packages/shared`.

```text
askdb/
├── apps/            # Frontend y API
├── packages/shared/ # Tipos y esquemas Zod compartidos
├── db/init/         # Esquema, roles y comentarios
├── db/seed/         # Generador de datos sintéticos
├── eval/            # Preguntas de referencia y medición de precisión
├── docs/            # Arquitectura y seguridad
└── docker-compose.yml
```

## Despliegue

La API se puede construir como imagen Docker:

```bash
docker build -f apps/api/Dockerfile -t askdb-api .
docker run -p 3000:3000 \
  -e NODE_ENV=production \
  -e DEMO_DATABASE_URL=postgres://... \
  -e APP_DATABASE_URL=postgres://... \
  -e GEMINI_API_KEY=... \
  -e GEMINI_MODEL=gemini-3.5-flash-lite \
  -e CORS_ORIGIN=https://tu-frontend \
  askdb-api
```

El frontend (`apps/web`) se puede desplegar en Vercel o Netlify apuntando `VITE_API_URL` a la API. La base de datos en Neon, Supabase o RDS.

Variables relevantes: `RATE_LIMIT_PER_MINUTE` (por defecto 10) y `DAILY_LLM_CALL_CAP` (por defecto 300) limitan el uso de la IA.

## Estado del proyecto

En desarrollo. Fase 0 completada: repositorio, entorno y base de datos. Fase 1 completada: dataset sintético y consultas de referencia. Fase 2 completada: validador AST, ejecutor seguro y API base. Fase 3 completada: integración con Google Gemini, `POST /api/query`, auto-corrección e historial. Fase 4 completada: frontend React (pregunta, SQL, tabla, esquema, historial y favoritos). Fase 5 completada: visualización (barras, líneas, KPI), exportación CSV y atajos de teclado. Fase 6 completada: landing page con demo animada. Fase 7 completada: CI con Docker, tope diario de IA y despliegue documentado.

## Licencia

MIT
