# 資料契約（public/data）

型別定義在 `src/core/types.ts`（唯一事實來源）。改欄位時：提高 `SCHEMA_VERSION`、更新本文件與 `validate`。

| 檔案           | 內容                                                                   |
| -------------- | ---------------------------------------------------------------------- |
| `items.json`   | `Item[]`：id（uniqueName）、name、category、type、dropKeys、parentIds? |
| `recipes.json` | `Record<itemId, Recipe>`：元件（id/count）、buildPrice、buildTime(秒)… |
| `sources.json` | `Record<dropKey, DropSource[]>`：掉落來源                              |
| `meta.json`    | 資料版本、上游 hash/sha、筆數統計                                      |

## 重要語意

- **item ↔ source 的連接**：`Item.dropKeys` 的每個值，就是 `sources.json` 的 key。零件（如 `Chassis`）名稱不唯一，所以掉落表用的是藍圖名稱（`Excalibur Chassis Blueprint`），由上游 `drops[].type` 提供。顯示零件時請搭配 `parentIds` 區分。
- **chance 是上游原值（百分比）**。不得換算或四捨五入。部分儲物箱的 chance 會 > 100（例如 154.88），UI 必須原樣顯示並標註「來源資料原值」。
- **quantity**：來自 `10X ` 之類的前綴，是單次掉落數量，不是機率的一部分。
- **敵人藍圖表**：`enemyItemDropChance` 與 `enemyBlueprintDropChance` 為上游分別提供的兩個機率欄位，含義待 M3 設計排序時再確認，在此之前不得相乘或合併。
- **商人（kind: 'vendor'）**：聲望兌換與虛空商人。`cost` 是花費陣列（聲望商人為 `standing`；Baro Ki'Teer 為 `ducats` + `credits`）；`rank` 是所需階級；`mode` 是組織／商人群組；`chance` 固定為 100，**不是機率，UI 不得顯示**。`blueprint: true` 表示商人賣的是該素材的藍圖（如 `Axidrol Alloy X20 Blueprint`），需再製作；`availability: 'rotating'` 表示庫存輪替（Baro），以遊戲內為準。
- **未對上的名稱**：掉落表中沒有對應物品的名稱（Mod、Credits、Endo…）不會輸出，數量記錄在 `meta.stats.unmatchedDropNames`。

## 範圍外（第一版）

- Mod 掉落（`modLocations`、`enemyModTables`）。
- 零件本身的製作材料：上游 `warframe-items` 沒有提供（如 Excalibur Chassis 的製作素材）。

## Baro Ki'Teer 與人工資料

兩個上游都沒有 Baro Ki'Teer 的庫存與價格（`warframe-drop-data` 只有聲望商人，`warframe-items` 僅在描述中提到他）。這類資料放在 `data-src/vendors.manual.json`，格式與規則見 `data-src/README.md`。對不上物品名稱時 `data:build` 會失敗。

## 更新流程

```
npm run data:update     # = data:fetch + data:build（build 內含驗證，失敗不寫檔）
npm run data:validate   # 單獨驗證 public/data
```
