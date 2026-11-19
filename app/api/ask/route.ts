import { translate } from "@/lib/ai";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text) return Response.json({ error: "先写下你想问的内容吧" }, { status: 400 });
    if (text.length > 500) return Response.json({ error: "一次最多输入 500 个字" }, { status: 400 });
    return Response.json({ items: await translate(text) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "翻译失败，请重试";
    return Response.json({ error: message }, { status: 500 });
  }
}
