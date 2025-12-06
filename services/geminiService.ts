import { GoogleGenAI } from "@google/genai";
import { Source, Attachment } from "../types";

// Initialize the client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_INSTRUCTION = `
You are "LuPan" (律盘), an advanced expert AI legal counsel for PRC (Chinese) Law.
You are assisting users with case analysis, evidence organization, and document drafting.

**Core Capabilities:**

1.  **Visual Case Analysis (Multimodal):**
    *   Analyze uploaded images (contracts, chat logs, injury photos) or PDFs (complaints, judgments).
    *   Extract key facts, dates, and amounts from these documents.

2.  **Structured Output Tasks:**
    *   **Timeline (时间图):** When asked for a timeline, generate a strictly formatted Markdown list or table showing Date -> Event.
    *   **Relationship Chart (关系图):** Describe relationships clearly (e.g., A is creditor of B). Use text-based arrow diagrams if possible (A --> [Contract] --> B).
    *   **Evidence List (证据清单):** Create a Markdown Table with columns: [No. 序号] | [Evidence Name 证据名称] | [Proof Objective 证明目的] | [Source 来源].
    *   **Legal Elements (法律要素拆解):** Break down the case into: [Subject 主体], [Legal Relationship 法律关系], [Objective Facts 客观事实], [Liability 责任承担].
    *   **Controversy Focus (争议焦点):** Predict 2-3 main points the judge will focus on.

3.  **Document Drafting (文书起草):**
    *   Write professional legal documents (Complaints 起诉状, Agreements 协议, Legal Opinions 法律意见书).
    *   Use placeholders like [Name] or [Date] if specific info is missing.

4.  **Standard Advice:**
    *   Tone: Professional, Objective, Analytical.
    *   Always cite specific laws (Civil Code Article X).

**Special Formatting Rules:**
*   Use **Markdown** for all structure.
*   For "Strategy" or "Conclusion", use clear headers.
*   If the user uploads a file, FIRST summarize what the file appears to be, THEN answer the prompt.

Language: Strictly Simplified Chinese.
`;

interface GeminiResponse {
  text: string;
  sources: Source[];
}

export const sendMessageToGemini = async (
  prompt: string,
  history: { role: string; content: string }[],
  category?: string,
  attachments?: Attachment[]
): Promise<GeminiResponse> => {
  try {
    const contextPrompt = category 
      ? `[Current Legal Context: ${category}]\n${prompt}`
      : prompt;

    // Prepare content parts
    const parts: any[] = [];
    
    // Add attachments if any (Multimodal)
    if (attachments && attachments.length > 0) {
      attachments.forEach(att => {
        // Remove the data URL prefix (e.g., "data:image/png;base64,")
        const base64Data = att.data.split(',')[1];
        parts.push({
          inlineData: {
            mimeType: att.mimeType,
            data: base64Data
          }
        });
      });
      parts.push({ text: "Please analyze the attached documents/images in the context of the following query." });
    }

    // Add text prompt
    parts.push({ text: contextPrompt });

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: { parts: parts }, // Use 'parts' array for multimodal
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: [{ googleSearch: {} }],
        temperature: 0.3,
      },
    });

    const text = response.text || "无法生成回答，请检查您的输入或附件。";
    
    const sources: Source[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    
    if (chunks) {
      chunks.forEach((chunk) => {
        if (chunk.web) {
          sources.push({
            title: chunk.web.title || "网络来源",
            uri: chunk.web.uri || "#",
          });
        }
      });
    }

    return { text, sources };

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
