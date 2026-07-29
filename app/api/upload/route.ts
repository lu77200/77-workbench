import { env } from "cloudflare:workers";
import { headers } from "next/headers";

const MAX_BYTES = 50 * 1024 * 1024;

async function owner() {
  const h = await headers();
  const email = h.get("oai-authenticated-user-email");
  const host = h.get("host") ?? "";
  if (email) return email;
  if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) return "__local_preview__";
  return null;
}

function bucket() {
  const files = (env as unknown as { FILES?: R2Bucket }).FILES;
  if (!files) throw new Error("File storage is unavailable");
  return files;
}

export async function POST(request: Request) {
  const email = await owner();
  if (!email) return Response.json({ error: "signin_required" }, { status: 401 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "请选择图片或视频" }, { status: 400 });
  if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
    return Response.json({ error: "只支持图片或视频" }, { status: 415 });
  }
  if (file.size > MAX_BYTES) return Response.json({ error: "文件不能超过 50MB" }, { status: 413 });

  const safeName = file.name.replace(/[^\p{L}\p{N}._-]+/gu, "-").slice(-100) || "media";
  const key = `${encodeURIComponent(email)}/${Date.now()}-${crypto.randomUUID()}-${safeName}`;
  await bucket().put(key, file.stream(), {
    httpMetadata: { contentType: file.type },
    customMetadata: { owner: email, originalName: file.name },
  });
  return Response.json({
    key,
    url: `/api/upload?key=${encodeURIComponent(key)}`,
    name: file.name,
    type: file.type.startsWith("video/") ? "video" : "image",
  });
}

export async function GET(request: Request) {
  const email = await owner();
  if (!email) return new Response("Unauthorized", { status: 401 });
  const key = new URL(request.url).searchParams.get("key");
  if (!key) return new Response("Missing key", { status: 400 });
  const object = await bucket().get(key);
  if (!object || object.customMetadata?.owner !== email) return new Response("Not found", { status: 404 });
  const responseHeaders = new Headers();
  object.writeHttpMetadata(responseHeaders);
  responseHeaders.set("etag", object.httpEtag);
  responseHeaders.set("cache-control", "private, max-age=3600");
  return new Response(object.body, { headers: responseHeaders });
}

export async function DELETE(request: Request) {
  const email = await owner();
  if (!email) return Response.json({ error: "signin_required" }, { status: 401 });
  const key = new URL(request.url).searchParams.get("key");
  if (!key) return Response.json({ error: "missing_key" }, { status: 400 });
  const object = await bucket().head(key);
  if (!object || object.customMetadata?.owner !== email) return Response.json({ error: "not_found" }, { status: 404 });
  await bucket().delete(key);
  return Response.json({ ok: true });
}
