# Sistema de diseño de AskDB

Fuente de verdad visual del frontend. Si un componente no cumple estas reglas, se corrige el componente, no el sistema.

## Concepto

**Libro contable / hoja cuadriculada.** El tema son datos y tablas, así que el diseño toma su vocabulario de los libros de contabilidad: papel, tinta, reglas finas y un resaltador. No es un “SaaS oscuro con degradado”.

La parte memorable es **una sola**: la demo animada del hero de la landing (Fase 6). En la app, la personalidad viene de la tipografía, la cuadrícula y las tablas.

## Tokens

Definidos en `apps/web/src/styles.css` dentro de `@theme` de Tailwind v4.

| Token | Valor | Uso |
|---|---|---|
| `paper` | `#EEF3EC` | Fondo general |
| `paper-deep` | `#E3EBE1` | Encabezados de tabla, bloques de código |
| `paper-raised` | `#F7F9F4` | Paneles sobre el fondo |
| `ink` | `#14213D` | Texto principal, bordes fuertes |
| `ink-soft` | `#3F4D66` | Texto secundario |
| `ink-muted` | `#6B7A8F` | Metadatos, placeholders |
| `line` | `#B9C7BD` | Cuadrícula, bordes, separadores |
| `line-strong` | `#93A596` | Bordes de foco y divisores importantes |
| `highlighter` | `#F6D743` | Acento único: acción principal y detalles clave |
| `highlighter-soft` | `#FBEEA6` | Selección de texto y fondos puntuales |
| `validated` | `#1F7A4D` | Estado correcto |
| `rejected` | `#B42318` | Error o consulta bloqueada |

Regla: **un solo acento**. Si todo resalta, nada resalta.

## Tipografía

- **Bricolage Grotesque** (`font-display`) para títulos, texto e interfaz.
- **JetBrains Mono** (`font-mono`) solo para SQL, cifras y metadatos técnicos.
- Escala fija con proporción ~1.25: `12 / 14 / 16 / 20 / 25 / 31 / 39 / 49` px.
- Líneas de texto de menos de 80 caracteres.
- Números tabulares en tablas (`tabular-nums`).

## Espaciado y forma

- Base 8 pt: 4, 8, 12, 16, 24, 32, 48, 64.
- Radios pequeños y coherentes: 4 px para controles, 8 px para paneles.
- Bordes de 1 px; el énfasis se logra con borde y espacio, no con sombras.
- Sombra permitida: suave, con desenfoque, `0 1px 2px rgba(20,33,61,0.18)` en el botón principal. Nada de sombras duras.
- Ancho máximo de contenido: 1152 px (`max-w-6xl`).

## Componentes

| Componente | Regla visual |
|---|---|
| Botón principal | Fondo `highlighter`, borde `ink`, sombra 2 px, se hunde 1 px al pulsar |
| Botón secundario | Fondo transparente, borde `line`, texto `ink` |
| Panel | Fondo `paper-raised`, borde `line`, radio 8 px |
| Tabla | Encabezado `paper-deep`, filas separadas por reglas de 1 px, sin zebra |
| SQL | Fondo `paper-deep`, mono, sin bloque oscuro |
| Estados | Correcto `validated`, error `rejected`; nunca un tercer color |

## Movimiento

- Solo donde informa: aparición del resultado y demo del hero.
- Nada de animaciones de entrada en cada sección.
- Respetar `prefers-reduced-motion` (ya cubierto en `styles.css`).

## Accesibilidad

- Foco visible: contorno de 2 px `ink` con separación de 2 px.
- Todo control tiene etiqueta o `aria-label`.
- Los estados de carga y resultado usan `role="status"` / `aria-live`.
- Contraste mínimo AA sobre `paper`.
- La tabla mantiene encabezados semánticos y botones de ordenación con `aria-sort`.

## Checklist anti-genérico

- [ ] No hay degradados morados ni glassmorphism.
- [ ] No todas las tarjetas tienen el mismo radio y sombra.
- [ ] El hero es asimétrico, no centrado.
- [ ] La demo muestra el producto, no una ilustración de stock.
- [ ] Hay cuadrícula visible, aunque sea sutil.
- [ ] El amarillo aparece en pocos lugares.
- [ ] El SQL se lee en mono y con números tabulares.
- [ ] En móvil todo pasa a una columna y nada se corta.
