import {
  apiErrorSchema,
  favoriteResponseSchema,
  historyResponseSchema,
  queryResponseSchema,
  schemaResponseSchema,
  type HistoryResponse,
  type QueryResponse,
  type SchemaResponse,
} from "@askdb/shared";

import { getSessionId } from "./session";

const BASE_URL = import.meta.env.VITE_API_URL ?? "";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly sql?: string;

  constructor(status: number, code: string, message: string, sql?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.sql = sql;
  }
}

async function request(path: string, init: RequestInit = {}): Promise<unknown> {
  let response: Response;

  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: {
        "x-session-id": getSessionId(),
        ...(init.body ? { "content-type": "application/json" } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "No se pudo conectar con la API. Comprueba que el servidor esté en marcha.",
    );
  }

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(payload);
    if (parsed.success) {
      throw new ApiError(response.status, parsed.data.error, parsed.data.message, parsed.data.sql);
    }
    throw new ApiError(
      response.status,
      "HTTP_ERROR",
      `La API respondió con un error ${response.status}.`,
    );
  }

  return payload;
}

function invalidResponse(): ApiError {
  return new ApiError(
    502,
    "INVALID_RESPONSE",
    "La API devolvió una respuesta con un formato inesperado.",
  );
}

export const api = {
  async query(question: string): Promise<QueryResponse> {
    const payload = await request("/api/query", {
      method: "POST",
      body: JSON.stringify({ question }),
    });
    const parsed = queryResponseSchema.safeParse(payload);
    if (!parsed.success) throw invalidResponse();
    return parsed.data;
  },

  async schema(): Promise<SchemaResponse> {
    const payload = await request("/api/schema");
    const parsed = schemaResponseSchema.safeParse(payload);
    if (!parsed.success) throw invalidResponse();
    return parsed.data;
  },

  async history(limit = 20, offset = 0): Promise<HistoryResponse> {
    const payload = await request(`/api/history?limit=${limit}&offset=${offset}`);
    const parsed = historyResponseSchema.safeParse(payload);
    if (!parsed.success) throw invalidResponse();
    return parsed.data;
  },

  async favorites(): Promise<HistoryResponse> {
    const payload = await request("/api/history/favorites");
    const parsed = historyResponseSchema.safeParse(payload);
    if (!parsed.success) throw invalidResponse();
    return parsed.data;
  },

  async setFavorite(id: number, favorite: boolean): Promise<boolean> {
    const payload = await request(`/api/history/${id}/favorite`, {
      method: "POST",
      body: JSON.stringify({ favorite }),
    });
    const parsed = favoriteResponseSchema.safeParse(payload);
    if (!parsed.success) throw invalidResponse();
    return parsed.data.favorite;
  },
};
