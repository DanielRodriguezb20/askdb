import { useEffect } from "react";
import { Link } from "react-router-dom";

import { AnimatedDemo } from "../components/AnimatedDemo";

const STEPS = [
  {
    title: "Haces una pregunta",
    body: "La escribes en español, como se la harías a un compañero. No hace falta saber SQL.",
  },
  {
    title: "AskDB revisa la consulta",
    body: "Genera el SQL, lo valida con un parser y lo ejecuta en solo lectura, con límite de tiempo y de filas.",
  },
  {
    title: "Ves la respuesta",
    body: "Tabla o gráfico, con el SQL completo y la explicación. Siempre puedes leer lo que se ejecutó.",
  },
];

const CAPABILITIES = [
  {
    title: "SQL visible",
    body: "Cada respuesta incluye la consulta completa, con resaltado y botón de copiar.",
  },
  {
    title: "Gráficos automáticos",
    body: "Barras, líneas o un número destacado, elegidos a partir de los datos reales.",
  },
  {
    title: "Historial y favoritos",
    body: "Tus consultas quedan guardadas por sesión y puedes marcar las que quieras repetir.",
  },
  {
    title: "Esquema a la vista",
    body: "Panel lateral con tablas, columnas y comentarios para entender qué datos hay.",
  },
];

const BLOCKED = [
  "DELETE FROM retail.orders",
  "UPDATE retail.products SET price = 0",
  "DROP TABLE retail.customers",
  "SELECT * FROM pg_catalog.pg_tables",
];

const TECHS = [
  "React",
  "TypeScript",
  "Vite",
  "Tailwind CSS",
  "Fastify",
  "PostgreSQL 16",
  "Zod",
  "Recharts",
  "Google Gemini",
  "Vitest",
  "GitHub Actions",
  "Docker",
];

const FAQS = [
  {
    q: "¿La IA puede inventar datos?",
    a: "No. El modelo recibe solo los nombres de tablas y columnas, nunca filas. La consulta se valida y se ejecuta contra la base real.",
  },
  {
    q: "¿Puede borrar o modificar datos?",
    a: "No. El validador bloquea cualquier cosa que no sea SELECT, y la conexión usa un rol de solo lectura dentro de una transacción de solo lectura.",
  },
  {
    q: "¿Qué pasa si la consulta falla?",
    a: "AskDB reintenta una sola vez enviando el error a la IA. Si vuelve a fallar, te muestra el motivo y guarda el intento en el historial.",
  },
  {
    q: "¿Necesito escribir SQL?",
    a: "No. Escribes la pregunta en español. El SQL se muestra para que puedas revisarlo o copiarlo.",
  },
];

const primaryButton =
  "inline-flex items-center justify-center rounded-control border border-ink bg-highlighter px-5 py-2.5 text-sm font-semibold text-ink shadow-lift transition active:translate-x-px active:translate-y-px active:shadow-lift-pressed";
const secondaryButton =
  "inline-flex items-center justify-center rounded-control border border-line px-5 py-2.5 text-sm font-medium text-ink-soft transition hover:border-ink hover:text-ink";

export function LandingPage() {
  useEffect(() => {
    document.title = "AskDB — Pregunta en español, obtén SQL";
  }, []);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur-[2px]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="text-xl font-bold tracking-tight text-ink">
            Ask<span className="marker">DB</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-ink-soft md:flex">
            <a href="#como-funciona" className="transition hover:text-ink">
              Cómo funciona
            </a>
            <a href="#seguridad" className="transition hover:text-ink">
              Seguridad
            </a>
            <a
              href="https://github.com/DanielRodriguezb20/askdb"
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-ink"
            >
              GitHub
            </a>
          </nav>
          <Link to="/app" className={secondaryButton}>
            Abrir la app
          </Link>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 lg:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-muted">
                pregunta en español · sql validado
              </p>
              <h1 className="mt-3 text-4xl font-bold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-6xl">
                Pregúntale a tu base <span className="marker">de datos</span>. Sin escribir SQL.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-soft">
                Escribe una pregunta como se la harías a un compañero. AskDB genera la consulta, la
                revisa antes de ejecutarla y te muestra el resultado en una tabla o un gráfico.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link to="/app" className={primaryButton}>
                  Probar AskDB
                </Link>
                <a
                  href="https://github.com/DanielRodriguezb20/askdb"
                  target="_blank"
                  rel="noreferrer"
                  className={secondaryButton}
                >
                  Ver el código
                </a>
              </div>
              <p className="mt-5 font-mono text-[11px] text-ink-muted">
                15 000 pedidos · 2 000 clientes · 120 productos · solo lectura
              </p>
            </div>

            <AnimatedDemo />
          </div>
        </section>

        <section id="como-funciona" className="border-t border-line bg-paper-deep/40">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-muted">
              cómo funciona
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              De la pregunta al resultado en tres pasos
            </h2>
            <ol className="mt-8 grid gap-4 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className="rounded-panel border border-line bg-paper-raised p-5"
                >
                  <span className="font-mono text-[11px] text-ink-muted">0{index + 1}</span>
                  <h3 className="mt-2 text-lg font-semibold text-ink">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-muted">
            lo que puedes hacer
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Todo lo que necesitas para explorar los datos
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {CAPABILITIES.map((item) => (
              <article
                key={item.title}
                className="rounded-panel border border-line bg-paper-raised p-5"
              >
                <h3 className="text-base font-semibold text-ink">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="seguridad" className="border-t border-line bg-paper-deep/40">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-muted">
              seguridad
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              La IA propone, el sistema decide
            </h2>
            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <div>
                <p className="max-w-prose text-sm leading-relaxed text-ink-soft">
                  El modelo genera SQL, pero nunca lo ejecuta directamente. Antes de tocar la base
                  pasa por tres capas independientes.
                </p>
                <ol className="mt-5 space-y-4">
                  <li className="flex gap-3">
                    <span className="mt-0.5 font-mono text-[11px] text-ink-muted">01</span>
                    <div>
                      <p className="font-medium text-ink">Validador AST</p>
                      <p className="text-sm text-ink-soft">
                        Una sola sentencia, solo SELECT, tablas de retail, sin funciones peligrosas
                        ni FOR UPDATE.
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="mt-0.5 font-mono text-[11px] text-ink-muted">02</span>
                    <div>
                      <p className="font-medium text-ink">Ejecutor</p>
                      <p className="text-sm text-ink-soft">
                        Conexión con askdb_readonly, transacción de solo lectura, statement_timeout,
                        LIMIT 1001 y ROLLBACK siempre.
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="mt-0.5 font-mono text-[11px] text-ink-muted">03</span>
                    <div>
                      <p className="font-medium text-ink">Base de datos</p>
                      <p className="text-sm text-ink-soft">
                        Aunque se saltara el validador, el rol no puede escribir ni borrar.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>

              <div className="rounded-panel border border-line bg-paper-raised p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                  consultas bloqueadas
                </p>
                <ul className="mt-3 space-y-2">
                  {BLOCKED.map((query) => (
                    <li
                      key={query}
                      className="flex items-start gap-2 rounded-control bg-paper px-3 py-2"
                    >
                      <span className="font-mono text-xs text-rejected" aria-hidden="true">
                        ✕
                      </span>
                      <code className="font-mono text-[12px] text-ink">{query}</code>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-ink-muted">
                  La IA puede proponerlas; el validador las rechaza antes de tocar la base.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-muted">
            tecnologías
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Un stack completo, de la base a la interfaz
          </h2>
          <div className="mt-6 flex flex-wrap gap-2">
            {TECHS.map((tech) => (
              <span
                key={tech}
                className="rounded-control border border-line bg-paper-raised px-3 py-1.5 font-mono text-xs text-ink-soft"
              >
                {tech}
              </span>
            ))}
          </div>
        </section>

        <section className="border-t border-line bg-paper-deep/40">
          <div className="mx-auto max-w-3xl px-4 py-16">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-muted">
              preguntas frecuentes
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Lo que suele preguntarse
            </h2>
            <div className="mt-6 space-y-2">
              {FAQS.map((faq) => (
                <details
                  key={faq.q}
                  className="group rounded-panel border border-line bg-paper-raised px-4 py-3"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-medium text-ink [&::-webkit-details-marker]:hidden">
                    <span>{faq.q}</span>
                    <span
                      aria-hidden="true"
                      className="font-mono text-ink-muted transition group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16">
          <div className="rounded-panel border border-line bg-paper-raised px-6 py-10 text-center sm:px-12">
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Prueba AskDB con datos de ejemplo
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">
              Abre la herramienta y pregunta lo que quieras sobre la tienda de demostración. No
              necesitas cuenta ni configurar nada.
            </p>
            <div className="mt-6">
              <Link to="/app" className={primaryButton}>
                Abrir la app
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-ink-muted sm:flex-row">
          <span>AskDB · MIT License</span>
          <a
            href="https://github.com/DanielRodriguezb20/askdb"
            target="_blank"
            rel="noreferrer"
            className="font-mono transition hover:text-ink"
          >
            github.com/DanielRodriguezb20/askdb
          </a>
        </div>
      </footer>
    </div>
  );
}
