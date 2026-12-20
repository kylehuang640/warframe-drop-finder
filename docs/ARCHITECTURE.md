# 架構概觀

純靜態網站：沒有後端、資料庫、登入。

```
上游 (WFCD/warframe-drop-data, warframe-items)
        │  npm run data:fetch      → raw/（不進版控）
        ▼
   scripts/build ──validate──▶ public/data/{items,recipes,sources,meta}.json（進版控）
        │                                   │
        │ GitHub Actions 排程（M4）          ▼
        └────────────────────────▶  前端 (Vite + React) 於瀏覽器 fetch JSON
                                            │
                                  core/（expandRecipe / rankSources / bestSpots）
```

## 前端資料流

```
index.html → main.tsx → App
                         ├─ DataProvider：fetch public/data/*.json → buildCatalog（core/catalog）
                         └─ hash 路由（shared/lib/hashRoute）
                              ├─ #/                SearchPage → core/search
                              └─ #/item/<id>       ItemPage → ItemView
                                                     ├─ core/recipe.expandRecipe（BOM）
                                                     └─ shared/components/SourceBlocks
                                                          └─ core/sources（掉落／商人分流與排序）
```

- 路由用 hash：GitHub Pages 沒有伺服器端改寫，重新整理與分享連結才不會 404。
- `ItemView` 只吃傳入的 `catalog`，不碰 context，方便用 `renderToString` 測試。

## 關鍵原則

- **資料與程式分離**：遊戲數字只存在 `public/data`，程式不寫死。
- **壞資料不部署**：`validate` 失敗則 CI / 排程中止。
- **core 純函式**：可在 Node 與瀏覽器同樣執行與測試。
- **使用者資料僅限本機**：若日後做收藏，只用 localStorage / IndexedDB，並提供匯出匯入。

## 部署

- `ci.yml`：每次 push / PR 執行 `npm run check` 與 `npm run build`。
- `deploy.yml`：推送到 `main` 後部署至 GitHub Pages（子路徑透過 `VITE_BASE`）。
- 亦可改用 Cloudflare Pages：Build command `npm run build`，輸出目錄 `dist`，不需設定 `VITE_BASE`。
