import { useEffect, useState } from "react";
import { api, unwrap, useLoad } from "../api/client";
import { align, BRANCHES, overlap } from "../lib/align";
import { formatRoute } from "../lib/route";
import { ChunkInspector } from "./ChunkInspector";
import { ErrorBox } from "./parts";
import { Column, DataVersion, type DataVersionInfo } from "./SearchColumns";

function go(kb: string, q: string, k: number) {
  window.location.hash = formatRoute({ name: "search", kb, q, k });
}

export function SearchPage({ kb, q, k }: { kb: string; q?: string; k: number }) {
  const kbs = useLoad(() => unwrap(api.GET("/api/kb")), []);
  const [query, setQuery] = useState(q ?? "");
  const [kValue, setK] = useState(String(k));
  const [hovered, setHovered] = useState<string>();
  const [selected, setSelected] = useState<string>();
  const [attempt, setAttempt] = useState(0);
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
  const info = kbs.state === "ready" ? kbs.data.knowledge_bases.find((x) => x.kb === kb) : undefined;
  const aligned = result.state === "ready" && result.data ? align(result.data) : null;
  const shared = result.state === "ready" && result.data ? overlap(result.data) : null;
  // 有檢索結果時以回應本身的版本為準；尚未檢索時先顯示知識庫清單記錄的版本
  const searched = result.state === "ready" && result.data ? result.data : null;
  const version: DataVersionInfo | null = searched
    ? { index_id: searched.index_id, embedding: searched.embedding, method: searched.method, vector_available: searched.vector_available }
    : info ? { index_id: info.index_id, embedding: info.embedding, method: info.method } : null;

  return (
    <div className="document-workspace search-workspace">
      <header className="document-page-heading"><h1>檢索除錯</h1><p>比較即時檢索排名並查閱片段證據。</p></header>
      <p className="muted small">
        同一個問題在 BM25、向量與 RRF 融合下各自撈到哪些片段。RRF 由兩個分支各取前 20 名融合，所以融合欄可能出現兩欄前 {k}{" "}
        名以外的片段。每列標示該片段在 BM25／向量前 20 名中的名次（RRF 只計這些名次）；「僅 BM25」「僅 向量」表示另一分支的前 20 名沒有它。
      </p>
      {version && <DataVersion version={version} fromSearch={searched !== null} />}
      <form
        className="search-form document-section"
        onSubmit={(e) => {
          e.preventDefault();
          const n = Number(kValue);
          if (!query.trim() || !Number.isInteger(n) || n < 1 || n > 20) return;
          setSelected(undefined);
          if (q === query.trim() && n === k) setAttempt((value) => value + 1);
          else go(kb, query.trim(), n);
        }}
      >
        <select aria-label="知識庫" value={kb} onChange={(e) => go(e.target.value, query.trim(), k)}>
          {kbs.state === "ready" &&
            kbs.data.knowledge_bases.map((x) => (
              <option key={x.kb} value={x.kb}>
                {x.kb}
              </option>
            ))}
          {kbs.state !== "ready" && <option value={kb}>{kb}</option>}
        </select>
        <input aria-label="檢索問題" className="query" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="輸入問題" />
        <label>
          k <input className="page-input" type="number" required min={1} max={20} value={kValue} onChange={(e) => setK(e.target.value)} />
        </label>
        <button className="document-primary" type="submit" disabled={!query.trim()}>
          檢索
        </button>
      </form>
      {result.state === "loading" && q && <p className="muted" role="status">檢索中…</p>}
      {result.state === "error" && <ErrorBox error={result.error}><button type="button" onClick={() => setAttempt((value) => value + 1)}>重試檢索</button></ErrorBox>}
      {aligned && (
        <>
          <p className="small">
            {shared !== null
              ? `BM25 與向量的前 ${k} 名有 ${shared} 個片段重疊。`
              : "沒有向量分支。"}{" "}
            移到或聚焦任一片段會標亮各欄的相同片段。選取片段後可在下方查閱證據。
          </p>
          <div className="branches">
            {BRANCHES.map((b) => (
              <Column
                key={b}
                branch={b}
                rows={aligned[b]}
                k={k}
                pool={searched?.rrf_pool ?? 20}
                vectorAvailable={!!searched?.vector_available}
                hovered={hovered}
                selected={selected}
                onHover={setHovered}
                onSelect={setSelected}
              />
            ))}
          </div>
          {selected && (
            <section className="inspector">
              <h2 className="mono">{selected}</h2>
              <ChunkInspector kb={kb} chunkId={selected} layout="split" />
            </section>
          )}
        </>
      )}
    </div>
  );
}
