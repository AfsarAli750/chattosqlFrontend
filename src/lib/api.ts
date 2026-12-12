import type { QueryResult, QueryRow, SavedConnection } from "@/types/query";

const API_BASE_PATH = "/api/backend";

export async function request(path: string, body?: unknown): Promise<unknown> {
  const hasBody = body !== undefined;
  let response: Response;

  try {
    response = await fetch(`${API_BASE_PATH}${path}`, {
      method: hasBody ? "POST" : "GET",
      credentials: "include",
      headers: hasBody ? { "Content-Type": "application/json" } : undefined,
      body: hasBody ? JSON.stringify(body) : undefined,
    });
  } catch (reason) {
    const networkError = reason instanceof Error && reason.message ? ` (${reason.message})` : "";
    throw new Error(`Could not connect to the frontend API${networkError}. Make sure the frontend server is running and try again.`);
  }

  const responseText = await response.text();
  let data: unknown = {};
  try {
    data = responseText ? JSON.parse(responseText) : {};
  } catch {
    data = {};
  }

  if (!response.ok) {
    const detail = data && typeof data === "object" ? (data as { detail?: unknown }).detail : undefined;
    if (typeof detail === "string") {
      throw new Error(`${detail}${response.status ? ` (HTTP ${response.status})` : ""}`);
    }

    if (Array.isArray(detail)) {
      const messages = detail.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const issue = item as { loc?: unknown[]; msg?: unknown; type?: unknown };
        const field = Array.isArray(issue.loc)
          ? issue.loc.filter((part) => part !== "body").join(" → ")
          : "";
        const message = typeof issue.msg === "string"
          ? issue.msg
          : typeof issue.type === "string"
            ? issue.type.replace(/_/g, " ")
            : "Invalid value";
        return [field ? `${field}: ${message}` : message];
      });
      if (messages.length) {
        throw new Error(`Request rejected (HTTP ${response.status}): ${messages.join("; ")}`);
      }
    }

    if (detail !== undefined) {
      const detailText = typeof detail === "object" ? JSON.stringify(detail) : String(detail);
      throw new Error(`${detailText} (HTTP ${response.status})`);
    }
    if (responseText.trim()) throw new Error(`${responseText.trim().slice(0, 1000)} (HTTP ${response.status})`);
    if (response.status === 422) {
      throw new Error("The server rejected the request (422). Check the required fields and try again.");
    }
    throw new Error(`Request failed (${response.status})`);
  }

  return data;
}

export function parseConnections(data: unknown): SavedConnection[] {
  const entries = Array.isArray(data)
    ? data
    : data && typeof data === "object" && Array.isArray((data as Record<string, unknown>).connections)
      ? (data as { connections: unknown[] }).connections
      : [];

  return entries.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const id = Number(row.id);
    if (!Number.isInteger(id) || id < 1) return [];
    const name = typeof row.name === "string" && row.name.trim() ? row.name.trim() : `Database ${id}`;
    return [{ id, name }];
  });
}

export function parseQueryResult(data: unknown): QueryResult {
  if (!data || typeof data !== "object") throw new Error("The server returned an invalid query response.");
  const response = data as Record<string, unknown>;
  if (typeof response.question !== "string") throw new Error("The server returned an invalid query response.");

  return {
    question: response.question,
    sql_query: typeof response.sql_query === "string" ? response.sql_query : undefined,
    query_result: response.query_result,
    answer: typeof response.answer === "string" ? response.answer : undefined,
    error: typeof response.error === "string" ? response.error : null,
  };
}

export function toRows(raw: unknown): QueryRow[] {
  if (Array.isArray(raw)) {
    return raw.map((row) => row && typeof row === "object" ? row as Record<string, unknown> : { value: row });
  }
  if (raw && typeof raw === "object") return [raw as Record<string, unknown>];
  return [];
}
