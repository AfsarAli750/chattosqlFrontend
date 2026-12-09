export type QueryResult = {
  question: string;
  sql_query?: string;
  query_result?: unknown;
  answer?: string;
  error?: string | null;
};

export type QueryHistoryItem = {
  question: string;
  answer: string;
  time: string;
};

export type SavedConnection = {
  id: number;
  name: string;
};

export type QueryRow = Record<string, unknown>;

export type ResultTab = "results" | "sql";
