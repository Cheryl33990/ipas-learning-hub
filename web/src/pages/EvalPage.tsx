import { Component, useMemo } from "react";
import { PageHeader } from "../ui";
import {
  cellKey,
  citationStats,
  EvalDataError,
  formatPct,
  formatPp,
  loadAnswers,
  loadCitation,
  loadEvidence,
  loadHeldout,
  loadHeldout631,
  loadReviews,
  loadTestset,
  type HeldoutRun,
} from "../lib/evalData";

const METHOD: Record<string, string> = { bm25: "BM25", vector: "向量", hybrid: "混合（預設）" };

/** 單一數值的比例長條：數字一定並列，長條只是輔助；title 提供原始數字。 */
function Bar({ value, label }: { value: number; label?: string }) {
  const width = `${Math.max(0, Math.min(1, value)) * 100}%`;
  return (
    <span className="bar-cell" title={label ?? formatPct(value)}>
      <span className="bar-value">{label ?? formatPct(value)}</span>
      <span className="bar-track" aria-hidden="true">
        <span className="bar-fill" style={{ width }} />
      </span>
    </span>
  );
}

function Meta({ items }: { items: [string, string | number | undefined][] }) {
  return (
    <dl className="facts small">
      {items
        .filter(([, v]) => v !== undefined && v !== "")
        .map(([k, v]) => (
          <div key={k} className="fact">
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
    </dl>
  );
}

function HeldoutTable({ run, title }: { run: HeldoutRun; title: string }) {
  const methods = Object.entries(run.methods);
  const papers = Object.keys(methods[0]?.[1].by_paper ?? {});
  return (
    <>
      <h3>{title}</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>方法</th>
              <th className="num">題數</th>
              <th className="num">答對</th>
              <th className="num">答錯</th>
              <th className="num">依據不足</th>
              <th className="num">未給選項</th>
              <th className="num">執行錯誤</th>
              <th>答對率</th>
              <th>前五含同科教材</th>
              <th className="num">檢索 p50／p95</th>
              <th className="num">生成 p50／p95</th>
            </tr>
          </thead>
          <tbody>
            {methods.map(([m, s]) => (
              <tr key={m}>
                <td>{METHOD[m] ?? m}</td>
                <td className="num">{s.n}</td>
                <td className="num">{s.correct}</td>
                <td className="num">{s.wrong}</td>
                <td className="num">{s.insufficient}</td>
                <td className="num">{s.no_choice}</td>
                <td className="num">{s.error}</td>
                <td>
                  <Bar value={s.accuracy} />
                </td>
                <td>
                  <Bar value={s.same_subject_top5} />
                </td>
                <td className="num">
                  {Math.round(s.retrieval_ms_p50)}／{Math.round(s.retrieval_ms_p95)} ms
                </td>
                <td className="num">
                  {(s.llm_ms_p50 / 1000).toFixed(1)}／{(s.llm_ms_p95 / 1000).toFixed(1)} s
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small">
        相對 {METHOD[run.baseline] ?? run.baseline}（以題為單位的成對 bootstrap，95% 信賴區間，單位為百分點）：
        {Object.entries(run.paired).map(([m, p]) => (
          <span key={m} className="pair">
            {" "}
            {METHOD[m] ?? m} {formatPp(p.accuracy_diff)}（{formatPp(p.accuracy_diff_ci95[0])} ～ {formatPp(p.accuracy_diff_ci95[1])}；進步 {p.improved}、退步{" "}
            {p.regressed}、答對狀態相同 {p.same} 題）
            {p.accuracy_diff_ci95[0] <= 0 && p.accuracy_diff_ci95[1] >= 0 ? "，區間含 0" : ""}；
          </span>
        ))}
      </p>
      <details className="small">
        <summary>各試卷答對率</summary>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>試卷</th>
                <th className="num">題數</th>
                {methods.map(([m]) => (
                  <th key={m}>{METHOD[m] ?? m}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {papers.map((p) => (
                <tr key={p}>
                  <td className="mono">{p}</td>
                  <td className="num">{methods[0]![1].by_paper[p]!.n}</td>
                  {methods.map(([m, s]) => (
                    <td key={m}>
                      <Bar value={s.by_paper[p]!.accuracy} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

function Heldout() {
  const h = loadHeldout();
  const x = loadHeldout631();
  return (
    <section className="card">
      <h2>保留題評估：官方試題</h2>
      <p className="small">{x.description}</p>
      <Meta
        items={[
          ["日期", x.date],
          ["模型", x.setup.llm.model],
          ["索引", x.setup.index_id.slice(0, 12) + "…"],
          ["prompt", x.setup.prompt_sha256.slice(0, 12) + "…"],
          ["程式", x.setup.code_version.slice(0, 7)],
        ]}
      />
      <HeldoutTable run={x.run} title={`擴充保留題 ${x.run.cases} 題（${x.date}，現行）`} />
      <h3>歷史結果</h3>
      <p className="small">{h.description}</p>
      <Meta
        items={[
          ["日期", h.date],
          ["模型", h.setup.llm.model],
          ["索引", h.setup.index_id.slice(0, 12) + "…"],
          ["prompt", h.setup.prompt_sha256.slice(0, 12) + "…"],
          ["程式", h.setup.code_version],
        ]}
      />
      <HeldoutTable run={h.original} title="原始 243 題（2026-11-18）" />
      <HeldoutTable run={h.reparsed} title="修正試題切題後 248 題（補跑受影響的 23 題後合併）" />
      <p className="small muted">只比對選項是否正確，不代表理由或引用正確；單一模型、單次執行。抽樣的理由與引用判讀見下方「人工判讀」。</p>
    </section>
  );
}

function Testset() {
  const t = loadTestset();
  const baseline = t.cells.find((c) => cellKey(c) === t.baseline);
  return (
    <section className="card">
      <h2>檢索測試集 v1（凍結）</h2>
      <Meta
        items={[
          ["日期", t.date],
          ["狀態", t.status],
          ["題數", `${t.case_counts.total}（可答 ${t.case_counts.answerable}、不可答 ${t.case_counts.unanswerable}）`],
          ["baseline", t.baseline],
        ]}
      />
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>切塊</th>
              <th>模型</th>
              <th>方法</th>
              <th>k=5 證據完整</th>
              <th title="claim recall">主張召回率</th>
              <th>頁命中</th>
              <th className="num">檢索 p50</th>
              <th>相對 baseline（證據完整率差，百分點，95% CI）</th>
            </tr>
          </thead>
          <tbody>
            {t.cells.map((c) => {
              const key = cellKey(c);
              const isBase = baseline && key === cellKey(baseline);
              const vs = c.k5.vs_current;
              return (
                <tr key={key} className={isBase ? "baseline" : ""}>
                  <td className="mono">{c.chunk}</td>
                  <td>{c.method === "bm25" ? "—" : c.model}</td>
                  <td>{c.method}</td>
                  <td>
                    <Bar value={c.k5.evidence_complete / c.k5.of} label={`${c.k5.evidence_complete}／${c.k5.of}`} />
                  </td>
                  <td>
                    <Bar value={c.k5.claim_recall} />
                  </td>
                  <td>
                    <Bar value={c.k5.page_hit} />
                  </td>
                  <td className="num">{Math.round(c.retrieval_ms_p50)} ms</td>
                  <td className="small">
                    {isBase
                      ? "baseline（目前設定）"
                      : vs
                        ? `較好 ${vs.better}、較差 ${vs.worse}（${formatPp(vs.diff_ci95[0])} ～ ${formatPp(vs.diff_ci95[1])}）`
                        : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Notes notes={t.notes} />
    </section>
  );
}

function Evidence() {
  const e = loadEvidence();
  return (
    <section className="card">
      <h2>證據完整度 v2</h2>
      <p className="notice small">
        標註狀態：{e.labels.status}。這是 AI 暫定的證據標註（{e.labels.cases} 題、{e.labels.requirements} 項需求），只能看相對差異，不能當作品質門檻。
      </p>
      <Meta items={[["日期", e.date], ["狀態", e.status]]} />
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>切塊</th>
              <th>模型</th>
              <th>方法</th>
              <th>k=5 證據完整</th>
              <th>需求 recall</th>
              <th>草稿頁命中</th>
            </tr>
          </thead>
          <tbody>
            {e.cells.map((c) => (
              <tr key={cellKey(c)}>
                <td className="mono">{c.chunk}</td>
                <td>{c.method === "bm25" ? "—" : c.model}</td>
                <td>{c.method}</td>
                <td>
                  <Bar value={c.evidence_k5.complete} />
                </td>
                <td>
                  <Bar value={c.evidence_k5.requirement_recall} />
                </td>
                <td>
                  <Bar value={c.draft_pages_k5.hit} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Notes notes={e.notes} />
    </section>
  );
}

function Answers() {
  const a = loadAnswers();
  return (
    <section className="card">
      <h2>回答層試跑（凍結測試集）</h2>
      <Meta
        items={[
          ["日期", a.date],
          ["目的", a.plan.purpose],
          ["模型", a.plan.model],
          ["每題次數", a.plan.runs_per_case],
        ]}
      />
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>組別</th>
              <th className="num">題數</th>
              <th className="num">有依據作答</th>
              <th className="num">拒答（依據不足）</th>
              <th className="num">錯誤</th>
              <th>作答比例</th>
            </tr>
          </thead>
          <tbody>
            {a.groups.map((g) => (
              <tr key={g.key}>
                <td>{g.label}</td>
                <td className="num">{g.counts.n}</td>
                <td className="num">{g.counts.supported}</td>
                <td className="num">{g.counts.insufficient}</td>
                <td className="num">{g.counts.errors}</td>
                <td>
                  <Bar value={g.counts.supported / g.counts.n} label={`${g.counts.supported}／${g.counts.n}`} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small">
        長情境選擇題：答對 {a.long_scenario_choice.correct}／{a.long_scenario_choice.of}。不可答題被作答代表沒有成功拒答。
      </p>
      <Notes notes={a.notes} />
    </section>
  );
}

function Citation() {
  const c = loadCitation();
  const stats = useMemo(() => [citationStats(c.rows, "original"), citationStats(c.rows, "swapped")] as const, [c]);
  const labels = ["原引用", "合成負例（換成未引用的片段）"];
  return (
    <section className="card">
      <h2>模型逐句核對引用</h2>
      <p className="small">{c.source}</p>
      <Meta
        items={[
          ["日期", c.date],
          ["模型", c.model],
          ["重跑", c.runs],
          ["負例", c.negative],
        ]}
      />
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>組別</th>
              <th className="num">句數</th>
              <th className="num" title="supported">直接支持</th>
              <th className="num" title="partial">部分支持</th>
              <th className="num" title="unsupported">未直接寫出</th>
              <th>模型標出（部分＋未直接寫出）</th>
              <th>字詞核對標出</th>
            </tr>
          </thead>
          <tbody>
            {stats.map((s, i) => (
              <tr key={labels[i]}>
                <td>{labels[i]}</td>
                <td className="num">{s.total}</td>
                <td className="num">{s.verdicts.supported}</td>
                <td className="num">{s.verdicts.partial}</td>
                <td className="num">{s.verdicts.unsupported}</td>
                <td>
                  <Bar value={s.modelFlagged} />
                </td>
                <td>
                  <Bar value={s.lexicalFlagged} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted">
        負例多半主題相近但不支持該句，所以「標出」對負例是好事、對原引用是可能的誤報。核對由同一個本機模型判定，不是事實查核。
      </p>
    </section>
  );
}

function Reviews() {
  const reviews = loadReviews();
  return (
    <section className="card">
      <h2>人工判讀</h2>
      {reviews.map((r) => (
        <div key={r.name} className="review">
          <h3>{r.name}</h3>
          <Meta
            items={[
              ["判讀者", r.reviewer],
              ["日期", r.date],
              ["母體", r.population],
              ["抽樣", r.sampling],
              ["方法", r.method],
            ]}
          />
          {r.counts.map((c) => (
            <p key={c.label} className="small">
              {c.label}：
              {Object.entries(c.values).map(([k, v]) => (
                <span key={k} className="tag">
                  {k} {v}
                </span>
              ))}
            </p>
          ))}
        </div>
      ))}
    </section>
  );
}

function Notes({ notes }: { notes: string[] }) {
  if (!notes.length) return null;
  return (
    <details className="small">
      <summary>原檔附註（{notes.length}）</summary>
      <ul>
        {notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </details>
  );
}

/** 某一區的資料檔格式不符時，只讓那一區顯示錯誤，其他區照常顯示。 */
class Section extends Component<{ children: React.ReactNode }, { error?: Error }> {
  state: { error?: Error } = {};

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <p className="error">
        {error instanceof EvalDataError ? error.message : `這一區無法顯示：${error.message}`}
      </p>
    );
  }
}

export function EvalPage() {
  return (
    <>
      <PageHeader eyebrow="評估與分析" title="評估研究"
        description={<>各次評估的完整數字與判讀紀錄。資料來自 repo 內 <code>examples/ipas/eval/</code> 的已版控彙總，
          方法、樣本與限制以 docs/evaluation.md 與 docs/retrieval-experiments.md 為準；樣本小或標為暫定的結果不能當作品質門檻。</>} />
      <Section>
        <Heldout />
      </Section>
      <Section>
        <Testset />
      </Section>
      <Section>
        <Evidence />
      </Section>
      <Section>
        <Answers />
      </Section>
      <Section>
        <Citation />
      </Section>
      <Section>
        <Reviews />
      </Section>
    </>
  );
}
