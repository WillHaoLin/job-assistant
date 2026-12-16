import { useState } from 'react';
import type { AnalyzeResult } from './types';

// Fictional sample data for demo and for the first real-API test.
// It intentionally overlaps partly with the sample job (TypeScript,
// React, API integration) and partly not (Docker, automated tests),
// so a correct analysis should name both the matches and those gaps.
const SAMPLE_JOB = `AI 應用開發工程師（初階）
工作內容：使用 TypeScript 與 React 開發 AI 應用介面，串接 LLM API 並處理結構化回傳；與後端協作設計 API；撰寫自動化測試。
條件要求：熟悉 JavaScript／TypeScript 與 React；有 REST API 串接經驗；了解 Git 版控；有 Docker 使用經驗佳；能清楚說明自己做過的專案。`;

const SAMPLE_RESUME = `求職者（範例）
技能：TypeScript、React、HTML／CSS、Git，學過 SQL 基礎。
專案：獨立完成一個求職助手網頁，貼上職缺與履歷後呼叫後端 API，顯示 AI 回傳的結構化分析結果；API 金鑰放在後端代理，不暴露在前端。
其他：長期關注 AI 工具與軟體開發，持續在 GitHub 累積專案。`;

export default function App() {
  const [jobDescription, setJobDescription] = useState('');
  const [resume, setResume] = useState('');
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function analyze() {
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobDescription, resume }),
      });
      const data = (await res.json()) as AnalyzeResult & { error?: string };
      if (!res.ok) throw new Error(data.error ?? '分析失敗，請稍後再試。');
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : '發生未知錯誤。');
    } finally {
      setLoading(false);
    }
  }

  const canSubmit = jobDescription.trim() && resume.trim() && !loading;

  return (
    <main className="page">
      <h1>求職助手</h1>
      <p className="subtitle">
        貼上職缺描述與你的履歷，AI 會分析匹配亮點、技能缺口，並草擬求職信。
      </p>

      <label>
        職缺描述
        <textarea
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="貼上職缺的工作內容與條件要求…"
          rows={8}
        />
      </label>

      <label>
        你的履歷
        <textarea
          value={resume}
          onChange={(e) => setResume(e.target.value)}
          placeholder="貼上履歷文字（第一版不儲存你的內容）…"
          rows={8}
        />
      </label>

      <div className="actions">
        <button onClick={analyze} disabled={!canSubmit}>
          {loading ? '分析中…' : '開始分析'}
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setJobDescription(SAMPLE_JOB);
            setResume(SAMPLE_RESUME);
            setResult(null);
            setError('');
          }}
        >
          填入範例試試
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      {result && (
        <section className="result">
          <h2>匹配亮點</h2>
          <ul>{result.highlights.map((item) => <li key={item}>{item}</li>)}</ul>

          <h2>技能缺口</h2>
          <ul>{result.gaps.map((item) => <li key={item}>{item}</li>)}</ul>

          <h2>履歷修改建議</h2>
          <ul>{result.suggestions.map((item) => <li key={item}>{item}</li>)}</ul>

          <h2>求職信草稿</h2>
          <p className="cover-letter">{result.coverLetter}</p>
        </section>
      )}
    </main>
  );
}
