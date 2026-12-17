/* 螺旋鑽孔及螺紋銑刀以英文為原稿，依序提供繁中與日文。
 * 動態結果只翻譯標籤，保留型錄料號、尺寸及原始精度。 */
(() => {
  'use strict';
  const api = window.NINE9_I18N;
  const tr = text => api.translate(text);
  api.register({
    "Series grade · confirm this insert": ["系列牌號參考 · 此款刀片待確認","シリーズ参考材種 · このインサートは要確認"],
    "Check the hole diameter and material.": ["請核對孔徑與工件材料。","穴径と被削材を確認してください。"],
    "Choose a work material": ["請選擇工件材料","被削材を選択"],
    "Alloy steel": ["合金鋼","合金鋼"],
    "Non-ferrous metal": ["非鐵金屬","非鉄金属"],
    "Hardened steel · < 50 HRC": ["淬硬鋼（HRC < 50）","焼入れ鋼（HRC < 50）"],
    "Uncoated": ["無鍍層","コーティングなし"],
    "Steel shank": ["鋼柄","鋼シャンク"],
    "Carbide shank": ["碳化鎢柄","超硬シャンク"],
    "Holder options": ["可選刀桿","対応ホルダ"],
    "L1 and L are catalog dimensions. Check thread depth, overhang and clearance separately.": ["L1 與 L 為型錄尺寸。牙深、伸出量與干涉間隙須另行確認。","L1 と L はカタログ寸法です。ねじ深さ、突出し長さ、干渉の有無は別途ご確認ください。"],
    "View the grade and cutting ranges.": ["查看牌號與切削範圍。","材種と切削条件の範囲を表示します。"],
    "Confirm the holder, order code and flute count for this insert. The values are for the thread milling family only.": ["此款刀片的刀桿、訂購碼與刃數待原廠確認。數值僅供銑牙系列參考。","このインサートのホルダ、注文コード、刃数はメーカー確認待ちです。数値はねじ切りシリーズ共通の参考値です。"],
    "F is the feed at the cutting edge. Apply circular interpolation compensation separately for the tool center.": ["F 為周刃進給。內外牙的刀具中心進給須另做圓弧插補補正。","F は刃先での送り速度です。内ねじ・外ねじの工具中心の送りは円弧補間に合わせて別途補正してください。"],
    "55° PT is an exception. Confirm the cutting direction with Nine9.": ["55° PT 不適用一般進刀方向，請洽 Nine9 確認刀路。","55° PT は例外です。加工方向は Nine9 にご確認ください。"],
    "Nine9 recommends upward and outward thread milling. Check tool reach and clearance.": ["Nine9 建議由下往上、向外銑牙。請另行確認刀具可達深度與間隙。","Nine9 は下から上へ、外向きのねじ切りを推奨します。工具の到達深さとすきまをご確認ください。"],
    "Quick Pick lists the thread and insert pairs. Grades and cutting ranges follow the 55° and 60° thread milling table on p. 97.": ["牙規與刀片按 Quick Pick 配對。牌號與切削範圍取自型錄第 97 頁的 55°／60° 銑牙表。","ねじとインサートは Quick Pick 掲載の組み合わせです。材種と切削条件はカタログ 97 ページの 55°／60° ねじ切り表に基づきます。"],
    "NC Helix Drill | Hole Setup": ["NC Helix Drill｜孔加工設定","NC Helix Drill｜穴加工の設定"],
    "NC HELIX DRILL · HOLE SETUP": ["NC HELIX DRILL · 孔加工設定","NC HELIX DRILL · 穴加工の設定"],
    "Build your hole setup.": ["設定孔加工條件","穴加工の条件設定"],
    "Choose a cutter. Understand the motion. Get your cutting values.": ["選擇刀具、查看運動軌跡，取得切削數值。","工具を選び、軌跡と切削条件を確認します。"],
    "Source tables ↗": ["原始表格 ↗","元の条件表 ↗"],
    "Machining conditions": ["加工條件","加工条件"],
    "Reset setup": ["重設條件","設定をリセット"],
    "Start your setup": ["設定方式","設定方法"],
    "Find a cutter": ["尋找刀具","工具を探す"],
    "I have a cutter": ["已有刀具","手持ちの工具を使う"],
    "Define the hole": ["孔尺寸","穴寸法の指定"],
    "Single hole": ["單孔","単一穴"],
    "Hole diameter": ["孔徑","穴径"],
    "Tool-tip depth": ["刀尖深度","刃先の深さ"],
    "Workpiece material": ["工件材料","被削材"],
    "Coolant available": ["冷卻方式","給油方式"],
    "Through coolant": ["內冷","内部給油"],
    "External coolant": ["外冷","外部給油"],
    "Work surface Z0 → programmed tool-tip depth. Breakthrough travel is a separate setup decision.": ["由工件表面 Z0 量至程式指定的刀尖深度。貫穿行程請另行設定。","ワーク表面 Z0 からプログラム上の刃先位置までの深さです。貫通時の突き抜け量は別途設定してください。"],
    "Choose a cutter": ["選擇刀具","工具を選択"],
    "Your cutter part number": ["現有刀具料號","手持ち工具の品番"],
    "No listed cutter fits this diameter, depth and coolant combination. Adjust the hole requirements.": ["目前沒有同時符合孔徑、深度和冷卻方式的刀具，請調整條件。","指定の穴径・深さ・給油方式に適合する工具がありません。加工条件を変更してください。"],
    "Set cutting values": ["設定切削參數","切削条件の設定"],
    "Spindle power · selects catalog Pitch": ["主軸功率 · 選用型錄每圈下降量","主軸出力 · カタログのピッチを選択"],
    "< 12 kW · Lower Pitch": ["< 12 kW · 較小下降量","< 12 kW · 小ピッチ"],
    "12–20 kW · Medium Pitch": ["12–20 kW · 中等下降量","12–20 kW · 中ピッチ"],
    "> 20 kW · Higher Pitch": ["> 20 kW · 較大下降量","> 20 kW · 大ピッチ"],
    "Active teeth": ["有效齒數","有効刃数"],
    "z · confirm": ["z · 請確認","z · 要確認"],
    "Cutting speed": ["切削速度","切削速度"],
    "Feed per tooth": ["每齒進給","1 刃当たりの送り"],
    "Drop per orbit": ["每圈下降量","1 周当たりの下降量"],
    "Restore suggested values": ["還原建議值","推奨値に戻す"],
    "fz is in mm/tooth. Confirm the number of active teeth for your assembled cutter.": ["fz 單位為 mm/tooth。請確認刀具組裝後的有效齒數。","fz の単位は mm/tooth です。組み付けた工具の有効刃数を確認してください。"],
    "Catalog hole-depth limits are screening values. Confirm holder reach, overhang and coolant before use.": ["型錄孔深上限用於初篩。使用前請確認刀柄可達長度、突出量及冷卻方式。","カタログの穴深さ上限は一次選定用です。使用前にホルダの到達長さ、突出し量、給油方式を確認してください。"],
    "Your machining setup": ["加工設定","加工条件"],
    "Live calculation": ["即時計算","リアルタイム計算"],
    "Spindle speed": ["主軸轉速","主軸回転速度"],
    "Feed rate": ["進給速度","送り速度"],
    "Center-path radius R": ["中心軌跡半徑 R","工具中心軌跡の半径 R"],
    "Tool-tip target Z": ["刀尖目標 Z","刃先の目標 Z"],
    "Input P": ["輸入 P","入力 P"],
    "Actual P": ["實際 P","実際の P"],
    "Orbits": ["圈數","周回数"],
    "Understand the motion": ["加工運動示意","加工動作の確認"],
    "Diagram view": ["視圖","表示方向"],
    "Top view": ["俯視圖","上面図"],
    "Helix section": ["螺旋剖面","ヘリカル断面図"],
    "Center path": ["中心軌跡","中心軌跡"],
    "Cutter": ["刀具","工具"],
    "Trace the path": ["查看路徑","軌跡をたどる"],
    "Play path": ["播放路徑","軌跡を再生"],
    "Top view uses the selected diameter ratio.": ["俯視圖依所選直徑比例繪製。","上面図では選択した直径比を使用します。"],
    "Copy setup": ["複製設定","設定をコピー"],
    "Calculation & source": ["計算方式與來源","計算方法と出典"],
    "The depth is distributed over complete orbits. The diagram describes helical entry; bottom finishing and controller-specific NC settings need a separate check.": ["總深度平均分配到整圈。圖示說明螺旋切入，孔底精修及控制器專用的 NC 設定需另行確認。","深さを整数の周回数で均等に分割します。図はヘリカル切込みの模式図です。穴底の仕上げと制御装置ごとの NC 設定は別途確認してください。"],
    "Open NC Program generator ↗": ["開啟 NC 程式產生器 ↗","NC プログラム生成ツールを開く ↗"],
    "Copy the setup above to use in the generator.": ["將上方設定複製到程式產生器使用。","上記の設定をコピーして生成ツールで使用してください。"],
    "View results ↓": ["查看結果 ↓","結果を見る ↓"],
    "MCC Thread Mill | Insert Selector": ["MCC Thread Mill｜刀片選型","MCC Thread Mill｜インサート選定"],
    "MCC THREAD MILL · INSERT SELECTION": ["MCC THREAD MILL · 刀片選型","MCC THREAD MILL · インサート選定"],
    "Start with the thread.": ["從螺紋規格開始","ねじ規格から選定"],
    "Find a listed insert, or check the threads for an insert you already have.": ["依螺紋查詢刀片，或以現有刀片反查適用的螺紋。","ねじからインサートを選ぶか、手持ちのインサートから対応するねじを検索できます。"],
    "Selection conditions": ["選型條件","選定条件"],
    "Selection direction": ["查詢方式","検索方法"],
    "View matches": ["查看配對","候補を見る"],
    "↑ Back to matches": ["↑ 返回配對清單","↑ 候補一覧に戻る"],
    "Other matching standards": ["其他牙系有符合的尺寸","別規格の該当サイズ"],
    "This size is listed under a different standard. Select a suggested size to see the matching inserts.": ["其他牙系有符合的尺寸。請點選建議尺寸，查看對應刀片。","別の規格に該当するサイズがあります。候補のサイズを選択すると対応インサートを確認できます。"],
    "Choose a listed size": ["快選表列尺寸","掲載サイズを選択"],
    "By thread": ["依螺紋查詢","ねじから探す"],
    "By insert": ["依刀片查詢","インサートから探す"],
    "01 · Application": ["01 · 加工用途","01 · 加工用途"],
    "Internal": ["內螺紋","めねじ"],
    "External": ["外螺紋","おねじ"],
    "Find an insert": ["搜尋刀片","インサートを検索"],
    "02 · Insert model": ["02 · 刀片型號","02 · インサート型番"],
    "02 · Thread standard": ["02 · 螺紋標準","02 · ねじ規格"],
    "Find a size": ["搜尋尺寸","サイズを検索"],
    "e.g. M6 × 1 or 1/4-20": ["例如 M6 × 1 或 1/4-20","例 M6 × 1 または 1/4-20"],
    "Filters the listed sizes for your application and standard.": ["依加工用途與標準篩選表列尺寸。","加工用途と規格に合わせて掲載サイズを絞り込みます。"],
    "03 · Thread size & pitch": ["03 · 螺紋尺寸與螺距","03 · ねじサイズとピッチ"],
    "Reset selection": ["重設選型","選定をリセット"],
    "SOURCE": ["資料來源","出典"],
    "MATCHED IN QUICK PICK": ["Quick Pick 配對結果","Quick Pick の照合結果"],
    "Listed inserts": ["表列刀片","掲載インサート"],
    "Filter listed threads": ["篩選表列螺紋","掲載ねじを絞り込む"],
    "Show more sizes": ["顯示更多尺寸","他のサイズを表示"],
    "No matching entry in this edition of Quick Pick. Try another size or clear the search. An unlisted combination needs confirmation.": ["本版 Quick Pick 沒有符合的項目。請嘗試其他尺寸或清除搜尋條件。未列出的組合需要確認。","この版の Quick Pick に該当する項目がありません。他のサイズを試すか、検索条件を消去してください。記載のない組み合わせは確認が必要です。"],
    "Your selection": ["選型結果","選定結果"],
    "Check source ↗": ["核對來源 ↗","出典を確認 ↗"],
    "INSERT MODEL": ["刀片型號","インサート型番"],
    "Insert diameter ØD": ["刀片直徑 ØD","インサート径 ØD"],
    "Thread form": ["螺紋形式","ねじ形状"],
    "Application diagram · not to scale": ["加工示意圖 · 非等比例","加工模式図 · 縮尺は任意"],
    "This is a listed thread–insert pairing. Holder fit, reach, machining depth and cutting conditions still need to be confirmed.": ["此螺紋與刀片配對已列於表中。刀柄配合、可達長度、加工深度及切削條件仍需確認。","掲載されたねじとインサートの組み合わせです。ホルダとの適合、到達長さ、加工深さ、切削条件は別途確認してください。"],
    "Copy selection": ["複製選型","選定結果をコピー"],
    "Use this tool to find thread–insert pairings listed in Quick Pick. Check holder fit, reach and cutting conditions for your setup.": ["依 Quick Pick 所列的配對查詢螺紋與刀片。請確認實際刀柄配合、可達長度及切削條件。","Quick Pick に記載されたねじとインサートの組み合わせを検索できます。ホルダとの適合、到達長さ、切削条件を確認してください。"],
    "e.g. R06005-05010": ["例如 R06005-05010","例 R06005-05010"],
    "e.g. M6 × 1": ["例如 M6 × 1","例 M6 × 1"],
    "03 · Thread standard": ["03 · 螺紋標準","03 · ねじ規格"],
    "No listed insert": ["沒有表列刀片","掲載インサートなし"],
    "All listed standards": ["所有表列標準","掲載規格すべて"],
    "No listed standard": ["沒有表列標準","掲載規格なし"],
    "Shows this insert’s listed thread standards.": ["顯示此刀片表列的螺紋標準。","このインサートに対応する掲載ねじ規格を表示します。"],
    "No size listed for this search": ["沒有符合的表列尺寸","該当する掲載サイズなし"],
    "Internal thread": ["內螺紋","めねじ"],
    "External thread": ["外螺紋","おねじ"],
    "0 restored matches": ["連結配對結果 0 筆","リンクに一致する組み合わせ 0 件"],
    "REVERSE LOOKUP": ["依刀片反查","インサートから逆引き"],
    "Listed thread sizes": ["表列螺紋尺寸","掲載ねじサイズ"],
    "No insert selected": ["尚未選擇刀片","インサート未選択"],
    "Choose a listed size to inspect the pairing.": ["請選擇表列尺寸查看配對。","掲載サイズを選んで組み合わせを確認してください。"],
    "Select an insert to inspect this pairing.": ["請選擇刀片查看配對。","インサートを選択して組み合わせを確認してください。"],
    "Choose a listed condition or reset the selection.": ["請選擇表列條件或重設選型。","掲載条件を選択するか、選定をリセットしてください。"],
    "Selection copied.": ["已複製選型結果。","選定結果をコピーしました。"],
    "Copy is unavailable. You can select the displayed values.": ["無法複製，請直接選取畫面上的數值。","コピーできません。表示された値を選択してください。"],
    "Holder fit, reach, machining depth and cutting conditions still need confirmation.": ["請另行確認刀柄配合、可達長度、加工深度及切削條件。","ホルダとの適合、到達長さ、加工深さ、切削条件は別途確認してください。"],
    "M · Metric coarse": ["M · 公制粗牙","M · メートル並目"],
    "MF · Metric fine": ["MF · 公制細牙","MF · メートル細目"],
    "UNC · Unified coarse": ["UNC · 統一粗牙","UNC · ユニファイ並目"],
    "UNF · Unified fine": ["UNF · 統一細牙","UNF · ユニファイ細目"],
    "UNEF · Unified extra fine": ["UNEF · 統一極細牙","UNEF · ユニファイ極細目"],
    "Tapered thread": ["錐螺紋","テーパねじ"],
    "Parallel thread": ["平行螺紋","平行ねじ"],
    "Tapered": ["錐形","テーパ"],
    "Parallel": ["平行","平行"],
    "Carbon steel": ["碳鋼","炭素鋼"],
    "Low alloy steel": ["低合金鋼","低合金鋼"],
    "High alloy steel": ["高合金鋼","高合金鋼"],
    "Stainless steel": ["不鏽鋼","ステンレス鋼"],
    "Cast iron": ["鑄鐵","鋳鉄"],
    "Aluminium": ["鋁","アルミニウム"],
    "Copper": ["銅","銅"],
    "Nickel alloy": ["鎳合金","ニッケル合金"],
    "Titanium": ["鈦","チタン"],
    "Hardened steel": ["淬硬鋼","焼入れ鋼"],
    "Your tool": ["現有刀具","手持ち工具"],
    "Screw-fit cutter · through coolant. Catalog upper limit; confirm extension-bar reach, overhang and interference.": ["螺鎖式刀具 · 內冷。深度為型錄上限，請確認延長桿可達長度、突出量及干涉。","ねじ込み式工具 · 内部給油。深さはカタログ上限です。延長バーの到達長さ、突出し量、干渉を確認してください。"],
    "Cylindrical shank · external coolant. Catalog maximum drilling depth; confirm actual tool reach.": ["直柄 · 外冷。深度為型錄最大鑽孔深度，請確認刀具實際可達長度。","ストレートシャンク · 外部給油。深さはカタログの最大穴深さです。実際の工具到達長さを確認してください。"],
    "Select a matching cutter to see its setup.": ["選擇符合的刀具以查看設定。","適合工具を選択すると設定を表示します。"],
    "Center orbit · CCW (counterclockwise). D / Dc shown to scale; cutter orientation is schematic.": ["中心軌跡 · CCW（逆時針）。D / Dc 依比例顯示，刀具方向為示意。","中心軌跡 · CCW（反時計回り）。D / Dc は実際の比率を示し、工具の向きは模式的に示します。"],
    "Helical-motion schematic. Holder length and bottom finishing are not shown.": ["螺旋運動示意。圖中省略刀柄長度及孔底精修。","ヘリカル動作の模式図です。ホルダ長と穴底仕上げは省略しています。"],
    "Choose your cutter": ["請選擇刀具","工具を選択してください"],
    "Start with the hole requirements and select a listed cutter.": ["請先設定孔加工需求，再選擇表列刀具。","穴加工の条件を設定し、掲載工具を選択してください。"],
    "Estimated setup": ["估算條件","推定条件"],
    "Check conditions": ["請檢查條件","条件を確認"],
    "Choose a matching cutter": ["請選擇符合的刀具","適合工具を選択"],
    "Check your setup values": ["請檢查設定值","設定値を確認"],
    "Choose valid hole and Pitch values to see the helical motion.": ["輸入有效孔尺寸及每圈下降量以查看螺旋運動。","正しい穴寸法とピッチを入力するとヘリカル動作を表示します。"],
    "Choose a cutter first.": ["請先選擇刀具。","先に工具を選択してください。"],
    "Custom values": ["自訂數值","手動設定値"],
    "Estimated starting values": ["估算起始值","推定初期値"],
    "Catalog starting values": ["型錄起始值","カタログ初期値"],
    "Custom values · manual setup": ["自訂數值 · 手動設定","手動設定値 · 手動入力"],
    "No catalog interval for this diameter. Enter your setup values.": ["此孔徑沒有可用的型錄區間，請自行輸入設定值。","この穴径にはカタログの対象範囲がありません。設定値を入力してください。"],
    "Choose a cutter that fits the hole diameter, depth and coolant.": ["請選擇符合孔徑、深度與冷卻方式的刀具。","穴径、深さ、給油方式に適合する工具を選択してください。"],
    "This cutter requires through coolant.": ["此刀具需要內冷。","この工具は内部給油が必要です。"],
    "This cutter requires external coolant.": ["此刀具需要外冷。","この工具は外部給油が必要です。"],
    "R = (D − Dc) / 2 · n = 1000 × Vc / (π × Dc) · F = n × fz × z. F uses the rounded spindle speed shown above.": ["R = (D − Dc) / 2 · n = 1000 × Vc / (π × Dc) · F = n × fz × z。F 採用上方四捨五入後的主軸轉速。","R = (D − Dc) / 2 · n = 1000 × Vc / (π × Dc) · F = n × fz × z。F には上記の四捨五入した回転速度を使います。"],
    "Manual values; no catalog interval is available.": ["手動設定，無可用型錄區間。","手動設定です。カタログの対象範囲がありません。"],
    "fz and Pitch are estimated starting values; verify them for your setup.": ["fz 與每圈下降量為估算起始值，請依實際設定核對。","fz とピッチは推定初期値です。実機の条件に合わせて確認してください。"],
    "Input values have been adjusted.": ["已調整輸入值。","入力値は調整済みです。"],
    "Formula ↗": ["公式 ↗","計算式 ↗"],
    "Pause path": ["暫停播放","再生を一時停止"],
    "Setup copied, including actual Pitch and source.": ["已複製設定，包含實際每圈下降量及來源。","実際のピッチと出典を含む設定をコピーしました。"],
    "Copy is unavailable in this browser. The setup values are shown above.": ["瀏覽器無法複製，請使用上方設定值。","このブラウザではコピーできません。上記の設定値を使用してください。"],
    "Depth": ["深度","深さ"],
    "Tool diameter": ["刀具直徑","工具径"],
    "Pitch": ["每圈下降量","ピッチ"],
    "Number of teeth must be a positive integer.": ["齒數必須為正整數。","刃数は正の整数を入力してください。"],
    "Maximum ramp angle must be between 0° and 90°.": ["最大斜降角需介於 0° 與 90° 之間。","最大傾斜角は 0° より大きく 90° 未満にしてください。"],
    "Minimum hole diameter": ["最小孔徑","最小穴径"],
    "Maximum hole diameter": ["最大孔徑","最大穴径"],
    "Maximum depth": ["最大深度","最大深さ"],
    "Maximum insert Pitch": ["刀片每圈最大下降量","インサートの最大ピッチ"],
    "Hole diameter must be larger than the tool diameter.": ["孔徑必須大於刀具直徑。","穴径は工具径より大きくしてください。"],
    "Hole diameter is below the tool range.": ["孔徑低於刀具適用下限。","穴径が工具の適用下限を下回っています。"],
    "Hole diameter exceeds the tool range.": ["孔徑超過刀具適用上限。","穴径が工具の適用上限を超えています。"],
    "Depth exceeds the catalog limit.": ["深度超過型錄上限。","深さがカタログ上限を超えています。"],
    "Tool diameter range is invalid.": ["刀具直徑範圍無效。","工具径の範囲が無効です。"],
    "Helix exceeds the 10,000-orbit calculation limit.": ["螺旋圈數超出 10,000 圈的計算上限。","計算上限の 10,000 周を超えています。"],
    "Actual Pitch exceeds the insert limit.": ["實際每圈下降量超過刀片上限。","実際のピッチがインサートの上限を超えています。"],
    "Actual ramp angle exceeds the tool limit.": ["實際斜降角超過刀具上限。","実際の傾斜角が工具の上限を超えています。"],
    "Spindle speed is outside the supported range.": ["主軸轉速超出支援範圍。","主軸回転速度が対応範囲外です。"],
    "Feed rate is outside the supported range.": ["進給速度超出支援範圍。","送り速度が対応範囲外です。"],
    "Calculated values exceed the supported range.": ["計算結果超出支援範圍。","計算結果が対応範囲外です。"],
    "Enter a valid hole diameter, cutter diameter and depth to display the machining geometry.": ["請輸入有效的孔徑、刀具直徑與深度以顯示加工圖。","正しい穴径、工具径、深さを入力すると加工図を表示します。"],
    "Set valid geometry and Pitch.": ["請設定有效尺寸與每圈下降量。","寸法とピッチを正しく設定してください。"],
    "Helical milling top view": ["螺旋銑削俯視圖","ヘリカル加工の上面図"],
    "Counterclockwise helical milling top view": ["逆時針螺旋銑削俯視圖","反時計回りのヘリカル加工の上面図"],
    "Helical milling side view": ["螺旋銑削側視圖","ヘリカル加工の側面図"],
    "Side projection · motion schematic": ["側視投影 · 運動示意","側面投影 · 動作模式図"],
    "Work surface · Z0": ["工件表面 · Z0","ワーク表面 · Z0"],
    "Confirm holder reach, active teeth, bottom strategy and controller settings.": ["請確認刀柄可達長度、有效齒數、孔底加工方式與控制器設定。","ホルダの到達長さ、有効刃数、穴底加工の方法、制御装置の設定を確認してください。"],
    "MCC Thread Mill | Quick Pick selection": ["MCC Thread Mill｜Quick Pick 選型","MCC Thread Mill｜Quick Pick 選定結果"],
    "NC Helix Drill | Single-hole setup": ["NC Helix Drill｜單孔設定","NC Helix Drill｜単一穴の設定"]
  }, (text, lang) => {
    if (lang === 'en') return;
    const zh = lang === 'zh-TW';
    let m;
    // Quick Pick 的螺紋形式、正查及反查結果，尺寸與刀片代號一律原樣保留。
    if (text.startsWith('fz ') && text.endsWith(' mm/tooth')) return text.replace('mm/tooth','mm／刃');
    if ((m = text.match(/^(\d+°) · (Tapered|Parallel)( thread)?$/))) return m[1]+' · '+tr(m[2]+(m[3] || ''));
    if ((m = text.match(/^(\d+°) (parallel|tapered) thread$/))) return m[1]+' '+tr(m[2]==='parallel'?'Parallel thread':'Tapered thread');
    if ((m = text.match(/^(Internal thread|External thread)(.*)$/))) {
      const side = tr(m[1]);
      const tail = m[2];
      if (tail === ' insert selection') return side+(zh?'刀片選型':'用インサートの選定');
      if (tail.startsWith(' application schematic.')) return side+(zh?'加工示意圖。藍色為工件，橘色為所選刀片。圖中未計算間隙或深度。':'の模式図です。青はワーク、オレンジは選択したインサートです。すきまや深さは計算していません。');
      return side+tail.replace('no matching size in this edition.',zh?'本版沒有符合的尺寸。':'この版に該当するサイズはありません。')
        .replace('No insert selected',tr('No insert selected'))
        .replace('. Choose a listed size to inspect the pairing.','。'+tr('Choose a listed size to inspect the pairing.'))
        .replace('. Select an insert to inspect this pairing.','。'+tr('Select an insert to inspect this pairing.'))
        .replace('. One insert is listed for this specification.',zh?'。此規格列出一款刀片。':'。この規格の掲載インサートは 1 種類です。')
        .replace(/\.$/,'。');
    }
    if ((m = text.match(/^(\d+) thread entries · (\d+) insert models$/))) return zh?`${m[1]} 筆螺紋規格 · ${m[2]} 款刀片`:`ねじ規格 ${m[1]} 件 · インサート ${m[2]} 種類`;
    if ((m = text.match(/^(Selected|Listed candidate) · (Quick Pick p\. \d+)$/))) return (m[1]==='Selected'?(zh?'已選擇':'選択中'):(zh?'表列候選':'掲載候補'))+' · '+m[2];
    if ((m = text.match(/^Show more sizes \((\d+) of (\d+)\)$/))) return tr('Show more sizes')+` (${m[1]} / ${m[2]})`;
    if ((m = text.match(/^(\d+) (size|insert|match)(?:s|es)?$/))) {
      const suffix = {size:[' 個尺寸',' サイズ'],insert:[' 款刀片',' 種類のインサート'],match:[' 筆配對',' 件が該当']};
      return m[1]+suffix[m[2]][zh?0:1];
    }
    if ((m = text.match(/^The supplied (.+?) could not be matched/))) return zh?`連結中的 ${m[1]} 無法對應表列組合。`:`リンクの ${m[1]} に一致する組み合わせがありません。`;
    // 螺旋鑽孔的型錄欄、估算區間、條件摘要及圖面。
    if ((m = text.match(/^(Carbon steel|Hardened steel) · (.+)$/))) return tr(m[1])+' · '+m[2];
    if ((m = text.match(/^Cutter (Ø[^ ]+) · (.*?) · (.*)$/))) return tr('Cutter')+' '+m[1]+' · '+tr(m[2])+' · '+m[3];
    if (text.startsWith('Hole Ø')) return text.replace('Hole',zh?'孔徑':'穴径');
    if (text.startsWith('Cutter Ø')) return text.replace('Cutter',tr('Cutter'));
    if (text.startsWith('Center orbit R ')) return text.replace('Center orbit',tr('Center path'));
    if ((m = text.match(/^([\d.]+) mm distributed over (\d+) complete orbits?\.$/))) return zh?`將 ${m[1]} mm 深度平均分配至 ${m[2]} 圈。`:`深さ ${m[1]} mm を ${m[2]} 周に均等に分割します。`;
    if ((m = text.match(/^([\d.]+°) ramp$/))) return (zh?'斜降角 ':'傾斜角 ')+m[1];
    if ((m = text.match(/^(Custom values|Estimated starting values|Catalog starting values) · (Ø.+)$/))) return tr(m[1])+' · '+m[2].replace(' column',zh?' 欄':' 列');
    if ((m = text.match(/^Table (\d+) ↗$/))) return `表 ${m[1]} ↗`;
    if ((m = text.match(/^Hole diameter (.+?) mm\. Cutter diameter (.+?) mm\..*radius (.+?) mm\.$/))) return zh?`孔徑 ${m[1]} mm，刀徑 ${m[2]} mm。刀具中心沿半徑 ${m[3]} mm 的圓逆時針移動。`:`穴径 ${m[1]} mm、工具径 ${m[2]} mm。工具中心は半径 ${m[3]} mm の円を反時計回りに移動します。`;
    if ((m = text.match(/^Illustrative projection.*Total depth (.+?) mm, (.+?) orbits, actual descent (.+?) mm per orbit\. Tool-tip position Z (.+?) mm\./))) return zh?`刀具中心螺旋軌跡投影。總深 ${m[1]} mm，共 ${m[2]} 圈，實際每圈下降 ${m[3]} mm。刀尖 Z ${m[4]} mm。圖中省略刀柄可達長度及孔底成形。`:`工具中心の螺旋軌跡の投影図。総深さ ${m[1]} mm、${m[2]} 周、実際の下降量は 1 周当たり ${m[3]} mm。刃先 Z ${m[4]} mm。ホルダの到達長さと穴底形状は省略しています。`;
    if ((m = text.match(/^P (.+?) mm \/ orbit$/))) return 'P '+m[1]+(zh?' mm／圈':' mm／周');
    if ((m = text.match(/^20 coils shown · actual (.+?) orbits/))) return zh?`顯示 20 圈 · 實際 ${m[1]} 圈 · 省略刀柄`:`20 周分を表示 · 実際は ${m[1]} 周 · ホルダ省略`;
    if ((m = text.match(/^(.+?) orbits · holder/))) return m[1]+(zh?' 圈 · 省略刀柄及孔底形狀':' 周 · ホルダと穴底形状を省略');
    if ((m = text.match(/^Linear estimate between (Ø.+?) and (Ø.+?) mm catalog columns\.$/))) return zh?`依型錄 ${m[1]} 和 ${m[2]} mm 欄線性估算。`:`カタログの ${m[1]} と ${m[2]} mm の列から線形補間。`;
    if ((m = text.match(/^Catalog (Ø.+?) mm column\.$/))) return zh?`型錄 ${m[1]} mm 欄。`:`カタログの ${m[1]} mm 列。`;
    if ((m = text.match(/^Nine9 NC Helix Drill · Cutting Data\. Checked ([\d-]+)\. (.+) Active teeth z = (.+?) must match your assembly\.$/))) {
      const detail = tr(m[2]);
      return zh?`Nine9 NC Helix Drill · 切削資料。核對日期 ${m[1]}。${detail}請確認有效齒數 z = ${m[3]} 與實際組裝相符。`:`Nine9 NC Helix Drill · 切削データ。確認日 ${m[1]}。${detail}有効刃数 z = ${m[3]} が実際の組み付けと一致するか確認してください。`;
    }
    // 驗證訊息可多項同時出現。只在句號後拆開，避免破壞小數與料號。
    if (text.includes('. ') && text.endsWith('.') && !text.startsWith('Cutting-value basis:')) return text.split(/(?<=\.) /).map(tr).join('');
    if ((m = text.match(/^(.+?) must be greater than zero\.$/))) return tr(m[1])+(zh?'必須大於 0。':'は 0 より大きい値を入力してください。');
    if ((m = text.match(/^(.+?) is invalid\.$/))) return tr(m[1])+(zh?'無效。':'が無効です。');
    // 複製到剪貼簿時使用目前語言，數值與來源網址沿用計算結果。
    if ((m = text.match(/^Material: (.+) \| (.+)$/))) return tr('Workpiece material')+' '+tr(m[1])+' | '+tr(m[2]);
    if ((m = text.match(/^Cutting-value basis: (Custom inputs\. Reference: )?(.+)$/))) return (zh?'切削值依據 ':'切削条件の根拠 ')+(m[1]?(zh?'手動輸入，參考資料 ':'手動入力、参照 '):'')+tr(m[2]);
    if (text.startsWith('Source: ')) return text.replace('Source:',tr('SOURCE'));
    if (text.startsWith('Insert ') || text.startsWith('Insert:')) return text.replace('Insert',zh?'刀片':'インサート').replace('Table grade',zh?'表列牌號':'掲載材種');
    if (text.startsWith('Cutter: ')) return text.replace('Cutter',tr('Cutter'));
    if (text.startsWith('Hole D ')) return text.replace('Hole',tr('Hole diameter')).replace('Tool-tip depth',tr('Tool-tip depth'));
    if (text.startsWith('Vc ')) return text.replace('Active teeth',tr('Active teeth'));
    if (text.startsWith('Spindle ')) return text.replace('Spindle',tr('Spindle speed')).replace('Feed',tr('Feed rate'));
    if (text.startsWith('Input P ')) return text.replace('Input P',tr('Input P')).replace('Actual P',tr('Actual P')).replaceAll('mm/orbit',zh?'mm／圈':'mm／周').replace('complete orbits',zh?'圈':'周');
    if (text.startsWith('Ramp ')) return text.replace('Ramp',zh?'斜降角':'傾斜角');
    if (text.startsWith('Center-path R ') || text.startsWith('Tool-tip Z ')) return text.replace('Center-path R',tr('Center-path radius R')).replace('Tool-tip',zh?'刀尖':'刃先').replace('work surface',zh?'工件表面':'ワーク表面');
  });
})();
