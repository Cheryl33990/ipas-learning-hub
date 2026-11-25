import { useState } from "react";
import type { ApiFailure } from "../api/client";
import { formatRoute } from "../lib/route";

export function ErrorBox({ error, children }: { error: ApiFailure; children?: React.ReactNode }) {
  return (
    <div className="error" role="alert">
      <strong>{error.status ? `HTTP ${error.status}` : "無法連線"}</strong>：{error.message}
      {children}
    </div>
  );
}

export function shortHash(value: string, length = 12): string {
  return value.length > length ? value.slice(0, length) + "…" : value;
}

/** 輸入片段 ID 跳到它所在的頁。 */
export function ChunkJump({ kb }: { kb: string }) {
  const [value, setValue] = useState("");
  return (
    <form
      className="jump"
      onSubmit={(event) => {
        event.preventDefault();
        const chunk = value.trim();
        if (chunk) window.location.hash = formatRoute({ name: "chunk", kb, chunk });
      }}
    >
      <label>
        片段 ID
        <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="例如 intermediate2:6-34:1" />
      </label>
      <button type="submit">跳到片段</button>
    </form>
  );
}
