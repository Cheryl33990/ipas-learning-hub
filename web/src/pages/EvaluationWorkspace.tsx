import { useState } from "react";
import { formatPp, loadHeldoutVersion, type HeldoutVersion } from "../lib/evalData";
import { formatRoute, type EvaluationDataset } from "../lib/route";
import { Accuracy, Intervals, Latency, Outcomes, PairedCounts, Tradeoff } from "./EvaluationCharts";
import "./evaluation.css";

function Methodology({ data }: { data: HeldoutVersion }) {
  return <details className="eval-methodology">
    <summary>資料來源與估計方法</summary>
    <dl className="facts">
      <div className="fact"><dt>評估日</dt><dd>{data.date}</dd></div>
      <div className="fact"><dt>判準</dt><dd>選項與官方答案一致</dd></div>
      <div className="fact"><dt>估計方法</dt><dd>按題成對 bootstrap，2,000 次，seed 0</dd></div>
      <div className="fact"><dt>版控彙總</dt><dd><code>examples/ipas/eval/heldout-summary-2026-11-18.json</code></dd></div>
      <div className="fact"><dt>原始資料</dt><dd><code>{data.source}</code></dd></div>
      <div className="fact"><dt>原始資料 SHA-256</dt><dd><code>{data.sha}</code></dd></div>
      <div className="fact"><dt>模型與設定</dt><dd>{data.setup.llm.model} · k={data.setup.k} · temperature {data.setup.temperature} · {data.setup.web === "none" ? "外搜關閉" : `外搜 ${data.setup.web}`}</dd></div>
      <div className="fact"><dt>索引 ID</dt><dd><code>{data.setup.index_id}</code></dd></div>
      <div className="fact"><dt>Prompt SHA-256</dt><dd><code>{data.setup.prompt_sha256}</code></dd></div>
      <div className="fact"><dt>程式版本</dt><dd><code>{data.version}</code></dd></div>
    </dl>
  </details>;
}

export function EvaluationWorkspace({ dataset = "248", compare }: { dataset?: EvaluationDataset; compare: boolean }) {
  const data = loadHeldoutVersion(dataset);
  const [showOutcomes, setShowOutcomes] = useState(false);
  const [low, high] = data.hybridComparison.accuracy_diff_ci95;
  return <div className="evaluation-workspace">
    <header className="eval-header">
      <div>
        <p className="eval-eyebrow">評估與分析</p>
        <h1>{compare ? "實驗比較" : "評估總覽"}</h1>
        <p className="muted">三種檢索方法 · 以所選版本內的 BM25 為基準</p>
      </div>
      <div className="eval-scope">
        <label htmlFor="eval-dataset">評估版本</label>
        <select id="eval-dataset" value={dataset} aria-describedby="eval-version-note"
          onChange={event => {
            const next = event.currentTarget.value === "243" ? "243" : "248";
            window.location.hash = formatRoute({ name: compare ? "eval" : "evaluation", dataset: next });
          }}>
          <option value="248">修正後補充 248 題</option>
          <option value="243">原始 243 題</option>
        </select>
        <p id="eval-version-note">{data.description}</p>
      </div>
    </header>

    <section className="eval-summary" aria-label="混合檢索摘要">
      <div>
        <p>混合相對 BM25 的選項答對率差</p>
        <div className="eval-effect"><strong>{formatPp(data.hybridComparison.accuracy_diff)}</strong> 個百分點</div>
        <p>95% 成對信賴區間 <b>{formatPp(low)} ～ {formatPp(high)}</b></p>
      </div>
      <div className="eval-actions">
        <a className="workspace-action" href={formatRoute({ name: compare ? "evaluation" : "eval", dataset })}>
          {compare ? "返回評估總覽" : "比較方法 →"}
        </a>
        <a href={formatRoute({ name: "research", dataset })}>查看評估研究</a>
        <Methodology data={data} />
      </div>
    </section>

    {compare ? <div className="eval-grid">
      <Intervals data={data} />
      <Accuracy data={data} />
      <Outcomes data={data} />
      <Latency data={data} />
    </div> : <div className="eval-grid">
      <Intervals data={data} />
      <PairedCounts data={data} />
      <Accuracy data={data} action={
        <button type="button" aria-expanded={showOutcomes} aria-controls="heldout-outcomes" onClick={() => setShowOutcomes(open => !open)}>
          {showOutcomes ? "收合五類回答結果" : "查看五類回答結果"}
        </button>
      }>
        <div id="heldout-outcomes" className="eval-expanded" hidden={!showOutcomes}><Outcomes data={data} /></div>
      </Accuracy>
      <Tradeoff data={data} />
    </div>}
  </div>;
}
