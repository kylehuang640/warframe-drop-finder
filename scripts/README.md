# scripts/

資料管線（Node + TypeScript），M1 實作：

| 指令                    | 說明                                          |
| ----------------------- | --------------------------------------------- |
| `npm run data:fetch`    | 下載上游原始 JSON 到 `raw/`                   |
| `npm run data:build`    | 轉換為 `public/data/*.json`                   |
| `npm run data:validate` | 驗證資料（筆數驟降、欄位缺失、ID 重複則失敗） |

開工前須先確認上游 repo 現況、授權與檔案結構，並印出資料樣本再寫轉換程式。
