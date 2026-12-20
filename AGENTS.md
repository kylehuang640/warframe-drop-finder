# AGENTS.md — AI 開發者入口（Claude Code / Cursor / Copilot 皆適用）

開始任何工作前，**依序閱讀**：

1. `docs/SPEC.md` — 產品規格與已定案決策（唯一事實來源）
2. `docs/ROADMAP.md` — 目前里程碑與完成狀態
3. `docs/CONVENTIONS.md` — 程式碼風格、目錄分層、提交規範
4. `docs/ARCHITECTURE.md` — 架構與資料流

## 硬性規則（摘自 SPEC「原則」）

- 數字（機率、數量、配方）只能來自資料檔，不可寫死或編造。
- 一次只做一個里程碑；每步結束必須 `npm run check` 通過且 `npm run dev` 可啟動。
- 先釐清上游資料實際結構再寫轉換程式；不確定時先印出樣本。
- 不引入不必要的依賴；不加後端；前端不放 API key。
- 資料缺漏時顯示提示，不得崩潰。
- 規格若需變更，先改 `docs/SPEC.md` 並在 `docs/decisions/` 新增 ADR，再改程式。
