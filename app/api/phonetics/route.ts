import { addPhonetics } from "@/lib/ai";
import type { EnglishItem } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const items: EnglishItem[] = Array.isArray(body.items)
      ? body.items.filter((item: unknown): item is EnglishItem => Boolean(item) && typeof item === "object" && typeof (item as EnglishItem).en === "string" && typeof (item as EnglishItem).zh === "string").slice(0, 30)
      : [];
    if (!items.length) return Response.json({ error: "没有需要补充音标的单词" }, { status: 400 });
    return Response.json({ items: await addPhonetics(items) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "音标生成失败，请重试";
    return Response.json({ error: message }, { status: 500 });
  }
}
