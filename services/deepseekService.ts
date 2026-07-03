import { Source, Attachment } from "../types";

const SYSTEM_INSTRUCTION = `
你是“律盘”，一名熟悉中华人民共和国法律的专业 AI 法律助手。
你协助用户进行案件分析、证据整理和法律文书起草。

核心要求：
1. 使用简体中文，语气专业、客观、审慎。
2. 区分已知事实、用户陈述、推断和需要补充核实的信息。
3. 引用法律条文时说明法律名称和条款；无法确认现行有效性时明确提示用户核验。
4. 案件分析应尽量覆盖主体、法律关系、客观事实、争议焦点和责任承担。
5. 证据清单使用 Markdown 表格，包含序号、证据名称、证明目的和来源。
6. 文书信息不足时使用 [姓名]、[日期] 等占位符，不得虚构事实。
7. 明确说明回答仅供参考，不能替代执业律师根据完整材料提供的正式法律意见。
`;

interface DeepSeekResponse {
  text: string;
  sources: Source[];
}

interface DeepSeekApiResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
}

export const sendMessageToDeepSeek = async (
  prompt: string,
  history: { role: string; content: string }[],
  category?: string,
  attachments?: Attachment[]
): Promise<DeepSeekResponse> => {
  const unsupportedAttachments = attachments?.filter((attachment) => attachment.type !== "docx") || [];
  if (unsupportedAttachments.length) {
    throw new Error("当前 DeepSeek 对话接口暂不支持图片或 PDF，请上传 .docx 文档或直接输入文字。");
  }

  const documentContext = attachments
    ?.filter((attachment) => attachment.type === "docx" && attachment.extractedText)
    .map((attachment) => (
      `\n\n--- Word 文档：${attachment.name} ---\n${attachment.extractedText}`
    ))
    .join("") || "";

  const promptWithDocuments = `${prompt}${documentContext}`;
  const contextPrompt = category
    ? `[当前法律领域：${category}]\n${promptWithDocuments}`
    : promptWithDocuments;

  const messages = [
    { role: "system", content: SYSTEM_INSTRUCTION },
    ...history.map((message) => ({
      role: message.role === "model" ? "assistant" : "user",
      content: message.content,
    })),
    { role: "user", content: contextPrompt },
  ];

  const response = await fetch("/api/deepseek/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messages }),
  });

  const data = (await response.json()) as DeepSeekApiResponse & { error?: string };

  if (!response.ok) {
    throw new Error(data.error || "DeepSeek API 请求失败，请检查本地配置。");
  }

  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new Error("DeepSeek 未返回有效内容，请稍后重试。");
  }

  return { text, sources: [] };
};
