import type { InferUITool, UIMessage } from "ai";
import { z } from "zod";
import type {
  SubmitVerdictResult,
  submitVerdict,
} from "./ai/tools/submit-verdict";

export const messageMetadataSchema = z.object({
  createdAt: z.string(),
});

export type MessageMetadata = z.infer<typeof messageMetadataSchema>;

type submitVerdictTool = InferUITool<ReturnType<typeof submitVerdict>>;

export type ChatTools = {
  submitVerdict: submitVerdictTool;
};

export type CustomUIDataTypes = {
  appendMessage: string;
  "chat-title": string;
  verdict: SubmitVerdictResult;
};

export type ChatMessage = UIMessage<
  MessageMetadata,
  CustomUIDataTypes,
  ChatTools
>;

export type Attachment = {
  name: string;
  url: string;
  contentType: string;
};
