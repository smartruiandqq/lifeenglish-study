export type AiPurpose = "text" | "vision";

export type AiProviderPreset = {
  name: string;
  apiUrl: string;
  model: string;
  visionModel: string;
  imageBase64Prefix: boolean;
};

/**
 * OpenAI 兼容接口预设。模型版本变化时只需维护这里，业务代码无需调整。
 * 火山方舟账号若要求使用推理接入点，将 AI_MODEL / AI_VISION_MODEL 覆盖为 ep-xxx。
 */
export const AI_PROVIDER_PRESETS = {
  bailian: {
    name: "阿里云百炼",
    apiUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    model: "qwen3-vl-plus",
    visionModel: "qwen3-vl-plus",
    imageBase64Prefix: true,
  },
  volcengine: {
    name: "火山方舟",
    apiUrl: "https://ark.cn-beijing.volces.com/api/v3",
    // 火山方舟通常用推理接入点 ID 调用；具体 ID 在 .env 的 AI_MODEL / AI_VISION_MODEL 覆盖。
    // 这里保留一个当前在售的通用模型名作为兜底，实际以 .env 覆盖为准。
    model: "doubao-seed-2-1-lite-260915",
    visionModel: "doubao-seed-2-1-lite-260915",
    imageBase64Prefix: true,
  },
  zhipu: {
    name: "智谱 BigModel",
    apiUrl: "https://open.bigmodel.cn/api/paas/v4",
    model: "glm-4.6v-flash",
    visionModel: "glm-4.6v-flash",
    imageBase64Prefix: true,
  },
  deepseek: {
    name: "DeepSeek",
    apiUrl: "https://api.deepseek.com",
    model: "deepseek-flash",
    visionModel: "deepseek-flash",
    imageBase64Prefix: true,
  },
  kimi: {
    name: "Kimi",
    apiUrl: "https://api.moonshot.cn/v1",
    model: "kimi-k2.6",
    visionModel: "kimi-k2.6",
    imageBase64Prefix: true,
  },
  minimax: {
    name: "MiniMax",
    apiUrl: "https://api.minimaxi.com/v1",
    model: "MiniMax-M3",
    visionModel: "MiniMax-M3",
    imageBase64Prefix: true,
  },
  openai: {
    name: "OpenAI",
    apiUrl: "https://api.openai.com/v1",
    model: "gpt-5-mini",
    visionModel: "gpt-5-mini",
    imageBase64Prefix: true,
  },
  gemini: {
    name: "Google Gemini",
    apiUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-3-flash-preview",
    visionModel: "gemini-3-flash-preview",
    imageBase64Prefix: true,
  },
  xai: {
    name: "xAI Grok",
    apiUrl: "https://api.x.ai/v1",
    model: "grok-4-fast",
    visionModel: "grok-4-fast",
    imageBase64Prefix: true,
  },
  mistral: {
    name: "Mistral AI",
    apiUrl: "https://api.mistral.ai/v1",
    model: "mistral-small-latest",
    visionModel: "pixtral-large-latest",
    imageBase64Prefix: true,
  },
} satisfies Record<string, AiProviderPreset>;

export type AiProviderId = keyof typeof AI_PROVIDER_PRESETS;

export type AiRuntimeConfig = {
  apiUrl: string;
  apiKey: string;
  textModel: string;
  visionModel: string;
  providerName: string;
  imageBase64Prefix: boolean;
};

/**
 * 模型配置的唯一读取入口。
 *
 * 当前从服务端环境变量读取；以后增加管理界面时，只需把这里替换成数据库或
 * 加密配置存储，模型调用层和前端业务接口都不需要改。
 */
export function getAiRuntimeConfig(): AiRuntimeConfig {
  const requestedProvider = (process.env.AI_PROVIDER || "zhipu").trim().toLowerCase();
  const preset = AI_PROVIDER_PRESETS[requestedProvider as AiProviderId];
  const apiUrlOverride = (process.env.AI_API_URL || process.env.AI_BASE_URL || "").trim();
  const modelOverride = (process.env.AI_MODEL || process.env.AI_TEXT_MODEL || "").trim();
  const visionModelOverride = (process.env.AI_VISION_MODEL || "").trim();
  const prefixOverride = process.env.AI_IMAGE_BASE64_PREFIX?.trim();

  return {
    // AI_BASE_URL 仅用于兼容已经存在的本地配置，新的配置统一使用 AI_API_URL。
    apiUrl: (apiUrlOverride || preset?.apiUrl || "").replace(/\/$/, ""),
    apiKey: process.env.AI_API_KEY || "",
    textModel: modelOverride || preset?.model || "",
    visionModel: visionModelOverride || preset?.visionModel || modelOverride || preset?.model || "",
    providerName: process.env.AI_PROVIDER_NAME?.trim() || preset?.name || "自定义模型服务",
    imageBase64Prefix: prefixOverride ? prefixOverride !== "false" : preset?.imageBase64Prefix ?? true,
  };
}

export function getModelForPurpose(config: AiRuntimeConfig, purpose: AiPurpose) {
  return purpose === "text" ? config.textModel : config.visionModel;
}

export function getChatCompletionsUrl(apiUrl: string) {
  return apiUrl.endsWith("/chat/completions") ? apiUrl : `${apiUrl}/chat/completions`;
}
