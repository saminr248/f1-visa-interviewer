export const DEFAULT_CHAT_MODEL = "gpt-4o-mini";

export const titleModel = {
  id: "gpt-4o-mini",
  name: "GPT-4o mini",
  provider: "openai",
  description: "Fast model for title generation",
};

export type ModelCapabilities = {
  tools: boolean;
  vision: boolean;
  reasoning: boolean;
};

export type ChatModel = {
  id: string;
  name: string;
  provider: string;
  description: string;
  gatewayOrder?: string[];
  reasoningEffort?: "none" | "minimal" | "low" | "medium" | "high";
};

export const chatModels: ChatModel[] = [
  {
    id: "gpt-4o-mini",
    name: "GPT-4o mini",
    provider: "openai",
    description: "Fast and cheap. Default for the interviewer.",
  },
  {
    id: "gpt-4o",
    name: "GPT-4o",
    provider: "openai",
    description: "Smarter. Use when you want more nuanced probing.",
  },
];

const STATIC_CAPABILITIES: Record<string, ModelCapabilities> = {
  "gpt-4o-mini": { tools: true, vision: true, reasoning: false },
  "gpt-4o": { tools: true, vision: true, reasoning: false },
};

export function getCapabilities(): Record<string, ModelCapabilities> {
  return STATIC_CAPABILITIES;
}

export const isDemo = process.env.IS_DEMO === "1";

export type GatewayModelWithCapabilities = ChatModel & {
  capabilities: ModelCapabilities;
};

export function getActiveModels(): ChatModel[] {
  return chatModels;
}

export const allowedModelIds = new Set(chatModels.map((m) => m.id));

export const modelsByProvider = chatModels.reduce(
  (acc, model) => {
    if (!acc[model.provider]) {
      acc[model.provider] = [];
    }
    acc[model.provider].push(model);
    return acc;
  },
  {} as Record<string, ChatModel[]>
);
