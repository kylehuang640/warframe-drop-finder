# 開發規範

## 目錄分層（依賴方向只能由上往下）

```
src/app        應用殼層：根元件、路由、全域樣式
src/features   功能模組（search / item / material / about），各自包含 components、hooks、測試
src/shared     跨功能共用的 UI 元件與工具
src/core       純邏輯與型別（演算法、資料型別）。禁止 import React / DOM
src/i18n       介面文字字典
scripts        資料管線（Node），不得被 src 引用
public/data    建置產物（由 scripts 產生，勿手改）
docs           規格、架構、ADR
```

規則：`core` 不依賴任何層；`shared` 只依賴 `core`；`features` 可用 `shared`、`core`，**feature 之間不得互相 import**；`app` 組裝各 feature。

## 程式碼風格

- TypeScript `strict` + `noUncheckedIndexedAccess`；禁止 `any`。
- 一律使用 `@/` 別名引用 `src` 內模組。
- 元件：具名 export、函式元件，一檔一元件，檔名 PascalCase；其他檔案 camelCase。
- 介面文字一律走 `t()`，不得硬寫在元件中；物品名稱保留英文原名。
- 註解以繁體中文說明「為什麼」，不重述程式碼在做什麼。
- 格式化由 Prettier 決定，不討論風格。

## 測試

- 單元測試與原始碼同資料夾，命名 `*.test.ts(x)`。
- `core` 的演算法必須有已知答案的測試案例；測試資料用小型 fixture，不依賴網路。
- 新功能與修 bug 必須附測試。

## 提交與分支

- Conventional Commits：`feat:` `fix:` `docs:` `chore:` `refactor:` `test:`，建議帶 scope，例如 `feat(item): 配方樹展開`。
- 每個里程碑一個分支（`m1-data-pipeline`），以 PR 合併；CI 通過才可合併。

## 決策紀錄

影響架構或規格的決定，在 `docs/decisions/` 新增 ADR（編號遞增，格式見 0001）。

## 提交前

```
npm run check   # typecheck + lint + format:check + test
```
