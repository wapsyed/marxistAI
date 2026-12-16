import { neon } from '@neondatabase/serverless';

type NeonSql = ReturnType<typeof neon>;

let _sql: NeonSql | null = null;

export function getSql(): NeonSql {
  if (!_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not configured');
    _sql = neon(url);
  }
  return _sql;
}

/** Run a parameterised SQL query through the Neon HTTP driver. */
export async function dbQuery<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const sql = getSql();
  const rows = params.length
    ? await (sql as unknown as { query: (t: string, p: unknown[]) => Promise<unknown> }).query(text, params)
    : await (sql as unknown as { query: (t: string) => Promise<unknown> }).query(text);
  return rows as T[];
}
