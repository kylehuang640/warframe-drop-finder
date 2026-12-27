# 里程碑進度

狀態：⬜ 未開始　🟨 進行中　✅ 完成。每完成一項請更新此表。

| 里程碑 | 內容                                                               | 狀態 |
| ------ | ------------------------------------------------------------------ | ---- |
| M0     | 專案初始化、工具鏈、CI、部署流程（空白頁上線）                     | ✅   |
| M1     | `fetch` + `build` 腳本，產出 items/recipes/sources/meta + validate | ✅   |
| M2     | 搜尋 + 物品頁：`expandRecipe`、素材來源列表                        | ✅   |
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
- [x] 商人購買納入資料（聲望兌換 + 人工維護入口，見 ADR 0002）；顯示於 M2/M3 實作
- [ ] 待補：Baro Ki'Teer 的實際販售資料（`data-src/vendors.manual.json` 目前是空的）
- [ ] 已知缺口：零件本身的製作材料上游沒有（見 DATA_SCHEMA「範圍外」）

## M2 完成檢查

- [x] 搜尋頁：英文名稱、不分大小寫、前綴優先、容錯比對；零件顯示為「成品＋零件名」
- [x] 物品頁：所需素材（BOM）、只看一層／全展開、每個素材的取得方式
- [x] 取得方式分成「掉落來源」與「商人購買」兩個區塊（ADR 0002）；機率一律顯示上游原值
- [x] `expandRecipe`（合併、buildQuantity 進位、循環防呆、`stopAt`）與單元測試
- [x] 以真實資料驗證已知答案（`scripts/__tests__/knownAnswers.test.tsx`）
- [x] 資料載入／錯誤／找不到物品都有提示，不會白屏
- [ ] 待你確認：展開停止規則（ADR 0003）

## 已知限制（留待後續）

- 同名物品（約 40 組，例如 Forma、Kuva）在搜尋結果只靠「分類」區分。
- 搜尋是字串比對，不處理拼字錯誤（只有「字元依序出現」的容錯）。
- 掉落排序目前僅依機率由高到低（`core/sources.ts`）；M3 再加入效率估算與 `rankSources`。
- 三個資料檔一次載入（約 4.6 MB）；M5 再做分檔與懶載入。
- 物品網址使用上游 uniqueName，較長；之後可加 slug。

## M1 回修（2026-12-21）

- [x] Brysko 等新內容的聲望兌換（人工資料＋出處；上游缺資料的根因見 ADR 0004）
- [x] 納入 Mods／Arcanes；商人商品對上率 685 → 1,370 / 2,283
- [x] 掉落列去重（原本約 980 筆重複）＋驗證規則
- [x] `data:fetch` 在 GitHub API 限流時改用 `git ls-remote`
- [ ] 待補：Brysko 的 Fornax 賞金掉落（目前只有聲望兌換）

## M2 回修：中文搜尋與語言切換（2026-12-21）

- [x] 官方繁中（tc）與簡中（zh→繁體字）名稱寫入資料（5,370／7,073 個物品有中文名稱）
- [x] 搜尋同時涵蓋英文、台灣譯名、中國譯名；忽略空白與標點（蛻變賜力＝蛻化升騰＝Molt Augmented）
- [x] 繁中／EN 切換（介面文字＋物品名稱），偏好記在瀏覽器
- [x] 零件顯示為「成品＋零件」（Excalibur 機體）
- [ ] 限制：不支援直接輸入簡體字；地點、敵人、賞金名稱維持英文（無官方對照資料）
- [ ] 評估中：每週自動更新（ADR 0006，尚未實作）
