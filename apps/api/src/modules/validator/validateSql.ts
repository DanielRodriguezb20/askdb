import { parse } from "pgsql-ast-parser";

export type ValidationResult = { ok: true; sql: string } | { ok: false; reason: string };

const MAX_SQL_LENGTH = 2000;

/** Tablas que el usuario puede consultar. */
const ALLOWED_TABLES = new Set([
  "categories",
  "products",
  "customers",
  "stores",
  "orders",
  "order_items",
]);

/** Tipos de sentencia que pueden aparecer en la raíz o dentro de un CTE. */
const ALLOWED_STATEMENT_TYPES = new Set(["select", "with", "union", "intersect", "except"]);

/**
 * Cualquier nodo de este conjunto implica una escritura o una operación
 * administrativa. Se busca en todo el árbol, incluidos los CTE.
 */
const MODIFYING_NODE_TYPES = new Set([
  "insert",
  "update",
  "delete",
  "create table",
  "create index",
  "create schema",
  "create view",
  "create materialized view",
  "create sequence",
  "create function",
  "create role",
  "create extension",
  "alter table",
  "alter index",
  "alter sequence",
  "drop table",
  "drop index",
  "drop schema",
  "drop view",
  "drop sequence",
  "drop function",
  "drop role",
  "drop extension",
  "truncate table",
  "copy",
  "do",
  "grant",
  "revoke",
  "comment",
  "set",
  "reset",
  "begin",
  "commit",
  "rollback",
  "vacuum",
  "analyze",
  "reindex",
  "cluster",
  "lock",
  "execute",
  "prepare",
  "deallocate",
  "listen",
  "notify",
  "unlisten",
]);

/** Funciones bloqueadas por peligrosas o por permitir efectos secundarios. */
const DENIED_FUNCTIONS = new Set([
  "pg_sleep",
  "pg_sleep_for",
  "pg_sleep_until",
  "pg_read_file",
  "pg_read_binary_file",
  "pg_stat_file",
  "pg_ls_dir",
  "pg_ls_logdir",
  "pg_ls_waldir",
  "pg_ls_tmpdir",
  "pg_ls_archive_statusdir",
  "lo_import",
  "lo_export",
  "lo_create",
  "lo_unlink",
  "dblink",
  "dblink_exec",
  "dblink_connect",
  "set_config",
  "current_setting",
  "pg_terminate_backend",
  "pg_cancel_backend",
  "pg_reload_conf",
  "pg_rotate_logfile",
  "pg_export_snapshot",
  "pg_advisory_lock",
  "pg_advisory_xact_lock",
  "pg_try_advisory_lock",
  "nextval",
  "setval",
  "query_to_xml",
  "database_to_xml",
  "table_to_xml",
  "schema_to_xml",
]);

interface TableRef {
  schema?: string;
  name: string;
}

interface FunctionRef {
  schema?: string;
  name: string;
}

type AnyNode = Record<string, unknown> & { type?: string };

interface CollectResult {
  tables: TableRef[];
  functions: FunctionRef[];
  cteAliases: Set<string>;
  hasModifyingNode: boolean;
  hasRowLock: boolean;
}

function walk(node: unknown, visit: (node: AnyNode) => void): void {
  if (Array.isArray(node)) {
    for (const item of node) walk(item, visit);
    return;
  }
  if (node === null || typeof node !== "object") return;

  const object = node as AnyNode;
  if (typeof object.type === "string") visit(object);

  for (const [key, value] of Object.entries(object)) {
    if (key === "type") continue;
    walk(value, visit);
  }
}

function collect(statements: AnyNode[]): CollectResult {
  const result: CollectResult = {
    tables: [],
    functions: [],
    cteAliases: new Set(),
    hasModifyingNode: false,
    hasRowLock: false,
  };

  // Primera pasada: nombres de CTE, para no confundirlos con tablas reales.
  for (const statement of statements) {
    walk(statement, (node) => {
      if (node.type !== "with" || !Array.isArray(node.bind)) return;
      for (const binding of node.bind) {
        const alias = (binding as AnyNode).alias as AnyNode | undefined;
        const name = alias?.name;
        if (typeof name === "string") result.cteAliases.add(name.toLowerCase());
      }
    });
  }

  // Segunda pasada: tablas, funciones y operaciones peligrosas.
  for (const statement of statements) {
    walk(statement, (node) => {
      if (typeof node.type === "string" && MODIFYING_NODE_TYPES.has(node.type)) {
        result.hasModifyingNode = true;
      }

      if (node.type === "select" && node.for) {
        result.hasRowLock = true;
      }

      if (node.type === "table") {
        const nameNode = node.name;
        if (nameNode && typeof nameNode === "object") {
          const table = nameNode as AnyNode;
          const name = typeof table.name === "string" ? table.name : undefined;
          const schema = typeof table.schema === "string" ? table.schema : undefined;
          if (name) result.tables.push({ name, schema });
        }
      }

      if (node.type === "call") {
        const functionNode = node.function;
        if (functionNode && typeof functionNode === "object") {
          const fn = functionNode as AnyNode;
          const name = typeof fn.name === "string" ? fn.name : undefined;
          const schema = typeof fn.schema === "string" ? fn.schema : undefined;
          if (name) result.functions.push({ name, schema });
        }
      }
    });
  }

  return result;
}

function isAllowedTable(table: TableRef, cteAliases: Set<string>): boolean {
  const name = table.name.toLowerCase();
  if (!table.schema) return cteAliases.has(name);
  return table.schema.toLowerCase() === "retail" && ALLOWED_TABLES.has(name);
}

function isDeniedFunction(fn: FunctionRef): boolean {
  const name = fn.name.toLowerCase();
  // Ninguna función de un esquema explícito está permitida (pg_catalog incluido).
  if (fn.schema) return true;
  return DENIED_FUNCTIONS.has(name);
}

function normalize(sql: string): string {
  return sql.trim().replace(/;\s*$/, "").trim();
}

export function validateSql(raw: string): ValidationResult {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return { ok: false, reason: "La consulta está vacía." };
  }

  if (raw.length > MAX_SQL_LENGTH) {
    return { ok: false, reason: "La consulta es demasiado larga." };
  }

  let statements: AnyNode[];
  try {
    statements = parse(raw) as unknown as AnyNode[];
  } catch {
    return { ok: false, reason: "No se pudo interpretar el SQL." };
  }

  if (!Array.isArray(statements) || statements.length === 0) {
    return { ok: false, reason: "No se pudo interpretar el SQL." };
  }

  if (statements.length !== 1) {
    return { ok: false, reason: "Solo se permite una sentencia." };
  }

  const statement = statements[0]!;
  const statementType = statement.type;

  if (!statementType || !ALLOWED_STATEMENT_TYPES.has(statementType)) {
    return { ok: false, reason: "Solo se permiten consultas SELECT." };
  }

  if (statementType === "with") {
    const inner = statement.in as AnyNode | undefined;
    if (!inner?.type || !ALLOWED_STATEMENT_TYPES.has(inner.type)) {
      return { ok: false, reason: "Solo se permiten consultas SELECT." };
    }
  }

  const collected = collect(statements);

  if (collected.hasRowLock) {
    return { ok: false, reason: "No se permiten bloqueos (FOR UPDATE / FOR SHARE)." };
  }

  if (collected.hasModifyingNode) {
    return { ok: false, reason: "La consulta intenta modificar datos." };
  }

  if (!collected.tables.every((table) => isAllowedTable(table, collected.cteAliases))) {
    return { ok: false, reason: "Usa solo tablas del esquema retail." };
  }

  if (collected.functions.some(isDeniedFunction)) {
    return { ok: false, reason: "La consulta usa una función no permitida." };
  }

  const sql = normalize(raw);
  if (sql.length === 0) {
    return { ok: false, reason: "La consulta está vacía." };
  }

  return { ok: true, sql };
}
