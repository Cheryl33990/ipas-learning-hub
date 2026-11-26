// 型別化的 API client：型別由 openapi-typescript 從 web/openapi.json 產生（npm run gen:api）。
import createClient from "openapi-fetch";
import { useEffect, useState } from "react";
import type { components, paths } from "./schema";

export type Schemas = components["schemas"];
export type KnowledgeBaseSummary = Schemas["KnowledgeBaseSummary"];
export type DocumentInfo = Schemas["DocumentInfo"];
export type PageView = Schemas["PageView"];
export type ChunkView = Schemas["ChunkView"];
export type ChunkDetail = Schemas["ChunkDetail"];

export const api = createClient<paths>({ baseUrl: "" });

/** API 失敗：status 0 表示連不到服務。message 優先用後端的錯誤訊息。 */
export class ApiFailure extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function messageOf(error: unknown, response: Response): string {
  if (error && typeof error === "object") {
    const body = error as { error?: { message?: unknown }; detail?: unknown };
    if (typeof body.error?.message === "string") return body.error.message;
    if (Array.isArray(body.detail)) {
      return body.detail.map((d: { msg?: string }) => d.msg ?? "").filter(Boolean).join("；") || "請求格式錯誤";
    }
  }
  if (response.status >= 500) return `服務錯誤（HTTP ${response.status}）；本機 serve 是否已啟動？`;
  return `HTTP ${response.status}`;
}

export async function unwrap<T>(request: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T> {
  let result;
  try {
    result = await request;
  } catch {
    throw new ApiFailure(0, "連不到本機服務；請先啟動 serve（預設 127.0.0.1:8100）");
  }
  if (result.data === undefined) throw new ApiFailure(result.response.status, messageOf(result.error, result.response));
  return result.data;
}

export type Loadable<T> =
  | { state: "loading" }
  | { state: "error"; error: ApiFailure }
  | { state: "ready"; data: T };

/** 依 deps 重新載入；舊請求的結果晚到時丟棄。 */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]): Loadable<T> {
  const [value, setValue] = useState<Loadable<T>>({ state: "loading" });
  useEffect(() => {
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 既有寫法：來源改變時重設本地狀態；改成 key 重掛載另案評估
    setValue({ state: "loading" });
    load().then(
      (data) => alive && setValue({ state: "ready", data }),
      (error: unknown) =>
        alive &&
        setValue({
          state: "error",
          error: error instanceof ApiFailure ? error : new ApiFailure(0, String(error)),
        }),
    );
    return () => {
      alive = false;
    };
    // 呼叫端明列依賴；load 每次 render 都是新函式，不放進依賴
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}
