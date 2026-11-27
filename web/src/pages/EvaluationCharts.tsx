import { useState, type ReactNode } from "react";
import { formatPct, formatPp, type HeldoutVersion as Evaluation } from "../lib/evalData";
import { niceScale, percentTick, position } from "../lib/scale";

const outcomes = [
  ["correct", "答對"], ["wrong", "答錯"], ["insufficient", "依據不足"],
  ["no_choice", "未給選項"], ["error", "執行錯誤"],
] as const;
type Outcome = (typeof outcomes)[number][0];

export function Section({ title, note, action, children, className = "" }: {
  title: string; note?: string; action?: ReactNode; children: ReactNode; className?: string;
}) {
  return <section className={"section " + className}>
    <header className="section-title"><div><h2>{title}</h2>{note && <p>{note}</p>}</div>{action}</header>
    {children}
  </section>;
}

export function Accuracy({ data, action, children }: { data: Evaluation; action?: ReactNode; children?: ReactNode }) {
  return <Section title="選項答對率" note="同一版本、三種檢索方法" action={action}>
    <div className="accuracy chart">
      {data.results.map(row => <div className="accuracy-row" key={row.key} data-fit>
        <span className="method"><i className={"method-shape " + row.key} />{row.label}</span>
        <span className="track" aria-hidden="true"><i className={row.key} style={{ width: formatPct(row.accuracy) }} /></span>
        <strong>{formatPct(row.accuracy)}</strong><span className="denominator">{row.correct}/{row.n}</span>
      </div>)}
      <div className="accuracy-axis" aria-hidden="true"><span>0%</span><span>50%</span><span>100%</span></div>
    </div>
    <p className="muted">選項答對率衡量與官方答案的吻合度，引用支持度另行判讀。</p>
    {children}
  </Section>;
}

/** 成對差的軸：一定含 0，兩端涵蓋所有信賴區間。 */
export function intervalScale(data: Evaluation) {
  const limits = data.paired.flatMap((row) => row.accuracy_diff_ci95);
  return niceScale(Math.min(0, ...limits), Math.max(0, ...limits), 4);
}

export function Intervals({ data }: { data: Evaluation }) {
  const scale = intervalScale(data);
  const ticks = scale.ticks;
  const intervalX = (value: number) => position(scale, value) * 100;
  return <Section title="與 BM25 的成對比較" note="答對率差 · 95% 成對 bootstrap 信賴區間">
    <div className="interval-chart chart">
      {data.paired.map(row => {
        const [low, high] = row.accuracy_diff_ci95;
        return <div className="interval-row" key={row.key} data-fit>
          <span className="method"><i className={"method-shape " + row.key} />{row.label}</span>
          <svg className={"interval-svg " + row.key} viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true">
            {ticks.map(tick => <line key={tick} className={tick === 0 ? "zero" : "grid-line"} x1={intervalX(tick)} x2={intervalX(tick)} y1="0" y2="22" />)}
            <line className="range" x1={intervalX(low)} x2={intervalX(high)} y1="11" y2="11" />
            {[low, high].map(limit => <line key={limit} className="range" x1={intervalX(limit)} x2={intervalX(limit)} y1="7" y2="15" />)}
            <line className="estimate" x1={intervalX(row.accuracy_diff)} x2={intervalX(row.accuracy_diff)} y1="8" y2="14" />
          </svg>
          <span className="interval-value"><strong>{formatPp(row.accuracy_diff)} pp</strong><small>
            <span>{formatPp(low)} ～ {formatPp(high)}</span>{low <= 0 && high >= 0 && <span className="interval-zero"> · 含 0</span>}
          </small></span>
        </div>;
      })}
      <div className="interval-axis" aria-hidden="true">
        {ticks.map(tick => <span key={tick} style={{ left: intervalX(tick) + "%" }}>{percentTick(tick)}</span>)}
      </div>
    </div>
    <p className="muted interval-note">區間含 0 時，差異方向尚不確定。</p>
  </Section>;
}

export function Outcomes({ data }: { data: Evaluation }) {
  const [selected, setSelected] = useState<Outcome | null>(null);
  const selectedLabel = outcomes.find(([id]) => id === selected)?.[1];
  return <Section title="回答結果分布" note="點選類別查看各方法的題數">
    <div className="outcome-legend" data-fit>
      {outcomes.map(([id, label]) => <button type="button" className="outcome-filter" key={id} data-action={"filter-" + id} aria-pressed={selected === id}
        onClick={() => setSelected(selected === id ? null : id)}>
        <span className={"swatch outcome-" + id} aria-hidden="true" />{label}
      </button>)}
    </div>
    <div className="outcome-bars chart">
      {data.results.map(row => <div className="outcome-row" key={row.key} data-fit>
        <span className="method">{row.label}</span>
        <div className="outcome-track" aria-hidden="true">{outcomes.map(([id]) => <i key={id}
          className={"outcome-" + id + (selected && selected !== id ? " dim" : "")} style={{ width: (row[id] / row.n) * 100 + "%" }} />)}</div>
        <span className="outcome-value">{selected ? row[selected] : row.n}<small> 題</small></span>
      </div>)}
    </div>
    <p className="outcome-feedback" aria-live="polite">{selectedLabel && selected
      ? <>{selectedLabel} · {data.results.map(row => row.label + " " + row[selected] + " 題").join(" ／ ")}</>
      : <>混合相對 BM25，依據不足由 <strong>{data.baseline.insufficient} 至 {data.hybrid.insufficient}</strong>，答錯由 <strong>{data.baseline.wrong} 至 {data.hybrid.wrong}</strong>。</>}</p>
    <details className="chart-details"><summary>完整結果與題數</summary>
      <div className="scroll-table" tabIndex={0} role="region" aria-label="完整答案結果表">
        <table><caption className="sr-only">各方法的回答結果題數</caption><thead><tr><th scope="col">方法</th>{outcomes.map(([id, label]) => <th scope="col" key={id}>{label}</th>)}</tr></thead>
          <tbody>{data.results.map(row => <tr key={row.key}><th scope="row">{row.label}</th>{outcomes.map(([id]) => <td key={id}>{row[id]}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  </Section>;
}

export function Latency({ data }: { data: Evaluation }) {
  return <Section title="延遲比較" note="p50（●）是中位數，p95（│）是第 95 百分位。檢索與生成使用各自刻度。">
    <div className="latency-grid">
      {(["retrieval", "llm"] as const).map(stage => {
        const isRetrieval = stage === "retrieval";
        const limit = niceScale(0, Math.max(...data.results.map(row => isRetrieval ? row.retrieval_ms_p95 : row.llm_ms_p95)), 4).max;
        const value = (ms: number) => isRetrieval ? Math.round(ms) : (ms / 1000).toFixed(1);
        const unit = isRetrieval ? "ms" : "s";
        return <div key={stage} className="latency-stage">
          <h3>{isRetrieval ? "檢索" : "生成"} <small>{unit}</small></h3>
          {data.results.map(row => {
            const p50 = isRetrieval ? row.retrieval_ms_p50 : row.llm_ms_p50;
            const p95 = isRetrieval ? row.retrieval_ms_p95 : row.llm_ms_p95;
            return <div className="latency-row" key={row.key} data-fit>
              <span>{row.label}</span>
              <span className={"latency-track " + row.key} aria-hidden="true"><i style={{ width: p95 / limit * 100 + "%" }} /><b style={{ left: p50 / limit * 100 + "%" }} /></span>
              <strong aria-label={`p50 ${value(p50)} ${unit}，p95 ${value(p95)} ${unit}`}>{value(p50)} / {value(p95)}</strong>
            </div>;
          })}
        </div>;
      })}
    </div>
  </Section>;
}

export function PairedCounts({ data }: { data: Evaluation }) {
  return <Section title="改善與退步題數" note="以同題是否答對判定，相對 BM25">
    <div className="count-grid">{data.paired.map(row => <dl className="count-row" key={row.key} data-fit>
      <div className="count-method"><dt>方法</dt><dd><i className={"method-shape " + row.key} />{row.label}</dd></div>
      <div className="improvement"><dt>改善</dt><dd>{row.improved}</dd></div>
      <div className="regression"><dt>退步</dt><dd>{row.regressed}</dd></div>
      <div><dt>答對狀態相同</dt><dd>{row.same}</dd></div>
      <div className="paired-track" aria-hidden="true">
        <i className="improvement" style={{ flex: row.improved }} /><i className="regression" style={{ flex: row.regressed }} />
        <i style={{ flex: row.same }} />
      </div>
    </dl>)}</div>
    <p className="muted">答對狀態相同包含兩法皆答對，以及兩法皆未答對。</p>
  </Section>;
}

/** 取捨圖的兩軸：X 是檢索 p50（從 0 起），Y 是答對率（只涵蓋資料範圍，並在說明寫出起點）。 */
export function tradeoffScales(data: Evaluation) {
  return {
    xs: niceScale(0, Math.max(...data.results.map(row => row.retrieval_ms_p50)), 4),
    ys: niceScale(Math.min(...data.results.map(row => row.accuracy)), Math.max(...data.results.map(row => row.accuracy)), 4),
  };
}

export function Tradeoff({ data }: { data: Evaluation }) {
  const { xs, ys } = tradeoffScales(data);
  const x = (ms: number) => 44 + position(xs, ms) * 291;
  const y = (accuracy: number) => 147 - position(ys, accuracy) * 123;
  return <Section title="選項答對率與檢索延遲" note={`Y 軸從 ${percentTick(ys.min)}% 起 · X 軸為 p50（ms），僅計檢索`}>
    <svg className="tradeoff" viewBox="0 0 355 182" aria-hidden="true">
      {ys.ticks.map(tick => <g key={tick}>
        <line className="grid-line" x1="44" x2="335" y1={y(tick)} y2={y(tick)} />
        <text x="37" y={y(tick) + 4} textAnchor="end">{percentTick(tick)}%</text>
      </g>)}
      {xs.ticks.map(tick => <g key={tick}>
        <line className="grid-line" x1={x(tick)} x2={x(tick)} y1="147" y2="151" />
        <text x={x(tick)} y="165" textAnchor="middle">{tick}</text>
      </g>)}
      <path className="plot-axis" d="M44 24v123h291" />
      {data.results.map(row => {
        const px = x(row.retrieval_ms_p50), py = y(row.accuracy);
        return <g className={row.key} key={row.key}>
          {row.key === "bm25" ? <rect x={px - 4} y={py - 4} width="8" height="8" />
            : row.key === "vector" ? <rect x="-4" y="-4" width="8" height="8" transform={`translate(${px} ${py}) rotate(45)`} />
            : <circle cx={px} cy={py} r="5" />}
          <text className="point-label" x={px + 10} y={py + 4}>{row.label}</text>
        </g>;
      })}
    </svg>
    <dl className="plot-values">{data.results.map(row => <div key={row.key}>
      <dt><i className={"method-shape " + row.key} />{row.label}</dt>
      <dd>{row.retrieval_ms_p50.toFixed(2)} ms · {(row.accuracy * 100).toFixed(2)}%</dd>
    </div>)}</dl>
    <details className="chart-details"><summary>檢索與生成 p50／p95</summary><Latency data={data} /></details>
  </Section>;
}
