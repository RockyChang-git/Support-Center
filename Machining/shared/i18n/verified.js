/* 加工分類專用詞彙。只翻譯顯示文字，料號、尺寸、品牌、網址和表單值均保留。 */
(() => {
  'use strict';
  const labels = {
    'Catalog p. 95': ['型錄第 95 頁','カタログ 95 ページ'],
    // 六個分類共用的規格與材料名稱
    'Preselection uses the existing product catalog and selection rules. It does not calculate speed, feed or programmed depth. Choose a listed setup to continue to Cutting Data. Product-type matches with incomplete data are marked for catalog review.': ['本頁依型錄和選型規則初篩。選定組合後，請至「切削資料」確認轉速、進給及程式深度。資料不完整的系列另標示為待核對。', 'カタログと選定条件から候補を絞り込みます。組み合わせを選んで「切削データ」で回転数、送り、プログラム上の深さを確認してください。資料が不足する製品には要確認と表示します。'],
    'Enter a positive value': ['請輸入大於 0 的數值', '0 より大きい値を入力'],
    'Correct the inputs to continue.': ['請先修正輸入的條件。', '入力した条件を修正してください。'],
    'Check the selections above.': ['請檢查上方的選項。', '上の選択項目を確認してください。'],
    'All listed options': ['不限', '指定なし'],
    'Product family': ['產品系列', '製品シリーズ'],
    'Application': ['加工用途', '用途'],
    'Insert': ['刀片', 'インサート'],
    'Catalog': ['型錄頁碼', 'カタログ掲載ページ'],
    'Grade': ['刀片牌號', 'インサート材種'],
    'View catalog data': ['查看型錄資料', 'カタログデータを見る'],
    'Workpiece material': ['工件材料', '被削材'],
    'Steel': ['鋼','鋼'],
    'Aluminum and copper': ['鋁、銅','アルミニウム・銅'],
    'High-alloy steel': ['高合金鋼','高合金鋼'],
    'Listed grades': ['型錄所列牌號','カタログ掲載材種'],
    'DL lists insert seats only. Confirm the full insert code and grade for your material.': ['DL 僅列刀片座型。請向原廠確認該材料適用的完整刀片料號和牌號。','DL はインサート座の規格のみ掲載しています。被削材に適した正式型番と材種をメーカーに確認してください。'],
    'DM12 lists ISO inserts for external turning. Confirm the grade and chipbreaker for your material.': ['DM12 外徑車削僅列 ISO 刀片型號。請向原廠確認各材料適用的牌號和斷屑槽。','DM12 の外径旋削は ISO インサート型番のみ掲載しています。被削材に適した材種とチップブレーカをメーカーに確認してください。'],
    'The handbook lists parting inserts for steel and for aluminum or copper only. Confirm cutting conditions separately.': ['手冊僅列鋼用及鋁、銅用的切斷刀片。切削條件請另向原廠確認。','ハンドブックに記載の突切りインサートは鋼用とアルミニウム・銅用のみです。切削条件は別途メーカーに確認してください。'],
    'Page 111 lists grade options without priority. Confirm the insert for this ER holder.': ['第 111 頁列出多個牌號，沒有優先順序。請確認所選 ER 刀柄可用的刀片。','111 ページの材種に優先順位はありません。選択した ER ホルダに適合するインサートを確認してください。'],
    'Only holder and nut compatibility is listed. Confirm the insert grade for this operation.': ['可查刀柄與螺帽配對。此工法適用的刀片牌號待原廠確認。','ホルダとナットの組み合わせを確認できます。この加工に適したインサート材種はメーカー確認待ちです。'],
    'All listed materials': ['不限材料', 'すべての被削材'],
    'Carbon Steel': ['碳鋼', '炭素鋼'],
    'Alloy Steel': ['合金鋼', '合金鋼'],
    'Low alloy steel': ['低合金鋼', '低合金鋼'],
    'High alloy steel': ['高合金鋼', '高合金鋼'],
    'Stainless steel': ['不鏽鋼', 'ステンレス鋼'],
    'Stainless Steel': ['不鏽鋼', 'ステンレス鋼'],
    'Cast Iron': ['鑄鐵', '鋳鉄'],
    'Cast iron': ['鑄鐵', '鋳鉄'],
    'Non-ferrous metal': ['非鐵金屬', '非鉄金属'],
    'Aluminium': ['鋁', 'アルミニウム'],
    'Copper': ['銅', '銅'],
    'Nickel alloy': ['鎳合金', 'ニッケル合金'],
    'Titanium': ['鈦', 'チタン'],
    'Hardened Steel <HRC 50': ['淬硬鋼（HRC < 50）', '焼入れ鋼（HRC < 50）'],
    'Hardened steel · < 50 HRC': ['淬硬鋼（HRC < 50）', '焼入れ鋼（HRC < 50）'],
    'Carbon steel C<0.3%': ['碳鋼（C < 0.3%）', '炭素鋼（C < 0.3%）'],
    'Carbon steel C>0.3%': ['碳鋼（C > 0.3%）', '炭素鋼（C > 0.3%）'],
    'Low alloy steel C<0.3%': ['低合金鋼（C < 0.3%）', '低合金鋼（C < 0.3%）'],
    // i-Center 中心孔
    'Choose the center-hole form and pilot diameter. Compare listed inserts before setting the cut.': ['選擇中心孔形式和導孔直徑，先比較型錄刀片，再設定切削條件。', 'センタ穴の形状と小径部の直径を選び、インサートを比較してから切削条件を設定します。'],
    'Center-hole standard': ['中心孔標準', 'センタ穴規格'],
    'All listed standards': ['不限標準', 'すべての規格'],
    'Hole form': ['中心孔形式', 'センタ穴形状'],
    'All listed forms': ['不限形式', 'すべての形状'],
    'A · 60° straight cone': ['A 型 · 60° 直錐面', 'A 形 · 60° 円すい面'],
    'A+B · protective countersink': ['A+B 型 · 帶保護錐面', 'A+B 形 · 保護面付き'],
    'R · radius seating': ['R 型 · 圓弧承靠面', 'R 形 · 円弧状の座面'],
    'Pilot diameter d1': ['導孔直徑 d1', '小径部の直径 d1'],
    'Pilot d1': ['導孔直徑 d1', '小径部の直径 d1'],
    'All catalog pilot diameters': ['不限導孔直徑', 'すべての小径部径'],
    'Uses the exact catalog pilot d1, not the outer countersink diameter.': ['請依型錄選擇導孔直徑 d1，勿填入沉頭外徑。', 'カタログの小径部の直径 d1 を選択してください。皿もみ部の外径とは異なります。'],
    'Check grade applications on p. 55 and IC/d1 cutting ranges on p. 67.': ['依型錄第 55 頁核對牌號用途，第 67 頁核對 IC 與 d1 的切削條件。','カタログ 55 ページの材種別用途と 67 ページの IC・d1 別切削条件を照合します。'],
    'Catalog p. 55': ['型錄第 55 頁','カタログ 55 ページ'],
    'Earlier stainless steel guidance requires internal coolant at 5 bar or more. Confirm with the manufacturer before using external coolant.': ['舊版不鏽鋼資料要求內冷至少 5 bar，使用外冷前請先向原廠確認。','旧版のステンレス鋼用資料では、5 bar 以上の内部給油が必要です。外部給油を使用する前にメーカーにご確認ください。'],
    'Compare the catalog pilot and IC interface; choose the matching holder in Cutting Data.': ['比對型錄的導孔直徑和 IC 介面，再至「切削資料」選擇刀柄。', '小径部の直径と IC 接続寸法を照合し、「切削データ」で対応するホルダを選択してください。'],
    'IC interface': ['IC 介面', 'IC 接続寸法'],
    'Results have a matching IC/d1 cutting row. Confirm grades not listed for this material on p. 55.': ['結果均有對應的 IC 與 d1 切削欄。第 55 頁未列出適用材料的牌號，請向原廠確認。','表示結果には IC と d1 に対応する切削条件があります。55 ページに対象の被削材が明記されていない材種はメーカーに確認してください。'],
    'Browse exact catalog inserts. Add a material to check whether a matching IC/d1 cutting-table row is available.': ['可先瀏覽型錄刀片。選擇工件材料後，即可核對切削表中是否有相符的 IC 與 d1。', 'カタログ掲載のインサートを表示しています。被削材を選ぶと、切削表に該当する IC と d1 の組み合わせがあるか確認できます。'],
    // NineBore 搪孔
    'Enter the finished hole diameter and depth to compare NineBore bars.': ['輸入成品孔徑與搪孔深度，比較 NineBore 搪刀桿。', '仕上がり穴径と加工深さを入力し、NineBore ボーリングバーを比較します。'],
    'Select a NineBore bar here, then check the complete assembly and cutting conditions in Cutting Data.': ['選擇 NineBore 搪刀桿後，請至「切削資料」核對完整組裝和切削條件。', 'NineBore ボーリングバーを選び、「切削データ」で組み合わせと切削条件を確認してください。'],
    'Finished hole diameter D': ['成品孔徑 D', '仕上がり穴径 D'],
    'Required boring depth': ['所需搪孔深度', '必要なボーリング深さ'],
    'Matched against the catalog L1; clamping and actual assembly remain separate checks.': ['依型錄 L1 篩選，夾持方式和實際組裝須另行確認。', 'カタログの L1 と照合します。クランプ方法と実際の組み合わせは別途確認してください。'],
    'Adjustable straight shank': ['可調式直柄搪刀桿', '調整式ストレートシャンク'],
    'Fine-adjustment straight shank': ['微調式直柄搪刀桿', '微調整式ストレートシャンク'],
    'Quick-change boring bar': ['快換式搪刀桿', 'クイックチェンジ式ボーリングバー'],
    'Deep-hole boring bar': ['深孔搪刀桿', '深穴用ボーリングバー'],
    'Adjustable hole Ø': ['孔徑調整範圍', '調整可能な穴径'],
    'Inserts shown for regular cutting. Confirm the cutting condition and holder in Cutting Data.': ['依一般切削列出適用刀片，請在切削資料核對切削條件與刀柄。','連続切削用のインサートを表示しています。切削データで切削条件とホルダをご確認ください。'],
    'The grade follows the selected cutter and material. Confirm reach, active teeth and cutting values in Cutting Data.': ['依所選刀具與工件材料列出牌號。請在切削資料確認可達深度、有效刃數及切削值。','選択した工具と被削材に対応する材種を表示しています。切削データで加工可能深さ、有効刃数と切削条件をご確認ください。'],
    'Carbon steel': ['碳鋼','炭素鋼'],
    'Alloy steel': ['合金鋼','合金鋼'],
    'Choose a material to see the insert grade. Unlisted holder combinations need manufacturer confirmation.': ['選擇工件材料即可查看刀片牌號。型錄未列的刀桿組合需由原廠確認。','被削材を選ぶとインサート材種を表示します。未掲載のホルダの組み合わせはメーカーにご確認ください。'],
    'Grades follow the 55° and 60° thread milling table on p. 97. Check the holder and reach in Cutting Data.': ['牌號依型錄第 97 頁的 55°／60° 銑牙表。請至切削資料核對刀桿與可達深度。','材種はカタログ 97 ページの 55°／60° ねじ切り表に基づきます。切削データでホルダと到達深さをご確認ください。'],
    'Catalog L1': ['型錄 L1', 'カタログ記載の L1'],
    'Assembly': ['刀具組裝', '工具の組み合わせ'],
    'Choose the actual holder / shank and insert in Cutting Data.': ['請至「切削資料」選擇實際使用的刀座或刀柄及刀片。', '「切削データ」で使用するホルダまたはシャンクとインサートを選択してください。'],
    'No confirmed physical insert / material pairing is listed for these dimensional candidates. Change the material or check the catalog in Cutting Data.': ['尺寸符合的搪刀桿尚無已確認的刀片與材料配對。請更換材料，或至「切削資料」查閱型錄。', '寸法に合うバーに対して、インサートと被削材の組み合わせを確認できません。被削材を変更するか「切削データ」でカタログを確認してください。'],
    'This is a diameter, catalog-depth and listed-material preselection; it does not confirm clamping, assembly speed or cutting values.': ['依孔徑、型錄深度和材料初篩。夾持方式、組裝後的轉速及切削條件須另行確認。', '穴径、カタログ記載の深さ、被削材で絞り込みます。クランプ方法、組み立て後の回転数、切削条件は別途確認してください。'],
    'No listed bar matches these inputs.': ['型錄中沒有符合條件的搪刀桿。', '条件に合うボーリングバーはカタログにありません。'],
    // 螺旋鑽孔
    'Define the hole and coolant. Select a cutter before setting the helical cutting conditions.': ['先依孔徑、深度與供液方式選刀，再設定螺旋鑽孔的切削條件。', '穴径、深さ、給油方式から工具を選び、ヘリカル加工の切削条件を設定します。'],
    'Required tool-tip depth L': ['所需刀尖深度 L', '必要な工具先端深さ L'],
    'Coolant available': ['供液方式', '給油方式'],
    'All listed coolant routes': ['不限供液方式', 'すべての給油方式'],
    'Through coolant': ['內部供液', '内部給油'],
    'External coolant': ['外部供液', '外部給油'],
    'Screw-fit cutter · through coolant': ['螺牙式刀頭 · 內部供液', 'ねじ込み式ヘッド · 内部給油'],
    'Cylindrical shank · external coolant': ['圓柱柄 · 外部供液', 'ストレートシャンク · 外部給油'],
    'Hole range': ['加工孔徑範圍', '加工穴径の範囲'],
    'Catalog maximum depth': ['型錄最大深度', 'カタログ上の最大深さ'],
    'Browse listed cutters. Enter hole diameter and depth to complete the dimensional preselection.': ['目前顯示型錄刀具。請輸入孔徑與深度，以完成尺寸初篩。', 'カタログ掲載の工具を表示しています。穴径と深さを入力して候補を絞り込んでください。'],
    'Dimensional preselection only. Confirm actual reach, active teeth and cutting values in Cutting Data.': ['本頁僅依尺寸初篩。請至「切削資料」確認實際可達深度、有效刃數及切削條件。', '寸法による絞り込みです。実際の到達深さ、有効刃数、切削条件は「切削データ」で確認してください。'],
    // MCC 螺紋銑削
    'Choose the thread application and size. Compare listed MCC inserts before opening Cutting Data.': ['選擇內外螺紋及尺寸，比較 MCC 刀片後再查看切削資料。', 'めねじ・おねじとサイズを選び、MCC インサートを比較してから「切削データ」に進みます。'],
    'Thread application': ['螺紋加工方式', 'ねじ加工の種類'],
    'Internal and external threads': ['內螺紋與外螺紋', 'めねじ・おねじ'],
    'Internal thread': ['內螺紋', 'めねじ'],
    'External thread': ['外螺紋', 'おねじ'],
    'Thread family': ['螺紋規格系列', 'ねじの規格'],
    'All listed thread families': ['不限螺紋規格', 'すべてのねじ規格'],
    'M · Metric coarse': ['M · 公制粗牙', 'M · メートル並目ねじ'],
    'MF · Metric fine': ['MF · 公制細牙', 'MF · メートル細目ねじ'],
    'UNC · Unified coarse': ['UNC · 美制統一粗牙', 'UNC · ユニファイ並目ねじ'],
    'UNF · Unified fine': ['UNF · 美制統一細牙', 'UNF · ユニファイ細目ねじ'],
    'UNEF · Unified extra fine': ['UNEF · 美制統一極細牙', 'UNEF · ユニファイ極細目ねじ'],
    'G (PF) · BSPP': ['G (PF) · 英制平行管螺紋 BSPP', 'G (PF) · 管用平行ねじ BSPP'],
    'PT · BSPT': ['PT · 英制錐管螺紋 BSPT', 'PT · 管用テーパねじ BSPT'],
    'Thread size / designation': ['螺紋尺寸或代號', 'ねじサイズ・呼び'],
    'For example M6 × 1 or 1/4-20': ['例如 M6 × 1 或 1/4-20', '例 M6 × 1、1/4-20'],
    'Exact Quick Pick thread / insert pairs; no pitch-only extrapolation.': ['僅列出 Quick Pick 的螺紋與刀片配對，未依牙距推算其他組合。', 'Quick Pick に記載されたねじとインサートの組み合わせのみを表示します。ピッチだけで他の組み合わせを推定しません。'],
    'Thread': ['螺紋尺寸', 'ねじサイズ'],
    'Insert diameter': ['刀片直徑', 'インサート径'],
    'Quick Pick source': ['Quick Pick 頁碼', 'Quick Pick 掲載ページ'],
    'Only thread / insert pairs printed in the current Quick Pick are listed. Holder fit, reach and cutting conditions are confirmed in the next step.': ['僅列出現行 Quick Pick 的螺紋與刀片配對。下一步請核對刀柄相容性、可達深度與切削條件。', '現行の Quick Pick に記載されたねじとインサートの組み合わせを表示します。次にホルダの適合、到達深さ、切削条件を確認してください。'],
    // NineSwiss DM 與 DL 車床加工
    'Choose a lathe operation and compare NineSwiss DM12 heads or DL internal turning bars.': ['先選擇車床加工方式，再比較 NineSwiss DM12 刀頭或 DL 內孔車刀桿。', '旋盤での加工方法を選び、NineSwiss DM12 ヘッドまたは DL 内径旋削用バーを比較します。'],
    'DM12 covers external turning and parting. DL covers internal turning. Bar dimensions refer to the catalog drawing, not finished hole limits.': ['DM12 用於外徑車削與切斷，DL 用於內孔車削。刀桿尺寸來自型錄圖面，實際可加工孔徑及深度仍須確認。', 'DM12 は外径旋削と突切り、DL は内径旋削に使用します。バー寸法はカタログ図面の値です。加工できる穴径と深さは別途確認してください。'],
    'Lathe operation': ['車床加工方式', '旋盤加工の種類'],
    'External turning · DM12': ['外徑車削 · DM12', '外径旋削 · DM12'],
    'Parting · DM12': ['切斷 · DM12', '突切り · DM12'],
    'Internal turning · DL': ['內孔車削 · DL', '内径旋削 · DL'],
    'DM12 machine shank': ['DM12 刀桿柄部規格', 'DM12 シャンク寸法'],
    'DM12 insert': ['DM12 刀片', 'DM12 インサート'],
    'DL holder shank ØD': ['DL 刀座柄徑 ØD', 'DL ホルダシャンク径 ØD'],
    'DL bar clamping diameter': ['DL 刀桿夾持直徑', 'DL バーのクランプ径'],
    'DL catalog Ød': ['DL 型錄標示直徑 Ød', 'DL カタログ記載径 Ød'],
    'Select the printed bar dimension. The permitted hole diameter and depth still need confirmation.': ['請選擇型錄標示的刀桿尺寸。可加工孔徑和深度須另行確認。', 'カタログ記載のバー寸法を選択してください。加工できる穴径と深さは別途確認が必要です。'],
    'NineSwiss DM12 · External turning & parting': ['NineSwiss DM12 · 外徑車削與切斷', 'NineSwiss DM12 · 外径旋削・突切り'],
    'NineSwiss DL · Internal turning': ['NineSwiss DL · 內孔車削', 'NineSwiss DL · 内径旋削'],
    'DM12 modular heads and shanks for external turning and parting on a lathe.': ['DM12 模組式刀頭與刀桿，適用於車床外徑車削與切斷。', '旋盤での外径旋削と突切りに対応する DM12 モジュラーヘッドとシャンクです。'],
    'DL bars and matching holders for internal turning on a lathe.': ['DL 內孔車刀桿與配套刀座，用於車床內孔車削。', '旋盤での内径旋削に使用する DL バーと対応ホルダです。'],
    'Catalog matches identify tool assemblies. Verify installation clearance, workpiece limits and cutting conditions separately.': ['型錄配對可用來查找刀具組合。安裝間隙、工件尺寸限制和切削條件須另行確認。', 'カタログに基づく工具の組み合わせです。取付時のすきま、ワーク寸法の制約、切削条件は別途確認してください。'],
    'Operation': ['加工方式', '加工方法'],
    'External turning': ['外徑車削', '外径旋削'],
    'Parting': ['切斷', '突切り'],
    'Head': ['刀頭', 'ヘッド'],
    'Shank': ['柄部規格', 'シャンク寸法'],
    'Holder length': ['刀桿長度', 'ホルダ長'],
    'Catalog Ød': ['型錄標示直徑 Ød', 'カタログ記載径 Ød'],
    'Bar clamping Ø': ['刀桿夾持直徑', 'バーのクランプ径'],
    'DL clamping Ø / insert seat': ['DL 夾持直徑／刀片座型','DL クランプ径／インサート座'],
    'Holder shank ØD': ['刀座柄徑 ØD', 'ホルダシャンク径 ØD'],
    'Insert seat': ['刀片座型', 'インサート座'],
    // Ergo ER 刀柄
    'Match an Ergo cutter to your ER interface, nut thread and application.': ['依 ER 介面、螺帽牙規與加工用途，選擇相符的 Ergo 刀具。', 'ER 接続規格、ナットのねじ、加工用途に合う Ergo 工具を選択します。'],
    'Check the taper and nut thread against the holder. Cutter diameter applies to Power Mill only.': ['請核對刀柄的錐度規格與螺帽牙規。刀徑篩選僅適用於 Power Mill。', 'ホルダのテーパ規格とナットのねじを照合してください。刃径による絞り込みは Power Mill のみが対象です。'],
    'Application / cutter': ['加工用途與刀具', '加工用途・工具'],
    'i-Center · Center drilling / spotting / countersinking': ['i-Center · 中心孔／點鑽／沉頭', 'i-Center · センタ穴加工／スポット加工／皿もみ'],
    'X060 · Micro spotting / engraving / deburring': ['X060 · 微小點鑽／雕刻／去毛邊', 'X060 · 微細スポット加工／彫刻／バリ取り'],
    'Spotting / chamfering': ['點鑽／倒角', 'スポット加工／面取り'],
    '45° Chamfer Mill': ['45° Chamfer Mill 倒角銑刀', '45° Chamfer Mill 面取りカッタ'],
    'Power Mill · Shoulder milling': ['Power Mill · 肩銑', 'Power Mill · 肩削り'],
    'Machine interface': ['機台介面', '機械側の接続規格'],
    'Nut thread': ['螺帽牙規', 'ナットのねじ規格'],
    'Check the machine thread and pitch before choosing a nut.': ['選擇螺帽前，請核對機台螺紋規格與牙距。', 'ナットを選ぶ前に機械側のねじ規格とピッチを確認してください。'],
    'Power Mill cutter Ø': ['Power Mill 刀徑', 'Power Mill 刃径'],
    'Only Power Mill holders have this cutter diameter in the table.': ['型錄僅針對 Power Mill 刀柄列出刀徑。', 'カタログに刃径の記載があるのは Power Mill ホルダのみです。'],
    'Check the exact holder, machine interface and nut thread. Confirm insert and cutting limits for the selected assembly.': ['請核對刀柄完整料號、機台介面及螺帽牙規，再確認這組刀具適用的刀片與切削限制。', 'ホルダの品番、機械側の接続規格、ナットのねじを照合し、組み合わせに適したインサートと切削条件の制限を確認してください。'],
    'Ergo integrated ER taper-shank cutters and basic holders.': ['Ergo 一體式 ER 錐柄刀具與基本刀柄。', 'Ergo 一体型 ER テーパシャンク工具と基本ホルダです。'],
    'Ergo ER Taper-Shank Cutter': ['Ergo ER 錐柄刀具', 'Ergo ER テーパシャンク工具'],
    'Interface': ['介面', '接続規格'],
    'Cutter Ø': ['刀徑', '刃径'],
    'Teeth': ['刃數', '刃数'],
    'Nut set': ['螺帽組', 'ナットセット'],
    'Pin': ['鎖銷', 'ロックピン'],
  };

  // 兩種選型介面會將多個欄位錯誤串成同一個提示，逐項辨識後再一起顯示。
  const errorNames = {
    pilotDiameter: labels['Pilot diameter d1'], diameter: labels['Finished hole diameter D'],
    depth: ['深度', '深さ'], Standard: labels['Center-hole standard'], Material: labels['Workpiece material'],
    Coolant: labels['Coolant available']
  };
  function validation(text, i) {
    const errors = [];
    for (const sentence of text.split(/\. (?=[A-Za-z])/)) {
      const field = sentence.match(/^(?:Choose a listed option for (.+)|(.+?) is not a listed option|(.+?) must be a finite number greater than zero)\.?$/);
      if (!field) return;
      const key = field[1]?.replace(/\.$/, '') || field[2] || field[3];
      const name = (errorNames[key] || labels[key])?.[i];
      if (!name) return;
      if (field[3]) errors.push(i ? name + 'には 0 より大きい数値を入力してください。' : '「' + name + '」請輸入大於 0 的數值。');
      else errors.push(i ? '「' + name + '」はリストから選択してください。' : '請從「' + name + '」清單中選擇有效選項。');
    }
    return errors.join('');
  }

  window.NINE9_I18N.register(labels, (text, lang) => {
    if (lang !== 'zh-TW' && lang !== 'ja') return;
    const ja = lang === 'ja';
    const i = ja ? 1 : 0;
    if (/^Choose a listed option for | is not a listed option\.| must be a finite number greater than zero\./.test(text)) {
      return validation(text, i);
    }
    // 型錄數字保留原始小數位；DIN、螺紋標準及刀具代號不改寫。
    let m = text.match(/^i-Center · DIN332 Form (A\+B|A|R)$/);
    if (m) return 'i-Center · DIN 332 ' + m[1] + (ja ? ' 形' : ' 型');
    m = text.match(/^p\. (\d+)$/);
    if (m) return ja ? m[1] + ' ページ' : '第 ' + m[1] + ' 頁';
    m = text.match(/^Carbon steel · ([\d.]+% C)$/);
    if (m) return (ja ? '炭素鋼 · ' : '碳鋼 · ') + m[1];
    m = text.match(/^(9932[13]-[\w-]+) · cutter (Ø[\d.]+ mm)$/);
    if (m) return m[1] + (ja ? ' · 刃径 ' : ' · 刀徑 ') + m[2];
    m = text.match(/^MCC · (.+) · (internal|external)$/);
    if (m) return 'MCC · ' + (labels[m[1]]?.[i] || m[1]) + ' · ' +
      labels[m[2] === 'internal' ? 'Internal thread' : 'External thread'][i];
    m = text.match(/^Rectangular ([\d.]+ × [\d.]+ mm)$/);
    if (m) return (ja ? '角シャンク ' : '方柄 ') + m[1];
    m = text.match(/^Round (Ø[\d.]+ mm)$/);
    if (m) return (ja ? '丸シャンク ' : '圓柄 ') + m[1];

    // NineBore 可用範圍由正式核心決定。此處只轉譯原始診斷及其實際界線。
    m = text.match(/^The target diameter is below the smallest listed diameter of ([\d.]+) mm for this clamping route\.$/);
    if (m) return ja ? '指定穴径はこのクランプ方法の最小径 ' + m[1] + ' mm を下回ります。'
      : '目標孔徑小於此夾持方式的型錄最小孔徑 ' + m[1] + ' mm。';
    m = text.match(/^The target diameter exceeds the largest listed diameter of ([\d.]+) mm for this clamping route\.$/);
    if (m) return ja ? '指定穴径はこのクランプ方法の最大径 ' + m[1] + ' mm を超えます。'
      : '目標孔徑大於此夾持方式的型錄最大孔徑 ' + m[1] + ' mm。';
    m = text.match(/^The target diameter falls in a gap between actual adjustable ranges(?: \(between ([\d.]+) and ([\d.]+) mm\))?\. No standard item is listed here; confirm a special size\.$/);
    if (m) {
      const range = m[1] ? '（' + m[1] + '–' + m[2] + ' mm）' : '';
      return ja ? '指定穴径は標準品で調整できない範囲' + range + 'にあります。特殊寸法についてお問い合わせください。'
        : '目標孔徑落在標準品無法調整的區間' + range + '，請洽詢特殊尺寸。';
    }
    m = text.match(/^Listed bars match the diameter, but the required depth exceeds their largest L1 of ([\d.]+) mm\. Holder length and depth-ratio summaries do not extend that limit\.$/);
    if (m) return ja ? '穴径は適合しますが、必要な深さが該当バーの最大 L1（' + m[1] + ' mm）を超えています。ホルダ長や深さ比からこの上限を延長することはできません。'
      : '孔徑符合，但所需深度超過候選搪刀桿的最大 L1（' + m[1] + ' mm）。請勿以刀柄長度或深徑比放寬此限制。';
  });
})();
