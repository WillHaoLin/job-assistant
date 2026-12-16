# 求職助手 Job Assistant

貼上職缺描述與履歷，AI 分析匹配亮點、技能缺口、履歷修改建議，並草擬求職信。

這是 AI 應用開發作品集的主作品，目標是在 3 個月內完成並開始投遞相關職缺。

**線上 Demo**：https://job-assistant.l3336669992002.workers.dev

## 技術棧

- 前端：React + Vite + TypeScript
- 後端：Cloudflare Workers（Hono）— 作為 API 代理，LLM API 金鑰只存在後端，不暴露在前端
- 部署：Cloudflare（Worker 同時提供前端靜態檔案與 `/api` 路由）

## 目前狀態

已部署到 Cloudflare Workers，介面可輸入職缺與履歷並顯示結構化結果；後端 `/api/analyze` 已串接真實 LLM API（OpenAI 相容介面，供應商與模型由環境變數設定），要求模型回傳結構化 JSON 並在後端驗證格式。正式環境需設定 `LLM_API_KEY` secret 才能啟用真實分析，未設定時回傳明確錯誤；本機設定 `LLM_MOCK=1` 可用範例資料展示介面。

## 本機開發

```bash
npm install

# 終端機 1：啟動 Worker（http://localhost:8787）
npm run dev:worker

# 終端機 2：啟動前端（http://localhost:5173，/api 自動代理到 Worker）
npm run dev
```

將 `.dev.vars.example` 複製為 `.dev.vars`，填入 `LLM_API_KEY`、`LLM_BASE_URL` 與 `LLM_MODEL`（此檔案已被 gitignore，不要提交，也不要把金鑰貼到聊天或程式碼裡）。

## 部署

```bash
npx wrangler secret put LLM_API_KEY   # 設定正式環境金鑰
npm run deploy
```

## 規劃

- 第一版：貼上文字 → 匹配亮點／技能缺口／履歷建議／求職信草稿（不儲存履歷內容）
- 第二版：分析紀錄保存（Cloudflare D1）、履歷檔案上傳解析、完善錯誤處理
