import { analyzePhoto } from "@/lib/ai";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const image = form.get("image");
    if (!(image instanceof File)) return Response.json({ error: "请选择一张照片" }, { status: 400 });
    if (!image.type.startsWith("image/")) return Response.json({ error: "这个文件不是图片" }, { status: 400 });
    if (image.size > 5 * 1024 * 1024) return Response.json({ error: "图片不能超过 5MB" }, { status: 400 });
    const bytes = Buffer.from(await image.arrayBuffer());
    return Response.json({ items: await analyzePhoto(bytes, image.type || "image/jpeg") });
  } catch (error) {
    const message = error instanceof Error ? error.message : "识别失败，请重试";
    return Response.json({ error: message }, { status: 500 });
  }
}
