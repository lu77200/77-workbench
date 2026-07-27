import { env } from "cloudflare:workers";
import { headers } from "next/headers";

const TABLE_SQL = `CREATE TABLE IF NOT EXISTS user_states (
  owner_email TEXT PRIMARY KEY NOT NULL,
  payload TEXT NOT NULL,
  updated_at INTEGER NOT NULL
)`;

async function owner() {
  const h = await headers();
  const email = h.get("oai-authenticated-user-email");
  const host = h.get("host") ?? "";
  if (email) return email;
  if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) return "__local_preview__";
  return null;
}

async function db() {
  if (!env.DB) throw new Error("Database is unavailable");
  await env.DB.prepare(TABLE_SQL).run();
  return env.DB;
}

export async function GET() {
  const email = await owner();
  if (!email) return Response.json({ error: "signin_required" }, { status: 401 });
  const database = await db();
  const row = await database.prepare("SELECT payload, updated_at FROM user_states WHERE owner_email = ?").bind(email).first<{ payload: string; updated_at: number }>();
  return Response.json(row ? { state: JSON.parse(row.payload), updatedAt: row.updated_at } : { state: null });
}

export async function PUT(request: Request) {
  const email = await owner();
  if (!email) return Response.json({ error: "signin_required" }, { status: 401 });
  const body = await request.json();
  const payload = JSON.stringify(body.state ?? {});
  if (payload.length > 1_000_000) return Response.json({ error: "too_large" }, { status: 413 });
  const now = Date.now();
  const database = await db();
  await database.prepare(
    "INSERT INTO user_states (owner_email, payload, updated_at) VALUES (?, ?, ?) ON CONFLICT(owner_email) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at"
  ).bind(email, payload, now).run();
  return Response.json({ ok: true, updatedAt: now });
}
