# 里程碑進度

狀態：⬜ 未開始　🟨 進行中　✅ 完成。每完成一項請更新此表。

| 里程碑 | 內容                                                               | 狀態 |
| ------ | ------------------------------------------------------------------ | ---- |
| M0     | 專案初始化、工具鏈、CI、部署流程（空白頁上線）                     | ✅   |
| M1     | `fetch` + `build` 腳本，產出 items/recipes/sources/meta + validate | ✅   |
| M2     | 搜尋 + 物品頁：`expandRecipe`、素材來源列表                        | ⬜   |
| M3     | 素材反查頁、`rankSources`、最佳刷取點摘要                          | ⬜   |
| M4     | GitHub Actions 排程更新 + 自動部署、資料版本顯示                   | ⬜   |
| M5     | PWA 離線、效能優化、多選素材與 `bestSpots`                         | ⬜   |
| M6     | 規則式「推薦刷取配置」人工維護 JSON                                | ⬜   |

## M0 完成檢查

- [x] `npm run dev` / `npm run build` 可執行
- [x] 型別檢查、ESLint、Prettier、Vitest 全部接上（`npm run check`）
- [x] CI（`.github/workflows/ci.yml`）
- [x] 部署 workflow（`deploy.yml`，GitHub Pages；Cloudflare Pages 見 README）
- [ ] 你需手動：建立 GitHub repo、推送、啟用 Pages

## M1 完成檢查

- [x] `npm run data:fetch`：下載上游並記錄版本（drop-data hash、items commit sha）
- [x] `npm run data:build`：產出四個 JSON；驗證失敗不覆蓋既有資料
- [x] `npm run data:validate`：必要欄位、ID 重複、配方引用、機率範圍、筆數驟降
- [x] 單元測試（轉換、驗證）；`npm run check` 含資料驗證
- [x] 資料契約文件 `docs/DATA_SCHEMA.md`
- [ ] 待決策：商人（syndicates）兌換是否納入、零件製作材料缺口（見 DATA_SCHEMA「範圍外」）
