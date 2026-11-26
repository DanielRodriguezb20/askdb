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

## Estructura del repositorio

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

## Estado del proyecto

En desarrollo. Fase 0 completada: repositorio, entorno y base de datos.

## Licencia

MIT
