const STORAGE_KEY = "askdb.session";

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `s-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Identificador de sesión anónima. Vive en localStorage para que el historial
 * sobreviva a recargas, pero nunca se envía a terceros.
 */
export function getSessionId(): string {
  try {
    const existing = localStorage.getItem(STORAGE_KEY);
    if (existing) return existing;
    const created = createId();
    localStorage.setItem(STORAGE_KEY, created);
    return created;
  } catch {
    return createId();
  }
}

export function shortSessionId(value: string): string {
  return value.slice(0, 8);
}
