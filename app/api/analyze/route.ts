import { env } from "cloudflare:workers";
import { headers } from "next/headers";

async function owner() {
  const h = await headers();
  const email = h.get("oai-authenticated-user-email");
  const host = h.get("host") ?? "";
  if (email) return email;
  if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) return "__local_preview__";
  return null;
}

function cleanJson(text: string) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1] ?? text;
  const start = fenced.indexOf("{");
  const end = fenced.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("invalid_ai_response");
  return JSON.parse(fenced.slice(start, end + 1));
}

export async function POST(request: Request) {
  if (!(await owner())) return Response.json({ error: "signin_required" }, { status: 401 });
  const apiKey = (env as unknown as { DEEPSEEK_API_KEY?: string }).DEEPSEEK_API_KEY;
  const model = (env as unknown as { DEEPSEEK_MODEL?: string }).DEEPSEEK_MODEL ?? "deepseek-v4-flash";
  if (!apiKey) return Response.json({ error: "ai_not_configured" }, { status: 503 });

  const body = await request.json() as { title?: string; platform?: string; sourceText?: string; hook?: string; structure?: string };
  const material = [body.title, body.sourceText, body.hook, body.structure].filter(Boolean).join("\n\n").slice(0, 30000);
  if (material.trim().length < 8) return Response.json({ error: "material_too_short" }, { status: 400 });

  const prompt = `你是中文短视频与小红书内容策略师。请分析下面的爆款参考素材，不照搬原作。
创作者偏好：喜欢读书、写手帐、保持运动、尝试新事物，也经营工作账号和个人自媒体。
平台：${body.platform ?? "未知"}
素材：
${material}

只返回一个合法 JSON 对象，不要 Markdown，字段必须如下：
{"score":0到100的整数,"hook":"前三秒/首屏钩子分析","audience":"目标人群与核心痛点","reasons":["爆款原因1","爆款原因2","爆款原因3"],"structure":"内容结构与节奏","angles":["适合该创作者的原创选题1","原创选题2","原创选题3"],"advice":"如何借鉴但避免同质化"}
每项要具体、简洁、可执行。`;

  const response = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: "你只输出严格 JSON，不添加解释或代码围栏。" },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.6,
      max_tokens: 1800,
    }),
  });
  const data = await response.json() as { choices?: { message?: { content?: string } }[]; error?: { message?: string } };
  if (!response.ok) return Response.json({ error: "provider_error", detail: data.error?.message }, { status: 502 });
  try {
    const result = cleanJson(data.choices?.[0]?.message?.content ?? "");
    return Response.json({
      score: Math.max(0, Math.min(100, Number(result.score) || 0)),
      hook: String(result.hook ?? ""),
      audience: String(result.audience ?? ""),
      reasons: Array.isArray(result.reasons) ? result.reasons.slice(0, 5).map(String) : [],
      structure: String(result.structure ?? ""),
      angles: Array.isArray(result.angles) ? result.angles.slice(0, 5).map(String) : [],
      advice: String(result.advice ?? ""),
    });
  } catch {
    return Response.json({ error: "invalid_ai_response" }, { status: 502 });
  }
}
