# scripts/

資料管線（Node + TypeScript），已於 M1 實作：

| 指令                    | 說明                                          |
| ----------------------- | --------------------------------------------- |
| `npm run data:fetch`    | 下載上游原始 JSON 到 `raw/`                   |
| `npm run data:build`    | 轉換為 `public/data/*.json`                   |
| `npm run data:validate` | 驗證資料（筆數驟降、欄位缺失、ID 重複則失敗） |

資料契約見 `docs/DATA_SCHEMA.md`。上游結構只在 `scripts/lib/upstream.ts` 描述，上游改版時先改這裡。
