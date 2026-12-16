import { Hono} from 'hono';
import type { AnalyzeRequest, AnalyzeResult} from '../src/types';

type Env = {
// Secrets: set via.dev.vars locally, or `wrangler secret put LLM_API_KEY`
// in production. The key lives only here on the backend — never in
// frontend code or in chat.
LLM_API_KEY?: string;
// Any OpenAI-compatible chat completions endpoint works, e.g.
// OpenAI: https://api.openai.com/v1
// Gemini: https://generativelanguage.googleapis.com/v1beta/openai
LLM_BASE_URL?: string;
LLM_MODEL?: string;
// Set to "1" to return sample data without calling a real model (demo mode).
LLM_MOCK?: string;
};

const app = new Hono<{ Bindings: Env}>();

app.get('/api/health', (c) => c.json({ ok: true}));

const SYSTEM_PROMPT = `你是一位求職顧問。使用者會提供一份職缺描述和一份履歷。
請分析兩者的匹配程度，並「只」回傳一個 JSON 物件，不要加任何其他文字或 Markdown 標記。格式如下：
{
"highlights": ["匹配亮點，3-5 點"],
"gaps": ["技能缺口：職缺要求但履歷未提及之處，2-4 點"],
"suggestions": ["履歷修改建議：針對此職缺該強調或補寫的內容，3-5 點"],
"coverLetter": "一封可直接修改使用的求職信草稿，繁體中文，約 200-300 字"
}
規則：
- 全部使用繁體中文。
- 只能根據履歷實際寫到的內容分析，不要捏造使用者沒有的經驗或技能。
- 建議要具體、可執行，避免空泛的套話。`;

function mockResult(): AnalyzeResult {
return {
highlights: ['（範例）你的專案經驗與職缺要求的技術方向相符。'],
gaps: ['（範例）職缺提到的某項工具，履歷中尚未提及。'],
suggestions: ['（範例）在履歷中補上專案成果與量化數字。'],
coverLetter:
'（範例草稿）您好，我對這個職缺很有興趣。我的背景與貴公司需要的技能相符，期待有機會進一步面談。謝謝。',
};
}

function parseResult(text: string): AnalyzeResult | null {
const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
try {
const data = JSON.parse(cleaned) as Partial<AnalyzeResult>;
const toList = (v: unknown): string[] =>
Array.isArray(v)? v.filter((x): x is string => typeof x === 'string'): [];
const result: AnalyzeResult = {
highlights: toList(data.highlights),
gaps: toList(data.gaps),
suggestions: toList(data.suggestions),
coverLetter: typeof data.coverLetter === 'string'? data.coverLetter: '',
};
if (!result.highlights.length &&!result.coverLetter) return null;
return result;
} catch {
return null;
}
}

app.post('/api/analyze', async (c) => {
const body = await c.req.json<AnalyzeRequest>().catch(() => null);
if (!body?.jobDescription?.trim() ||!body?.resume?.trim()) {
return c.json({ error: '請同時提供職缺描述與履歷內容。'}, 400);
}

if (c.env.LLM_MOCK === '1') {
return c.json(mockResult());
}

if (!c.env.LLM_API_KEY) {
return c.json(
{ error: '尚未設定 LLM API 金鑰。請在本機.dev.vars 或 Cloudflare secret 中設定 LLM_API_KEY。'},
503,
);
}

const baseUrl = (c.env.LLM_BASE_URL?? 'https://generativelanguage.googleapis.com/v1beta/openai').replace(/\/$/, '');
const model = c.env.LLM_MODEL?? 'gemini-3.5-flash-lite';

let response: Response;
try {
response = await fetch(`${baseUrl}/chat/completions`, {
method: 'POST',
headers: {
'Content-Type': 'application/json',
Authorization: `Bearer ${c.env.LLM_API_KEY}`,
},
body: JSON.stringify({
model,
temperature: 0.3,
messages: [
{ role: 'system', content: SYSTEM_PROMPT},
{
role: 'user',
content: `【職缺描述】\n${body.jobDescription}\n\n【履歷】\n${body.resume}`,
},
],
}),
});
} catch {
return c.json({ error: '無法連線到 LLM 服務，請稍後再試。'}, 502);
}

if (!response.ok) {
// Do not forward the provider's raw error (may contain account details).
return c.json(
{ error: `LLM 服務回傳錯誤（${response.status}），請確認金鑰、模型名稱與額度。`},
502,
);
}

const data = (await response.json().catch(() => null)) as {
choices?: { message?: { content?: string}}[];
} | null;
const content = data?.choices?.[0]?.message?.content?? '';
const result = parseResult(content);
if (!result) {
return c.json({ error: 'LLM 回傳的格式無法解析，請再試一次。'}, 502);
}

return c.json(result);
});

export default app;
