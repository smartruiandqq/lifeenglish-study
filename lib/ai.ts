import type { EnglishItem } from "./types";
import { getAiRuntimeConfig, getChatCompletionsUrl, getModelForPurpose, type AiPurpose } from "./ai-config";

type ChatMessage = { role: "system" | "user"; content: string | unknown[] };

function extractJson(content: string): unknown {
  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  const candidate = fenced || content.slice(content.indexOf("["), content.lastIndexOf("]") + 1);
  return JSON.parse(candidate);
}

function validateItems(value: unknown): EnglishItem[] {
  const raw = Array.isArray(value) ? value : (value as { items?: unknown })?.items;
  if (!Array.isArray(raw)) throw new Error("模型没有返回词汇列表");
  const items = raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => ({
      zh: String(item.zh || "").trim(),
      en: String(item.en || "").trim(),
      phonetic: String(item.phonetic || "").trim() || undefined,
    }))
    .filter((item) => item.zh && item.en)
    .slice(0, 30);
  if (!items.length) throw new Error("没有识别到合适的内容");
  return items;
}

async function chat(messages: ChatMessage[], purpose: AiPurpose): Promise<EnglishItem[]> {
  const config = getAiRuntimeConfig();
  const model = getModelForPurpose(config, purpose);
  if (!config.apiKey) throw new Error("服务还没有配置 AI_API_KEY");
  if (!config.apiUrl) throw new Error("服务还没有配置 AI_API_URL");
  if (!model) throw new Error(`还没有配置 ${purpose === "vision" ? "AI_VISION_MODEL" : "AI_MODEL"}`);
  const waits = [0, 1_200, 2_500];

  for (let attempt = 0; attempt < waits.length; attempt++) {
    if (waits[attempt]) await new Promise((resolve) => setTimeout(resolve, waits[attempt]));

    const response = await fetch(getChatCompletionsUrl(config.apiUrl), {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages, temperature: 0.1, response_format: { type: "json_object" } }),
      signal: AbortSignal.timeout(60_000),
    });
    const data = await response.json().catch(() => null);

    if (response.ok) {
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content !== "string") throw new Error("模型返回格式不正确");
      return validateItems(extractJson(content));
    }

    const providerCode = String(data?.error?.code || "");
    const providerMessage = String(data?.error?.message || "");
    const overloaded = response.status === 429 && (providerCode === "1305" || providerMessage.includes("访问量过大"));
    if (overloaded && attempt < waits.length - 1) continue;
    if (overloaded) throw new Error("现在问问题的人有点多，请过一会儿再试");
    if (response.status === 429) throw new Error("今天的免费额度可能用完了，请稍后再试或更换模型");
    if (response.status === 401 || response.status === 403) throw new Error(`${config.providerName}密钥无效，请检查 AI_API_KEY`);
    throw new Error(providerMessage || `模型服务暂时不可用（${response.status}）`);
  }

  throw new Error("模型服务暂时不可用");
}

export async function translate(text: string) {
  return chat(
    [
      {
        role: "system",
        content: "你是三年级孩子的生活英语老师。把输入按语义拆分并翻译成自然、简单的英语。换行、空格、逗号、顿号、分号或句号都可能是分隔符，但要结合语义判断：词语列表逐项返回，完整句子不能按句中空格或标点拆散。每项提供标准英语 IPA 音标，句子提供自然连读的 IPA。只返回 JSON：{\"items\":[{\"zh\":\"中文\",\"en\":\"English\",\"phonetic\":\"/IPA/\"}]}，保持原顺序。",
      },
      { role: "user", content: text },
    ],
    "text",
  );
}

export async function addPhonetics(items: EnglishItem[]) {
  return chat(
    [
      {
        role: "system",
        content: "你是英语词典助手。为每一项补充标准英语 IPA 音标。必须原样保留输入中的 zh 和 en，不翻译、不改写、不增删、不调整顺序。只返回 JSON：{\"items\":[{\"zh\":\"原中文\",\"en\":\"原英文\",\"phonetic\":\"/IPA/\"}]}。",
      },
      { role: "user", content: JSON.stringify({ items }) },
    ],
    "text",
  );
}

export async function analyzePhoto(bytes: Buffer, mimeType: string) {
  const config = getAiRuntimeConfig();
  const base64 = bytes.toString("base64");
  const imageUrl = config.imageBase64Prefix ? `data:${mimeType};base64,${base64}` : base64;
  return chat(
    [
      {
        role: "system",
        content: "你是三年级孩子的生活英语老师。识别图片中有把握的常见物品，同类物品只列一次。使用适合初学者的常用英文，并提供标准英语 IPA 音标。只返回 JSON：{\"items\":[{\"zh\":\"中文名\",\"en\":\"English name\",\"phonetic\":\"/IPA/\"}]}。不要猜测模糊物品。",
      },
      { role: "user", content: [{ type: "text", text: "这张图片里有哪些常见物品？" }, { type: "image_url", image_url: { url: imageUrl } }] },
    ],
    "vision",
  );
}
