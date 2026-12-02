# 維護紀錄

本目錄供維護者接手，不是產品操作手冊；讀者入口是 [公開文件](../README.md)。**internal 表示讀者分類，不是存取權限**：repo 公開時這些文件也會公開。密鑰、個資與受限原文不得寫入；僅供本機的草稿與含原文的審查稿放已忽略的 `data/review/`。

| 位置 | 用途 |
|---|---|
| [project/brief.md](project/brief.md) | 目標、範圍與已確認決策的主來源 |
| [project/progress.md](project/progress.md) | 目前狀態、未完成項與下一步 |
| [project/decisions](project/decisions) | 架構決策紀錄（ADR） |
| [project/examples/labor-law.md](project/examples/labor-law.md) | 非 iPAS 知識庫（勞基法）的重現案例 |
| [project/ai_setup.md](project/ai_setup.md) | AI 協助架設指引 |
| [使用指南（範本 repo）](https://github.com/Cheryl33990/problem-def-template/blob/4c73a73/docs/workflow/guide.md) | 協作方法與規則 |

## 開發歷程封存

2026-11-27 起，以下內容自 main 移除，完整保留在 commit [`3ffbe99`](https://github.com/Cheryl33990/ipas-learning-hub/tree/3ffbe99/docs/internal/project)（tag `archive/dev-history-2026-11`，已推送到 GitHub）：

- `project/design/`：各輪技術設計、UI／UX 審查與驗收方法
- `project/validation/`：歷史實驗、審查與驗證報告
- `project/discovery/`：早期探索與標註資料
- `project/explanations/`：50 題逐選項解析與其 JSON 主來源
- `web/prototypes/`：Phase 1.5～1.6 的設計原型
- progress 的第一～七十三筆逐筆紀錄、brief 的各輪確認紀錄

更早的變動：2026-11-18 移除 `docs/internal/workflow/`（改參照範本 repo `4c73a73`，原內容在 `5f0f098`）；探索期工具 `ipas_hub.explore2`、`explain`、`record`、`scoring` 需在 commit `5891f4c` 執行。
