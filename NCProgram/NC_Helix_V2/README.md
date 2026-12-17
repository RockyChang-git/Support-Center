# NC Helix Drill V2.0 Beta

[開啟繁中工作區](./index.html?lang=zh-TW) · [查看內部供液刀具 99323-012-1525](./index.html?lang=zh-TW&coolant=internal&tool=99323-012-1525) · [V1.0](../NC_Helix/index.html?lang=zh-TW)

請以 Support Center 根目錄啟動靜態伺服器。未提供條件時載入單孔範例，網址指定刀具時只帶入已提供的資料。切換語言可保留目前設定與已產生的程式。

## 操作

- 點剖視圖的孔徑或深度，在畫布上輸入數值。鍵盤可用 Tab 選取標註，Enter 開啟或確認，Esc 取消。第一段孔徑採用現有 NC 刀具資料表的範圍。
- 在 3D 畫面拖曳或按方向鍵旋轉，按 Home 或雙擊還原視角。「剖開工件」沿孔心切開工件，剖面會隨刀具移動更新。「刀路」可隱藏藍色的刀具中心線與橘色定位點。
- 拖曳進度或按播放，3D、剖視和俯視共用同一位置。兩段加工可分段查看。手機捲過預覽後，工具列會顯示返回刀路的按鈕。
- 點畫布下方的指令可跳到對應刀位。產生 NC 後按「模擬此段」，只回放最新程式中與目前參數相符的加工段，並顯示原程式行號。未產生或刀路不符時顯示「預覽」。
- [開啟剖切範例](./index.html?lang=zh-TW&tool=99321-016-2030&coolant=external&diameter=20&depth=12&material=hardened&cutaway=1&progress=58)。網址可用 `progress=0` 到 `100` 指定起始進度、`cutaway=1` 開啟剖切、`model=cad` 選擇原廠包絡。開啟時保持暫停。
- 「依孔選刀」採用切削資料頁的單孔篩選。選取後由 NC 工具更新切削條件。「型錄對照」只供查核，保留原本 NC 設定。以 99323-012-1525、Ø20、0.25% C 為例，NC 的 Vc 為 120，切削資料表為 200 m/min，使用前須核對適用資料。

## 資料與限制

V2.0 Beta 與 [V1.0](../NC_Helix/) 共用刀具、切削參數與 NC 產生器。本站切削資料頁提供依孔選刀和型錄對照。canvas.js 負責投影、播放與就地編輯，studio.js 負責屬性欄的操作與額外三語文案。

### 刀路與工件

- `nc-motion.js` 以 [CNC GCode Tools](https://github.com/jeyeager65/cnc-gcode-tools/tree/b7323fba802276c75a58f9707dc88615dabbea9d) 的 GCodeParser 解析加工段，`machining-3d.js` 用 StockSimulator 的高度網格繪製去料。隨附版本包含 G0 部分行程的去料警示修正及柄徑資料支援，保留 [MIT 授權](./vendor/cnc-gcode-tools/LICENSE.txt)。
- 從工件表面上方 2 mm 開始，顯示進刀、螺旋下降、清底、回中心與退刀。工件依刀徑以平底圓柱掃掠近似。兩段加工的第二段帶入第一段的孔，預孔擴孔以貫穿預孔示意。材料網格、刀刃自轉及播放時間僅供觀察。未驗證換刀、控制器、補正、干涉或實機安全。
- 超過 16 圈時縮短 3D 軌跡顯示範圍，剖視刻度則簡化為 16 圈。超過 256 圈時只顯示簡化的螺旋段。若無 WebGL，仍可用剖視和俯視。這些限制不改動 NC 輸出。
- 在本目錄執行 `node nc-motion.test.cjs`，以現有程式產生器檢查三種模式、行號、座標、清底、退刀及倒轉。

### 原廠 STEP

從 [Nine9 NC Helix Drill](https://nine9.jic-tools.com.tw/nc-helix-drill.htm) 的 [CAD Drawings](https://nine9.jic-tools.com.tw/cad-drawings.htm) 取得 99321 六款、99323 五款。選好料號可按 STEP 下載該款原檔。原廠檔案是刀具的旋轉包絡，未分件描述刀片、螺絲及排屑槽。「刀具示意」由 `cutter-mesh.js` 依刀徑及系列繪製，供辨識外形，不能據此量測。

模型已離線轉檔，刀尖對齊 Z=0。`cad-loader.js` 依所選料號從 `models/` 載入網格，最多快取三款。部署時需保留網格與 `vendor/`，無須載入 STEP 轉檔工具。
