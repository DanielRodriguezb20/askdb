# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Personas de negocio sin SQL, estudiantes de SQL y reclutadores que evalúan el proyecto. También el propio autor (Daniel Rodriguez) como desarrollador.

## Product Purpose

AskDB convierte preguntas en español a consultas SQL, las valida y las ejecuta de forma segura (solo lectura), y muestra el resultado en una tabla o un gráfico. La landing explica el proyecto en menos de 10 segundos y lleva a probarlo.

## Positioning

Generación de SQL con validación AST y ejecución en solo lectura, en lugar de confiar ciegamente en el modelo. El SQL siempre es visible.

## Operating Context

Aplicación web con API Fastify y frontend React/Vite. Base de datos PostgreSQL 16 con datos de demostración ("Tienda Andina"). Desarrollo local con Docker Compose.

## Capabilities and Constraints

- Pregunta en español → SQL → resultados, con auto-corrección (un reintento).
- Validador AST, rol de solo lectura, transacción de solo lectura, timeout y límite de filas.
- Historial y favoritos por sesión anónima.
- Integración con Google Gemini; proveedor simulado en desarrollo sin clave.
- Sin autenticación de usuarios en esta versión.

## Brand Commitments

Nombre: AskDB. Tono claro y directo en español. Concepto visual: datos y tablas, sobrio, una sola pieza memorable (demo animada del hero).

## Evidence on Hand

Dataset sintético de 15 000 pedidos, 2 000 clientes, 120 productos. 15 consultas de referencia en `docs/queries.sql`. Repositorio: https://github.com/DanielRodriguezb20/askdb.

## Product Principles

- Transparencia: el usuario siempre ve el SQL.
- Seguridad por capas, no por confianza en la IA.
- Simplicidad: un solo servicio de backend modular.
- Un reintento, no infinitos.

## Accessibility & Inclusion

Contraste AA, foco visible, `prefers-reduced-motion`, objetivos táctiles ≥ 44 × 44 px, HTML semántico, `lang="es"`.
