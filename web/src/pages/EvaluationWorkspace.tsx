import { formatPp, loadHeldoutVersion, type HeldoutVersion } from "../lib/evalData";
import { DEFAULT_EVALUATION_DATASET, EVALUATION_DATASETS, formatRoute, type EvaluationDataset } from "../lib/route";
import { Accuracy, Intervals, Latency, Outcomes, PairedCounts, Tradeoff } from "./EvaluationCharts";
import "./evaluation.css";
import { buttonClass, CopyableIdentifier } from "../ui";

function Methodology({ data }: { data: HeldoutVersion }) {
  return <details className="eval-methodology ui-accordion ui-accordion--plain">
    <summary>資料來源與估計方法</summary>
    <dl className="facts">
      <div className="fact"><dt>評估日</dt><dd>{data.date}</dd></div>
      <div className="fact"><dt>判準</dt><dd>選項與官方答案一致</dd></div>
      <div className="fact"><dt>估計方法</dt><dd>按題成對 bootstrap，2,000 次，seed 0</dd></div>
      <div className="fact"><dt>版控彙總</dt><dd><code>examples/ipas/eval/{data.summaryFile}</code></dd></div>
      <div className="fact"><dt>原始資料</dt><dd><code>{data.source}</code></dd></div>
      <div className="fact"><dt>原始資料 SHA-256</dt><dd><CopyableIdentifier value={data.sha} label="原始資料 SHA-256" /></dd></div>
      <div className="fact"><dt>模型與設定</dt><dd>{data.setup.llm.model} · k={data.setup.k} · temperature {data.setup.temperature} · {data.setup.web === "none" ? "外搜關閉" : `外搜 ${data.setup.web}`}</dd></div>
      <div className="fact"><dt>索引 ID</dt><dd><CopyableIdentifier value={data.setup.index_id} label="索引 ID" /></dd></div>
      <div className="fact"><dt>Prompt SHA-256</dt><dd><CopyableIdentifier value={data.setup.prompt_sha256} label="Prompt SHA-256" /></dd></div>
      <div className="fact"><dt>程式版本</dt><dd><code>{data.version}</code></dd></div>
    </dl>
  </details>;
}

const datasetLabels: Record<EvaluationDataset, string> = {
  "631": "擴充保留題 631 題",
  "248": "修正後補充 248 題（歷史）",
  "243": "原始 243 題（歷史）",
};

export function EvaluationWorkspace({ dataset = DEFAULT_EVALUATION_DATASET, compare }: { dataset?: EvaluationDataset; compare: boolean }) {
  const data = loadHeldoutVersion(dataset);
  const [low, high] = data.hybridComparison.accuracy_diff_ci95;
  // 分工（審查 E01）：總覽回答「混合檢索有沒有比較好、多有把握」；比較頁看各方法的結果組成、延遲與取捨
  return <div className="evaluation-workspace">
    <header className="eval-header">
      <div>
        <p className="eval-eyebrow">評估與分析</p>
        <h1>{compare ? "實驗比較" : "評估總覽"}</h1>
        <p className="muted">{compare
          ? "三種檢索方法的回答結果組成、延遲與準確率取捨"
          : "混合檢索相對 BM25 的效果與信心區間"}</p>
      </div>
      <div className="eval-scope">
        <label htmlFor="eval-dataset">評估版本</label>
        <select id="eval-dataset" value={dataset} aria-describedby="eval-version-note"
          onChange={event => {
            const next = EVALUATION_DATASETS.find(d => d === event.currentTarget.value) ?? DEFAULT_EVALUATION_DATASET;
            window.location.hash = formatRoute({ name: compare ? "eval" : "evaluation", dataset: next });
          }}>
          {EVALUATION_DATASETS.map(d => <option key={d} value={d}>{datasetLabels[d]}</option>)}
        </select>
        <p id="eval-version-note">{data.description}</p>
      </div>
    </header>

    {compare ? <section className="eval-summary eval-summary-compact" aria-label="混合檢索摘要">
      <p>混合相對 BM25 的選項答對率差 <b>{formatPp(data.hybridComparison.accuracy_diff)} 個百分點</b>
        （95% 成對信賴區間 {formatPp(low)} ～ {formatPp(high)}）</p>
      <div className="eval-actions">
        <a className={buttonClass("secondary", "sm")} href={formatRoute({ name: "evaluation", dataset })}>← 評估總覽</a>
        <a href={formatRoute({ name: "research", dataset })}>查看評估研究</a>
        <Methodology data={data} />
      </div>
    </section> : <section className="eval-summary" aria-label="混合檢索摘要">
      <div>
        <p>混合相對 BM25 的選項答對率差</p>
        <div className="eval-effect"><strong>{formatPp(data.hybridComparison.accuracy_diff)}</strong> 個百分點</div>
        <p>95% 成對信賴區間 <b>{formatPp(low)} ～ {formatPp(high)}</b></p>
      </div>
      <div className="eval-actions">
        <a className={buttonClass("primary")} href={formatRoute({ name: "eval", dataset })}>比較方法細節 →</a>
        <a href={formatRoute({ name: "research", dataset })}>查看評估研究</a>
        <Methodology data={data} />
      </div>
    </section>}

    {compare ? <div className="eval-grid">
      <Outcomes data={data} />
      <Latency data={data} />
      <Tradeoff data={data} />
    </div> : <div className="eval-grid">
      <Intervals data={data} />
      <PairedCounts data={data} />
      <Accuracy data={data} />
    </div>}
  </div>;
}
