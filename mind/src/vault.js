// Keeps her files safe in a Postgres database (Neon), for hosts whose disk is wiped on every restart.
// She still reads and writes her files on disk as normal; this copies the whole data folder:
//   - restore(): on boot, before anything reads, every saved file is written back to disk
//   - push(): every so often (and on shutdown), any file that changed since the last push is uploaded
// With no DATABASE_URL it does nothing, and the disk is all there is (fine on your own computer).
// Neon's free database sleeps when it isn't used, so pushes are spaced out (VAULT_MINUTES, default 15).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export async function openVault(dir, url = process.env.DATABASE_URL) {
  if (!url) return { on: false, restore: async () => 0, push: async () => 0 };
  const { neon } = await import('@neondatabase/serverless');
  const sql = neon(url);
  const seen = new Map();   // path -> hash of what the database holds
  const hash = s => crypto.createHash('sha1').update(s).digest('hex');
  const walk = (d, out = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name); if (e.isDirectory()) walk(p, out); else if (!e.name.endsWith('.tmp')) out.push(p); } return out; };
  await sql`create table if not exists nena_files (path text primary key, body text not null, updated_at timestamptz not null default now())`;

  return {
    on: true,
    async restore() {
      const rows = await sql`select path, body from nena_files`;
      for (const r of rows) {
        const p = path.join(dir, r.path); if (!p.startsWith(dir + path.sep)) continue;   // never outside the data folder
        fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, r.body); seen.set(r.path, hash(r.body));
      }
      return rows.length;
    },
    async push() {
      const paths = [], bodies = [];
      for (const p of walk(dir)) { const rel = path.relative(dir, p).split(path.sep).join('/'), body = fs.readFileSync(p, 'utf8'), h = hash(body);
        if (seen.get(rel) !== h) { paths.push(rel); bodies.push(body); seen.set(rel, h); } }
      if (!paths.length) return 0;
      try {
        await sql`insert into nena_files (path, body) select * from unnest(${paths}::text[], ${bodies}::text[])
          on conflict (path) do update set body = excluded.body, updated_at = now()`;
      } catch (e) { for (const p of paths) seen.delete(p); throw e; }   // try them again next time
      return paths.length;
    },
  };
}
