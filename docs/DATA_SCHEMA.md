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

- 外觀類物品（Skins、Sigils、Glyphs）：商人販售的約 430 筆外觀商品不納入。
- 零件本身的製作材料：上游 `warframe-items` 沒有提供（如 Excalibur Chassis 的製作素材）。

## 中文名稱（`Item.names`）

- 來源：`warframe-items` 的 `data/json/i18n/tc.json`（台灣官方繁中）與 `zh.json`（中國官方簡中），皆為遊戲內字串，以 `uniqueName` 對應。
- `names.tc`＝台灣譯名；`names.zh`＝中國譯名經 OpenCC（cn→tw）轉成**繁體字**。兩地譯名常不同（約三分之一），例如 Molt Augmented：tc「蛻變賜力」、zh「蛻化·升騰」，所以兩套都保留供搜尋。
- 與回退值相同的欄位不儲存（tc 與英文相同、zh 與 tc 相同）。前端回退順序：`zh → tc → 英文`、`tc → 英文`。
- 零件只存零件本身的名稱（如「機體」），完整名稱由前端組合成「成品＋零件」（`Excalibur 機體`）。
- 搜尋會忽略空白與標點：官方簡中名稱常含間隔號（`蜕化·升腾`），使用者不會輸入它。
- 目前不支援直接輸入簡體字搜尋（輸入需為繁體字）。

## 納入的分類與比對規則

- 分類：戰甲、各類武器、Archwing、護衛、寵物、Railjack、資源、雜項、零件、裝備，以及 **Mods、Arcanes**（M1 回修加入：商人販售的大宗是 Mod 與奧祕）。
- **去重**：上游「敵人→物品」與「物品→敵人」是同一批事實的兩種索引，合併為一筆，並保留任一邊提供的額外機率欄位。`validate` 會擋下身分相同的重複列。
- **名稱比對**：先精確比對，失敗才用不分大小寫比對（例如 drop-data 的 `Path of Statues` 對 items 的 `Path Of Statues`），且只在唯一對應時採用。商人的增幅 Mod 商品會去除尾端的 `(戰甲名稱)`。
- **零件的掉落名稱**：上游有 `drops` 時以它為準；沒有（新內容）時，以「成品名稱＋零件名稱」推出 `Brysko Chassis Blueprint`／`Brysko Blueprint` 這類慣例名稱，讓人工清單與日後上游補上的資料都能對上。

## 上游尚未收錄的新內容

遊戲更新後，`warframe-drop-data` 與 `warframe-items` 的更新速度不同步（例如 Update 45 的 Brysko：`warframe-items` 已有戰甲本身，`warframe-drop-data` 沒有任何掉落或商人資料）。這類缺口用 `data-src/vendors.manual.json` 補，**每一筆都必須附 `source` 出處網址**，見 ADR 0004。

## Baro Ki'Teer 與人工資料

兩個上游都沒有 Baro Ki'Teer 的庫存與價格（`warframe-drop-data` 只有聲望商人，`warframe-items` 僅在描述中提到他）。這類資料放在 `data-src/vendors.manual.json`，格式與規則見 `data-src/README.md`。對不上物品名稱時 `data:build` 會失敗。

## 更新流程

```
npm run data:update     # = data:fetch + data:build（build 內含驗證，失敗不寫檔）
npm run data:validate   # 單獨驗證 public/data
```
