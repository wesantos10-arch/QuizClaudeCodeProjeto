// In-memory stand-in for the Supabase client, covering only the query shapes the
// Route Handlers use. Lets API routes run in unit tests without a database.
import { randomUUID } from "node:crypto";

type Row = Record<string, unknown>;
type Result = { data: unknown; error: { code: string; message: string } | null; count?: number };

const UNIQUE_KEYS: Record<string, string[]> = {
  session_answers: ["session_id", "question_index"],
};

function sessionDefaults(): Row {
  return {
    id: randomUUID(),
    status: "in_progress",
    score: 0,
    correct_count: 0,
    total_time_ms: 0,
    created_at: new Date().toISOString(),
    completed_at: null,
    team: null,
    team_slug: null,
    current_served_at: null,
  };
}

class Query implements PromiseLike<Result> {
  private op: "select" | "insert" | "update" = "select";
  private payload: Row = {};
  private filters: ((r: Row) => boolean)[] = [];
  private countExact = false;
  private head = false;
  private returning = false;
  private mode: "many" | "single" | "maybe" = "many";
  private orderBy: { col: string; asc: boolean }[] = [];
  private max = Infinity;

  constructor(
    private readonly db: FakeDb,
    private readonly table: string,
  ) {}

  select(_cols?: string, opts?: { count?: "exact"; head?: boolean }) {
    if (this.op === "select") {
      this.countExact = opts?.count === "exact";
      this.head = opts?.head ?? false;
    } else {
      this.returning = true;
    }
    return this;
  }
  insert(row: Row) {
    this.op = "insert";
    this.payload = row;
    return this;
  }
  update(patch: Row) {
    this.op = "update";
    this.payload = patch;
    return this;
  }
  eq(col: string, value: unknown) {
    this.filters.push((r) => r[col] === value);
    return this;
  }
  is(col: string, value: null) {
    this.filters.push((r) => r[col] === value);
    return this;
  }
  gte(col: string, value: string | number) {
    this.filters.push((r) => (r[col] as string | number) >= value);
    return this;
  }
  not(col: string, op: "is", value: null) {
    this.filters.push((r) => r[col] !== value);
    return this;
  }
  order(col: string, opts?: { ascending?: boolean }) {
    this.orderBy.push({ col, asc: opts?.ascending ?? true });
    return this;
  }
  limit(n: number) {
    this.max = n;
    return this;
  }
  single() {
    this.mode = "single";
    return this;
  }
  maybeSingle() {
    this.mode = "maybe";
    return this;
  }

  then<T1 = Result, T2 = never>(
    onFulfilled?: ((value: Result) => T1 | PromiseLike<T1>) | null,
    onRejected?: ((reason: unknown) => T2 | PromiseLike<T2>) | null,
  ): PromiseLike<T1 | T2> {
    return Promise.resolve()
      .then(() => this.exec())
      .then(onFulfilled, onRejected);
  }

  private shape(rows: Row[]): Result {
    const copies = rows.map((r) => structuredClone(r));
    if (this.mode === "many") return { data: copies, error: null };
    if (this.mode === "maybe") return { data: copies[0] ?? null, error: null };
    if (copies.length !== 1)
      return { data: null, error: { code: "PGRST116", message: "not single" } };
    return { data: copies[0], error: null };
  }

  private exec(): Result {
    const rows = this.db.table(this.table);

    if (this.op === "insert") {
      const keys = UNIQUE_KEYS[this.table];
      if (keys && rows.some((r) => keys.every((k) => r[k] === this.payload[k]))) {
        return { data: null, error: { code: "23505", message: "duplicate key" } };
      }
      const row = {
        ...(this.table === "quiz_sessions" ? sessionDefaults() : {}),
        ...structuredClone(this.payload),
      };
      rows.push(row);
      return this.returning ? this.shape([row]) : { data: null, error: null };
    }

    const matched = rows.filter((r) => this.filters.every((f) => f(r)));

    if (this.op === "update") {
      for (const r of matched) Object.assign(r, structuredClone(this.payload));
      return this.returning ? this.shape(matched) : { data: null, error: null };
    }

    matched.sort((a, b) => {
      for (const { col, asc } of this.orderBy) {
        const x = a[col] as number | string;
        const y = b[col] as number | string;
        if (x !== y) return (x < y ? -1 : 1) * (asc ? 1 : -1);
      }
      return 0;
    });
    if (this.countExact) {
      return { data: this.head ? null : matched, error: null, count: matched.length };
    }
    return this.shape(matched.slice(0, this.max));
  }
}

export class FakeDb {
  private readonly tables = new Map<string, Row[]>();

  table(name: string): Row[] {
    let rows = this.tables.get(name);
    if (!rows) this.tables.set(name, (rows = []));
    return rows;
  }

  /** The object handed to code under test in place of `getSupabase()`. */
  readonly client = {
    from: (table: string) => new Query(this, table),
  };
}
