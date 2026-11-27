import { useEffect, useState } from "react";
import { api, unwrap, useLoad } from "../api/client";
import { align, BRANCHES, overlap } from "../lib/align";
import { formatRoute } from "../lib/route";
import { Accordion, Badge, Button, buttonClass, Card, CopyableIdentifier, EmptyState, InfoTip, PageHeader, Skeleton, TabPanel, Tabs } from "../ui";
import { ChunkInspector } from "./ChunkInspector";
import { ErrorBox, useDocNames } from "./parts";
import { Column, ComparisonTable, comparisonRows, DataVersion, METHOD_LABEL, type DataVersionInfo } from "./SearchColumns";

function go(kb: string, q: string, k: number) {
  window.location.hash = formatRoute({ name: "search", kb, q, k });
}

type View = "table" | "columns";
const VIEWS = [{ value: "table", label: "對照表" }, { value: "columns", label: "三欄" }] as const;

/** 下拉選單的知識庫名稱：代碼＋文件名稱（API 沒有知識庫顯示名稱，不自行命名；選項值仍是原代碼）。 */
function useKbLabels(kbs: string[]) {
  const docs = useLoad(() => Promise.all(kbs.map((kb) =>
    unwrap(api.GET("/api/kb/{kb}/docs", { params: { path: { kb } } })).then((d) => [kb, d.documents.map((x) => x.name)] as const,
      () => [kb, [] as string[]] as const))), [kbs.join("\n")]);
  const names = new Map(docs.state === "ready" ? docs.data : []);
  return (kb: string) => {
    const list = names.get(kb) ?? [];
    return list.length ? `${kb} · ${list[0]}${list.length > 1 ? ` 等 ${list.length} 份` : ""}` : kb;
  };
}

export function SearchPage({ kb, q, k }: { kb: string; q?: string; k: number }) {
  const kbs = useLoad(() => unwrap(api.GET("/api/kb")), []);
  const [query, setQuery] = useState(q ?? "");
  const [kValue, setK] = useState(String(k));
  const [hovered, setHovered] = useState<string>();
  const [selected, setSelected] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [view, setView] = useState<View>("table");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 既有寫法：來源改變時重設本地狀態；改成 key 重掛載另案評估
    setQuery(q ?? "");
    setK(String(k));
    setSelected(undefined);
    setHovered(undefined);
  }, [kb, q, k]);

  const result = useLoad(
    () =>
      q
        ? unwrap(api.POST("/api/kb/{kb}/search", { params: { path: { kb } }, body: { query: q, k } }))
        : Promise.resolve(null),
    [kb, q, k, attempt],
  );
  const kbList = kbs.state === "ready" ? kbs.data.knowledge_bases.map((x) => x.kb) : [kb];
  const kbLabel = useKbLabels(kbList);
  const docNames = useDocNames(kb);
  const info = kbs.state === "ready" ? kbs.data.knowledge_bases.find((x) => x.kb === kb) : undefined;
  const aligned = result.state === "ready" && result.data ? align(result.data) : null;
  const shared = result.state === "ready" && result.data ? overlap(result.data) : null;
  // 有檢索結果時以回應本身的版本為準；尚未檢索時先顯示知識庫清單記錄的版本
  const searched = result.state === "ready" && result.data ? result.data : null;
  const version: DataVersionInfo | null = searched
    ? { index_id: searched.index_id, embedding: searched.embedding, method: searched.method, vector_available: searched.vector_available }
    : info ? { index_id: info.index_id, embedding: info.embedding, method: info.method } : null;
  const rows = aligned ? comparisonRows(aligned) : [];
  const pool = searched?.rrf_pool ?? 20;
  const single = rows.filter((r) => r.chunk.onlyIn).length;
  const selectedRow = rows.find((r) => r.chunk.chunk_id === selected)?.chunk;
  const vectorAvailable = !!searched?.vector_available;
  const n = Number(kValue);
  const invalidK = !Number.isInteger(n) || n < 1 || n > 20;

  return (
    <div className="document-workspace search-workspace">
      <PageHeader title="檢索除錯" description="比較 BM25、向量與 RRF 融合對同一個問題的排名，並查閱片段原文。" />
      <Card as="div" className="search-panel">
        <form
          className="search-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!query.trim() || invalidK) return;
            setSelected(undefined);
            if (q === query.trim() && n === k) setAttempt((value) => value + 1);
            else go(kb, query.trim(), n);
          }}
        >
          <label className="ui-field search-kb">
            <span className="ui-field__label">知識庫</span>
            <select value={kb} onChange={(e) => go(e.target.value, query.trim(), k)}>
              {kbList.map((x) => <option key={x} value={x}>{kbLabel(x)}</option>)}
            </select>
          </label>
          <label className="ui-field search-query">
            <span className="ui-field__label">檢索問題</span>
            <input className="query" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="例如：差分隱私如何加入雜訊？" />
          </label>
          <label className="ui-field search-k">
            <span className="ui-field__label">每種方法顯示前幾筆</span>
            <input type="number" required min={1} max={20} value={kValue} aria-invalid={invalidK}
              aria-describedby="search-k-hint" onChange={(e) => setK(e.target.value)} />
          </label>
          <button className={buttonClass("primary", "md", "search-submit")} type="submit" disabled={!query.trim()}>檢索</button>
          <p className="ui-field__hint search-k-hint" id="search-k-hint">{invalidK ? "請輸入 1 到 20 的整數。" : "1 到 20 筆；RRF 另從兩個分支各取前 20 名融合。"}</p>
        </form>
        {version && <div className="search-meta">
          <span className="search-meta-item"><span className="muted">Embedding</span> {version.embedding ? `${version.embedding.name}（${version.embedding.dimensions} 維）` : "無（只能比較 BM25）"}</span>
          <span className="search-meta-item"><span className="muted">服務使用</span> {METHOD_LABEL[version.method] ?? version.method}</span>
          <span className="search-meta-item"><span className="muted">索引</span> <CopyableIdentifier value={version.index_id} label="索引 ID" /></span>
          <Accordion plain summary="索引與 RRF 詳細資訊" className="search-version-details">
            <DataVersion version={version} fromSearch={searched !== null} rrf={searched ? { pool, k: searched.rrf_k } : undefined} />
          </Accordion>
        </div>}
      </Card>

      {!q && <EmptyState title="輸入問題開始比較">送出後會並排顯示三種方法的排名；點任一片段可查看原文與 PDF 頁面。</EmptyState>}
      {result.state === "loading" && q && <Skeleton label="檢索中…" lines={4} />}
      {result.state === "error" && <ErrorBox error={result.error}><Button onClick={() => setAttempt((value) => value + 1)}>重試檢索</Button></ErrorBox>}
      {aligned && (
        <>
          <section className="search-results" aria-labelledby="search-results-heading">
            <div className="search-results-head">
              <h2 id="search-results-heading">檢索結果</h2>
              <div className="search-summary" role="status">
                {shared !== null
                  ? <Badge tone="neutral">BM25 與向量前 {k} 名重疊 {shared} 筆</Badge>
                  : <Badge tone="warning" icon="warning">沒有向量分支，只能比較 BM25</Badge>}
                {shared !== null && <Badge tone="neutral">只在單一分支候選池 {single} 筆</Badge>}
                <InfoTip label="名次標示說明" align="end">
                  <strong>名次怎麼看</strong>
                  <br />#N：在該方法前 {k} 名中的名次，旁邊是該方法自己的分數（BM25 分數、餘弦相似度、RRF 分數量尺不同，不能互相比較）。
                  <br />前 {k} 名外（候選池 #M）：沒進前 {k} 名，但在 RRF 融合採用的前 {pool} 名內，仍對 RRF 分數有貢獻。
                  <br />前 {pool} 名外：不在 RRF 候選池，對 RRF 分數沒有貢獻。
                  <br />未命中（0 分）：BM25 完全沒有比對到問題的詞。
                  <br />「僅 BM25／僅 向量」：只有一個分支的前 {pool} 名含此片段。
                </InfoTip>
              </div>
            </div>
            <Tabs label="結果檢視方式" idBase="search-view" tabs={VIEWS} value={view} onChange={setView} />
            <TabPanel idBase="search-view" value="table" active={view === "table"}>
              <ComparisonTable rows={rows} k={k} pool={pool} vectorAvailable={vectorAvailable}
                selected={selected} onSelect={setSelected} docNames={docNames} />
            </TabPanel>
            <TabPanel idBase="search-view" value="columns" active={view === "columns"}>
              <p className="small muted">移到或聚焦任一片段，會標亮其他欄的同一片段。</p>
              <div className="branches">
                {BRANCHES.map((b) => (
                  <Column
                    key={b}
                    branch={b}
                    rows={aligned[b]}
                    k={k}
                    pool={pool}
                    vectorAvailable={vectorAvailable}
                    hovered={hovered}
                    selected={selected}
                    onHover={setHovered}
                    onSelect={setSelected}
                    docNames={docNames}
                  />
                ))}
              </div>
            </TabPanel>
          </section>
          {selected && (
            <Card className="inspector" aria-labelledby="search-inspector-heading">
              <h2 id="search-inspector-heading">
                {selectedRow ? `${docNames.get(selectedRow.doc) ?? selectedRow.doc} · 頁碼 ${selectedRow.page_label || "未記錄"}` : "所選片段"}
              </h2>
              <p className="small"><CopyableIdentifier full value={selected} label="片段 ID" /></p>
              <ChunkInspector kb={kb} chunkId={selected} layout="split" />
            </Card>
          )}
        </>
      )}
    </div>
  );
}
