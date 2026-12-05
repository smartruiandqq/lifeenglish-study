import { EdgeTTS } from "@andresaya/edge-tts";

// edge-tts 走 WebSocket，需要 Node runtime
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VOICE = "en-US-AriaNeural"; // 清晰的美式女声，适合儿童英语
const audioCache = new Map<string, Uint8Array>();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const purpose = body.purpose === "sentence" ? "sentence" : "word";
    if (!text) return Response.json({ error: "缺少要朗读的内容" }, { status: 400 });
    const maxLength = purpose === "sentence" ? 5000 : 300;
    if (text.length > maxLength) return Response.json({ error: `内容太长，一次最多 ${maxLength} 字` }, { status: 400 });

    const cacheKey = `${purpose}:${text}`;
    let audio = audioCache.get(cacheKey);
    if (!audio) {
      const tts = new EdgeTTS();
      const result = await tts.generate(text, VOICE, { rate: "-12%" }); // 稍慢，方便小孩听清
      audio = result.audio;
      if (audioCache.size > 300) audioCache.clear();
      audioCache.set(cacheKey, audio);
    }

    return new Response(Buffer.from(audio), {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-TTS-Provider": "edge",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "语音生成失败";
    return Response.json({ error: message }, { status: 500 });
  }
}
