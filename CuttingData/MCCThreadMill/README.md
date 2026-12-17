# MCC Thread Mill 正式選型頁

從 Cutting Data 的 MCC Thread Mill 卡片即可進入 `CuttingData/MCCThreadMill/index.html`。`Machining/Threading` 提供應用、牙系、尺寸與材料初篩，並以 `mode/side/standard/threadId/insertId/material` 帶入原表的牙規、刀片基本型與材料。未選材料時僅查牙規及刀座，不預設牌號。

提供內／外牙的雙向查詢：依牙規找刀片、依刀片反查牙規，以及站內型錄頁碼與選型摘要複製。原本的測試樣板僅保留版面供比較，資料與查詢核心統一使用本資料夾。

資料來源為 Nine9 官方 **Quick Pick for MCC Thread Insert，202604**：6 頁、273 個內／外牙規記錄、17 個刀片、476 組配對。原始來源網址、PDF SHA256 與每筆來源頁碼保留在 `data.js`。

使用者下載的原始 PDF 存放於正式產品資源位置 `Products/MCCThreadMill/downloads/Quick_Pick_for_MCC_Thread_insert.pdf`。頁首、來源頁碼及複製摘要皆使用這份站內 PDF，不導向外部網站；`source.originalUrl` 僅供維護溯源。已確認下載檔案與抽取資料的來源 SHA256 完全一致。日後更新型錄時需同步更新站內 PDF、選型資料及來源版次。

- `data.js`：型錄逐表抽取的唯一選型資料，不套用舊 NC 工具的螺距範圍推算。
- `core.js` 負責正反查和材料對照。`MCC Threading Mill.xlsx` 列出 17 款基本型各自的 NC2032（-32，TiAlN）與 XP9000（-00，無鍍層）版本。
- `sources/MCC-Mill-p092-097.pdf` 是 2025–2026 年版主型錄節錄。第 95 頁列出 9 款基本型的刀座、訂購碼和六刃規格。第 96 頁刀桿表與 `Catalog/deburring.js` 共用，照印刷欄保留 L1、L2 和 L，不從料號推算深度。
- 第 97 頁下方 55°／60° 銑牙表提供六種材料的牌號、Vc 與 fz。淬硬鋼僅適用 HRC < 50。462 組可按名義刀徑與六刃換算轉速和周刃進給，刀具中心圓弧插補須另行補正。55° PT 進刀方向另洽原廠。
- 6 款 UNC 專用刀片及 2 款 NPT 刀片共 14 組配對可查牌號及系列範圍。第 95 頁未列其刀座、訂購碼與刃數，先停用換算，待原廠補充。
- `app.js`：操作流程與共用頁首／頁尾載入。
- `tools/extract-quick-pick.py`：202604 六頁版的合併儲存格抽取腳本。
- `tests/selector.test.js`：獨立 PDF 基準列、資料完整性及正反查測試。

驗證：

```powershell
node --test CuttingData/MCCThreadMill/tests/selector.test.js
```

需要重建時，以有 `pdfplumber` 的 Python 執行：

```powershell
python CuttingData/MCCThreadMill/tools/extract-quick-pick.py --source <官方PDF本機路徑>
```

腳本只適用上述版次與表格結構。型錄更新時，需重新確認版次、版面與測試。未列入此版的配對只表示尚無原表依據，不能據此宣告無法加工。實際伸出量、牙深及干涉須另行核對，本頁不產生 NC 程式。
