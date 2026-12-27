# ADR 0006：每週自動更新資料到 GitHub Pages（可行性評估）

- 狀態：**評估中，尚未實作**（使用者要求先評估，不納入本次更新）
- 日期：2026-12-21

## 結論

可行，工作量小（一個 workflow ＋ 一個「上游有沒有變動」的檢查腳本）。但**它解決不了「上游還沒收錄新內容」的問題**（例如 Brysko），那類缺口仍需人工資料。

## 現況

M1 管線已具備：`data:fetch` → `data:build`（內含驗證，失敗不寫檔）→ `data:validate`；`meta.json` 已記錄上游版本（drop-data 的 hash、items 的 commit sha）；`deploy.yml` 會在 `main` 更新時部署到 Pages。

## 方案比較

| 方案                          | 做法                                                                                                                       | 優點                                                         | 缺點                                                                                                                 |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| **A. 每週開 PR（建議）**      | cron 跑 fetch/build/validate；有變動才用 `peter-evans/create-pull-request` 開 PR；CI 通過後人工或自動合併 → 觸發既有的部署 | 有審查關卡與歷史；壞資料不會直接上線；與現有 PR＋CI 流程一致 | 需要手動按合併（或另設自動合併）                                                                                     |
| B. 每週直接 commit 到 main    | 同上但 `git push`                                                                                                          | 全自動                                                       | 繞過 PR；用預設 `GITHUB_TOKEN` 推送**不會**觸發其他 workflow（deploy 不會跑），要改用 PAT 或在同一個 workflow 內部署 |
| C. 部署時才產生資料、不進版控 | deploy workflow 每週＋每次 push 都執行 `data:update`                                                                       | repo 不會膨脹                                                | 沒有歷史與 diff；驗證缺少「上一版」基準（筆數驟降檢查失效），需另存基準                                              |

「persist 層」就是 git 本身（方案 A/B）：`public/data` 已進版控，成功的更新 = 一次 commit。

## 需要注意的事實與風險

- `schedule` 只會在預設分支執行；公開 repo 超過 60 天沒有活動，GitHub 會停用排程 workflow（需要定期有 commit 或手動重新啟用）。
- 更新前先比對：drop-data 的 `info.json` hash 與 items 的 `git ls-remote` sha，與已提交的 `meta.json` 相同就跳過，避免無意義的 PR。`data:fetch` 已有不吃 API 配額的 `git ls-remote` 備援。
- 驗證失敗（筆數驟降、重複列、欄位缺失）時 workflow 會失敗，不會產生 PR／部署，這是設計目的。
- 人工資料（`data-src/vendors.manual.json`）：上游收錄後會與人工資料重複。建議之後加一個檢查，偵測「人工項目的名稱已有上游商人資料」並提醒移除。
- 資料量：每次變動約 +0.5 MB（壓縮後）；每週一次一年約 25 MB，可接受。每次執行下載約 25 MB 原始檔，Actions 免費額度足夠。
- 需要的 repo 設定：Settings → Actions → General → 允許 workflow 建立 PR（方案 A）。
- **我沒有在你的 repo 實際執行過排程**；以上是依 GitHub Actions 行為與目前管線所做的評估，實作時需要實測一次（可先用 `workflow_dispatch` 手動觸發）。

## 建議的後續工作（需你同意才做）

1. `scripts/checkUpstream.ts`：比對上游版本，輸出「有／無變動」。
2. `.github/workflows/update-data.yml`：cron 週一一次＋`workflow_dispatch`；無變動即結束；有變動就 `data:update` → 開 PR。
3. 人工資料重複的提醒檢查。
