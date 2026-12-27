# data-src/

人工維護的資料來源（會進版控）。與 `raw/`（上游下載、不進版控）不同。

## vendors.manual.json

上游沒有的商人販售資料，例如虛空商人 Baro Ki'Teer（Ducats + Credits）。

```json
{
  "offers": [
    {
      "vendor": "Baro Ki'Teer",
      "group": "Void Trader",
      "availability": "rotating",
      "item": "<與 items.json 完全相同的物品名稱>",
      "cost": [
        { "currency": "ducats", "amount": 0 },
        { "currency": "credits", "amount": 0 }
      ],
      "source": "https://wiki.warframe.com/…（必填：可查證的出處）"
    }
  ]
}
```

（上面的 0 只是格式示意，amount 必須為正整數；請填入有出處的實際數字。）

規則：

- **`source` 必填**，且必須是 http(s) 網址（官方 Wiki 或遊戲內畫面的公開說明）；缺少時 `data:build` 會失敗。數字不得憑印象填寫。
- `item` 可以是物品名稱，或零件的掉落表慣例名稱（例如 `Brysko Chassis Blueprint`、主藍圖為 `Brysko Blueprint`）。
- 上游收錄同一筆資料後，請移除對應的人工資料，避免重複。
- `item` 必須對得上 `items.json` 的名稱或 dropKey，對不上會讓 `data:build` 失敗（多半是拼字問題）。
- `availability`：常駐販售用 `always`；庫存輪替（如 Baro）用 `rotating`，UI 會提示以遊戲內為準。
- Baro 每次來訪庫存不同，這裡記錄的是「他曾販售過」的品項，而非這週一定有。
