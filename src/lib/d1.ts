/**
 * Lightweight, parameterized query adapter for Cloudflare D1 (SQLite).
 */

export interface D1Result<T = Record<string, unknown>> {
  results?: T[];
  success: boolean;
  error?: string;
  meta?: Record<string, unknown>;
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatement;
}

export interface QueryResponse<T = any> {
  data: T;
  error: { message: string } | null;
}

const IDENTIFIER_RE = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

function assertIdentifier(name: string): string {
  const clean = name.trim();
  if (!IDENTIFIER_RE.test(clean)) {
    throw new Error(`Invalid SQL identifier: ${name}`);
  }
  return clean;
}

function parseColumns(columns: string): string {
  const trimmed = columns.trim();
  if (trimmed === '*') return '*';
  return trimmed
    .split(',')
    .map(c => assertIdentifier(c))
    .join(', ');
}

function normalizeBindValue(val: unknown): unknown {
  if (val === undefined) return null;
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (val !== null && typeof val === 'object') return JSON.stringify(val);
  return val;
}

class D1TableQuery implements PromiseLike<QueryResponse<any>> {
  private op: 'select' | 'insert' | 'upsert' | 'update' | 'delete' = 'select';
  private selectCols = '*';
  private returningCols: string | null = null;
  private payload: Record<string, unknown> = {};
  private conflictTarget = '';
  private filters: Array<{ col: string; op: '=' | '!='; val: unknown }> = [];
  private orderByClause = '';
  private limitVal: number | null = null;
  private isSingle = false;

  constructor(private readonly db: D1DatabaseLike, private readonly table: string) {
    assertIdentifier(table);
  }

  select(columns: string = '*'): this {
    const parsed = parseColumns(columns);
    if (this.op === 'insert' || this.op === 'upsert' || this.op === 'update') {
      this.returningCols = parsed;
    } else {
      this.op = 'select';
      this.selectCols = parsed;
    }
    return this;
  }

  insert(row: object): this {
    this.op = 'insert';
    this.payload = row as Record<string, unknown>;
    return this;
  }

  upsert(row: object, options?: { onConflict?: string }): this {
    this.op = 'upsert';
    this.payload = row as Record<string, unknown>;
    this.conflictTarget = options?.onConflict ? assertIdentifier(options.onConflict) : '';
    return this;
  }

  update(values: object): this {
    this.op = 'update';
    this.payload = values as Record<string, unknown>;
    return this;
  }

  delete(): this {
    this.op = 'delete';
    return this;
  }

  eq(col: string, val: unknown): this {
    this.filters.push({ col: assertIdentifier(col), op: '=', val });
    return this;
  }

  neq(col: string, val: unknown): this {
    this.filters.push({ col: assertIdentifier(col), op: '!=', val });
    return this;
  }

  order(col: string, options?: { ascending?: boolean }): this {
    const cleanCol = assertIdentifier(col);
    const dir = options?.ascending === false ? 'DESC' : 'ASC';
    this.orderByClause = ` ORDER BY ${cleanCol} ${dir}`;
    return this;
  }

  limit(n: number): this {
    this.limitVal = Math.max(0, Math.floor(n));
    return this;
  }

  single(): Promise<QueryResponse<any>> {
    this.isSingle = true;
    return this.execute();
  }

  then<TResult1 = QueryResponse<any>, TResult2 = never>(
    onfulfilled?: ((value: QueryResponse<any>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }

  private buildWhere(): { sql: string; binds: unknown[] } {
    if (this.filters.length === 0) return { sql: '', binds: [] };
    const clauses = this.filters.map(f => `${f.col} ${f.op} ?`);
    const binds = this.filters.map(f => normalizeBindValue(f.val));
    return { sql: ` WHERE ${clauses.join(' AND ')}`, binds };
  }

  private async execute(): Promise<QueryResponse<any>> {
    try {
      if (this.op === 'select') {
        const where = this.buildWhere();
        const limitSql = this.limitVal !== null ? ` LIMIT ${this.limitVal}` : (this.isSingle ? ' LIMIT 1' : '');
        const sql = `SELECT ${this.selectCols} FROM ${this.table}${where.sql}${this.orderByClause}${limitSql}`;
        const stmt = this.db.prepare(sql).bind(...where.binds);

        if (this.isSingle) {
          const row = await stmt.first();
          return row ? { data: row, error: null } : { data: null, error: { message: 'Row not found' } };
        }
        const res = await stmt.all();
        return { data: res.results || [], error: null };
      }

      if (this.op === 'insert') {
        const keys = Object.keys(this.payload).map(assertIdentifier);
        const placeholders = keys.map(() => '?').join(', ');
        const binds = keys.map(k => normalizeBindValue(this.payload[k]));
        const ret = this.returningCols ? ` RETURNING ${this.returningCols}` : '';
        const sql = `INSERT INTO ${this.table} (${keys.join(', ')}) VALUES (${placeholders})${ret}`;
        const stmt = this.db.prepare(sql).bind(...binds);

        if (this.returningCols) {
          if (this.isSingle) {
            const row = await stmt.first();
            return row ? { data: row, error: null } : { data: null, error: { message: 'Insert returned no row' } };
          }
          const res = await stmt.all();
          return { data: res.results || [], error: null };
        }
        await stmt.run();
        return { data: null, error: null };
      }

      if (this.op === 'upsert') {
        const keys = Object.keys(this.payload).map(assertIdentifier);
        const placeholders = keys.map(() => '?').join(', ');
        const binds = keys.map(k => normalizeBindValue(this.payload[k]));
        const conflictCol = this.conflictTarget || keys[0];
        const updateCols = keys.filter(k => k !== conflictCol);
        const updateSet = updateCols.length > 0
          ? updateCols.map(k => `${k} = excluded.${k}`).join(', ')
          : `${conflictCol} = excluded.${conflictCol}`;
        const sql = `INSERT INTO ${this.table} (${keys.join(', ')}) VALUES (${placeholders}) ON CONFLICT(${conflictCol}) DO UPDATE SET ${updateSet}`;
        await this.db.prepare(sql).bind(...binds).run();
        return { data: null, error: null };
      }

      if (this.op === 'update') {
        const keys = Object.keys(this.payload).map(assertIdentifier);
        const setSql = keys.map(k => `${k} = ?`).join(', ');
        const setBinds = keys.map(k => normalizeBindValue(this.payload[k]));
        const where = this.buildWhere();
        const sql = `UPDATE ${this.table} SET ${setSql}${where.sql}`;
        await this.db.prepare(sql).bind(...setBinds, ...where.binds).run();
        return { data: null, error: null };
      }

      const where = this.buildWhere();
      const sql = `DELETE FROM ${this.table}${where.sql}`;
      await this.db.prepare(sql).bind(...where.binds).run();
      return { data: null, error: null };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      return { data: null, error: { message } };
    }
  }
}

export interface DbClient {
  from(table: string): D1TableQuery;
}

export function createD1Client(db: D1DatabaseLike): DbClient {
  return {
    from(table: string) {
      return new D1TableQuery(db, table);
    }
  };
}
