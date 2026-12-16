// Shared shapes between the frontend and the Worker API.

export interface AnalyzeRequest {
  jobDescription: string;
  resume: string;
}

export interface AnalyzeResult {
  /** 匹配亮點：履歷經驗與職缺要求對得上的地方 */
  highlights: string[];
  /** 技能缺口：職缺要求但履歷未提及的部分 */
  gaps: string[];
  /** 履歷修改建議：針對這個職缺該強調或補寫的內容 */
  suggestions: string[];
  /** 求職信草稿 */
  coverLetter: string;
}
