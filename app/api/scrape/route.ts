import { getChatGPTUser } from "../../chatgpt-auth";

function safeUrl(value: string) {
  let url: URL;
  try { url = new URL(value); } catch { return null; }
  if (!["http:", "https:"].includes(url.protocol)) return null;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1" || host === "::1" || host.endsWith(".local")) return null;
  return url.toString();
}

function findString(value: unknown, keys: string[]): string {
  if (!value || typeof value !== "object") return "";
  const obj = value as Record<string, unknown>;
  for (const key of keys) if (typeof obj[key] === "string") return obj[key] as string;
  for (const item of Object.values(obj)) {
    const found = findString(item, keys);
    if (found) return found;
  }
  return "";
}

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  const host = request.headers.get("host") ?? "";
  if (!user && !host.startsWith("localhost") && !host.startsWith("127.0.0.1")) {
    return Response.json({ error: "signin_required" }, { status: 401 });
  }
  const body = await request.json();
  const url = safeUrl(body.url ?? "");
  if (!url) return Response.json({ error: "invalid_url" }, { status: 400 });
  const requestHeaders: Record<string, string> = { "content-type": "application/json" };
  if (process.env.FIRECRAWL_API_KEY) requestHeaders.authorization = `Bearer ${process.env.FIRECRAWL_API_KEY}`;
  const response = await fetch("https://api.firecrawl.dev/v2/scrape", {
    method: "POST",
    headers: requestHeaders,
    body: JSON.stringify({ url, formats: ["markdown"], onlyMainContent: true }),
  });
  if (!response.ok) return Response.json({ error: "scrape_failed", status: response.status }, { status: 502 });
  const result = await response.json();
  const markdown = findString(result, ["markdown", "content"]).slice(0, 24000);
  const title = findString(result, ["title"]) || body.title || "未命名内容";
  const firstLine = markdown.split("\n").map((x: string) => x.replace(/^#+\s*/, "").trim()).find((x: string) => x.length > 12) ?? title;
  const hook = firstLine.slice(0, 160);
  const source = `${title} ${hook}`;
  const structure = /[？?]|为什么|如何|怎么/.test(source)
    ? "问题切入 → 解释原因 → 给出行动或结论"
    : /\d/.test(source)
      ? "具体结果／数字 → 展开过程 → 总结可复制经验"
      : "强观点或情绪 → 真实细节 → 价值升华";
  return Response.json({
    title,
    hook,
    structure,
    lesson: `保留“${structure}”的结构，但替换成你亲身经历过的场景、细节和判断。`,
  });
}
