import path from "path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv, type Plugin, type ViteDevServer, type PreviewServer } from "vite";
import react from "@vitejs/plugin-react";
import type { IncomingMessage, ServerResponse } from "node:http";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

const sendJson = (response: ServerResponse, status: number, payload: unknown) => {
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.end(JSON.stringify(payload));
};

const readJsonBody = async (request: IncomingMessage) => {
  const chunks: Buffer[] = [];
  let size = 0;

  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 1024 * 1024) {
      throw new Error("请求内容过大。");
    }
    chunks.push(buffer);
  }

  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
};

const registerDeepSeekRoute = (
  server: ViteDevServer | PreviewServer,
  apiKey: string,
  model: string,
  baseUrl: string
) => {
  server.middlewares.use("/api/deepseek/chat", async (request, response) => {
    if (request.method !== "POST") {
      sendJson(response, 405, { error: "仅支持 POST 请求。" });
      return;
    }

    if (!apiKey) {
      sendJson(response, 500, {
        error: "尚未配置 DEEPSEEK_API_KEY，请填写项目根目录下的 .env.local。",
      });
      return;
    }

    try {
      const body = await readJsonBody(request);
      if (!Array.isArray(body.messages) || body.messages.length === 0) {
        sendJson(response, 400, { error: "对话内容不能为空。" });
        return;
      }

      const deepSeekResponse = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: body.messages,
          thinking: { type: "enabled" },
          reasoning_effort: "high",
          temperature: 0.3,
          stream: false,
        }),
      });

      const responseText = await deepSeekResponse.text();
      if (!deepSeekResponse.ok) {
        console.error("DeepSeek API error:", deepSeekResponse.status, responseText);
        sendJson(response, 502, {
          error: `DeepSeek API 返回错误（${deepSeekResponse.status}），请检查密钥、余额和模型配置。`,
        });
        return;
      }

      response.statusCode = 200;
      response.setHeader("Content-Type", "application/json; charset=utf-8");
      response.end(responseText);
    } catch (error) {
      console.error("DeepSeek proxy error:", error);
      sendJson(response, 500, { error: "本地 DeepSeek 代理请求失败。" });
    }
  });
};

const deepSeekApiPlugin = (
  apiKey: string,
  model: string,
  baseUrl: string
): Plugin => ({
  name: "deepseek-local-api",
  configureServer(server) {
    registerDeepSeekRoute(server, apiKey, model, baseUrl);
  },
  configurePreviewServer(server) {
    registerDeepSeekRoute(server, apiKey, model, baseUrl);
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const apiKey = env.DEEPSEEK_API_KEY || "";
  const model = env.DEEPSEEK_MODEL || "deepseek-v4-pro";
  const baseUrl = (env.DEEPSEEK_BASE_URL || "https://api.deepseek.com").replace(/\/$/, "");

  return {
    server: {
      port: 3000,
      host: "0.0.0.0",
    },
    plugins: [react(), deepSeekApiPlugin(apiKey, model, baseUrl)],
    resolve: {
      alias: {
        "@": rootDir,
      },
    },
  };
});
