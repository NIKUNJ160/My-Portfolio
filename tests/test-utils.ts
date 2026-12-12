import { createSession } from '../src/auth';
import { D1DatabaseLike, D1PreparedStatement } from '../src/lib/d1';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const TEST_JWT_SECRET = 'test-only-ephemeral-jwt-secret';

/**
 * Wraps Node's built-in node:sqlite DatabaseSync into a Cloudflare D1-compatible binding.
 */
export function createTestD1Database(workspaceRoot: string = process.cwd()): D1DatabaseLike {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  const d1SchemaPath = path.resolve(workspaceRoot, 'schema.d1.sql');
  if (fs.existsSync(d1SchemaPath)) {
    sqlite.exec(fs.readFileSync(d1SchemaPath, 'utf8'));
  }

  return {
    prepare(query: string): D1PreparedStatement {
      let boundValues: unknown[] = [];
      const stmtApi: D1PreparedStatement = {
        bind(...values: unknown[]) {
          boundValues = values;
          return stmtApi;
        },
        async first<T = Record<string, unknown>>() {
          const stmt = sqlite.prepare(query);
          const row = stmt.get(...(boundValues as any[])) as T | undefined;
          return row ?? null;
        },
        async all<T = Record<string, unknown>>() {
          const stmt = sqlite.prepare(query);
          const results = stmt.all(...(boundValues as any[])) as T[];
          return { results, success: true };
        },
        async run() {
          const stmt = sqlite.prepare(query);
          const info = stmt.run(...(boundValues as any[]));
          return { success: true, meta: { changes: info.changes, last_row_id: info.lastInsertRowid } };
        }
      };
      return stmtApi;
    }
  };
}

export function getTestEnv() {
  return {
    DB: createTestD1Database(),
    JWT_SECRET_KEY: process.env.JWT_SECRET_KEY || TEST_JWT_SECRET
  };
}

export async function generateTestAdminToken(email: string = 'admin@example.com', secret: string = TEST_JWT_SECRET): Promise<string> {
  return await createSession(email, 'admin', secret);
}

export async function generateTestUserToken(email: string = 'client@example.com', secret: string = TEST_JWT_SECRET): Promise<string> {
  return await createSession(email, 'user', secret);
}

export function createTrackJsonRequest(payload: any, headers: Record<string, string> = {}): Request {
  const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return new Request('http://localhost/api/analytics/track', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers
    },
    body
  });
}

export function createBeaconRequest(payload: any, headers: Record<string, string> = {}): Request {
  const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return new Request('http://localhost/api/analytics/track', {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=UTF-8',
      ...headers
    },
    body
  });
}

export function createAdminRequest(pathName: string = '/admin/analytics', token?: string, headers: Record<string, string> = {}): Request {
  const reqHeaders: Record<string, string> = { ...headers };
  if (token) {
    reqHeaders['Cookie'] = `admin_session=${token}`;
  }
  return new Request(`http://localhost${pathName}`, {
    method: 'GET',
    headers: reqHeaders
  });
}

export function readSchemaSql(workspaceRoot: string = process.cwd()): string {
  const schemaPath = path.resolve(workspaceRoot, 'schema.sql');
  if (fs.existsSync(schemaPath)) {
    return fs.readFileSync(schemaPath, 'utf8');
  }
  return '';
}

export function readTrackerScript(workspaceRoot: string = process.cwd()): string | null {
  const trackerPath = path.resolve(workspaceRoot, 'public', 'assets', 'js', 'tracker.js');
  if (fs.existsSync(trackerPath)) {
    return fs.readFileSync(trackerPath, 'utf8');
  }
  return null;
}
