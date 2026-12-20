# core/

純邏輯層（演算法與資料型別），**不得 import React 或任何瀏覽器 API**，以便單元測試與日後重用。

內容（見 docs/SPEC.md「核心演算法」）：

- `recipe.ts` `expandRecipe` — M2（停止規則見 ADR 0003）
- `catalog.ts` 索引與顯示名稱、`search.ts` 搜尋、`sources.ts` 來源分流與排序 — M2
- `rankSources`（效率估算）— M3
- `bestSpots` — M5

規則：數字只能來自資料檔，禁止寫死。每個函式需有單元測試（已知答案）。
