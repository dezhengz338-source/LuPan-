# 律盘（LuPan）AI 法律助手

本项目使用 DeepSeek API 提供中国法律问答、案件分析、证据整理和文书起草功能。

## 本地运行

前置要求：Node.js

1. 安装依赖：

   ```bash
   npm install
   ```

2. 复制 `.env.example` 为 `.env.local`，填写你的 DeepSeek API 密钥：

   ```env
   DEEPSEEK_API_KEY=你的密钥
   DEEPSEEK_MODEL=deepseek-v4-pro
   ```

3. 启动：

   ```bash
   npm run dev
   ```

4. 浏览器访问 `http://localhost:3000`。

API 密钥只由本地 Vite 服务读取，不会打包到浏览器代码中。

## Word 文档

支持上传最大 10MB 的 `.docx` 文件。文档文字由浏览器在本机提取，再交给 DeepSeek 分析。旧版 `.doc`、图片扫描件和 PDF 暂不支持，请先转换为 `.docx` 或复制其中的文字。
