/* 點鑽、鑽孔與雕刻初篩共用翻譯。動態結果只替換文字，保留原規格、牌號及數值。 */
(() => {
  'use strict';
  const labels = {
    // 點鑽及鑽孔材料。保留原始碳含量分界、硬度條件與 ISO 代碼。
    'All': ['全部', 'すべて'],
    'All materials': ['所有材料', 'すべての被削材'],
    'all listed materials': ['型錄所列材料', 'カタログ掲載のすべての被削材'],
    'All angles': ['所有角度', 'すべての角度'],
    'Any spot diameter': ['不限點鑽直徑', 'スポット径指定なし'],
    'Workpiece material': ['工件材料', '被削材'],
    'Carbon steel': ['碳鋼', '炭素鋼'],
    'Low alloy steel': ['低合金鋼', '低合金鋼'],
    'High alloy steel': ['高合金鋼', '高合金鋼'],
    'Stainless steel': ['不鏽鋼', 'ステンレス鋼'],
    'Cast iron': ['鑄鐵', '鋳鉄'],
    'Cast Iron': ['鑄鐵', '鋳鉄'],
    'Non-ferrous metal': ['非鐵金屬', '非鉄金属'],
    'Non-ferrous metals': ['非鐵金屬', '非鉄金属'],
    'non-ferrous metals': ['非鐵金屬', '非鉄金属'],
    'Titanium / titanium alloy': ['鈦／鈦合金', 'チタン／チタン合金'],
    'Heat resistant alloy': ['耐熱合金', '耐熱合金'],
    'Heat-resistant alloys': ['耐熱合金', '耐熱合金'],
    'heat-resistant alloys': ['耐熱合金', '耐熱合金'],
    'Hardened steel · check HRC limit': ['淬硬鋼 · 請核對 HRC 上限', '焼入れ鋼 · HRC 上限を要確認'],
    'Hardened steel < HRC50': ['淬硬鋼 HRC < 50', '焼入れ鋼 HRC < 50'],
    'the selected material': ['所選材料', '選択した被削材'],
    'Material not selected': ['材料未選', '被削材未選択'],
    'Unlisted material': ['型錄未列材料', 'カタログ未掲載の被削材'],
    // 點鑽
    'Spotting | Find a Tool': ['點鑽選型｜Nine9', 'スポット加工の工具選定｜Nine9'],
    'Start with your workpiece. Find the tool that fits.': ['依工件條件選擇合適的點鑽刀具。', 'ワークの条件から適切なスポットドリルを選びます。'],
    'Point angle': ['刀尖角度', '先端角'],
    'Spot diameter D': ['點鑽直徑 D', 'スポット径 D'],
    'Enter diameter': ['輸入直徑', '直径を入力'],
    'Diameter at the work surface, before drilling.': ['正式鑽孔前，點鑽在工件表面形成的直徑。', '穴あけ前にワーク表面に加工するスポットの直径です。'],
    'Enter a diameter greater than 0.': ['請輸入大於 0 的直徑。', '直径には 0 より大きい値を入力してください。'],
    'No matching tool for these conditions.': ['目前條件沒有符合的刀具。', '条件に合う工具がありません。'],
    'No matching tool for this combination.': ['此條件組合沒有符合的刀具。', 'この組み合わせに合う工具がありません。'],
    'There is no confirmed material match in the current selection data.': ['目前選型資料未列出適用於此材料的組合。', '現在の選定データでは、この被削材に適合する組み合わせを確認できません。'],
    'Clear diameter': ['清除直徑', '直径をクリア'],
    'Clear angle': ['清除角度', '角度をクリア'],
    'Clear material': ['清除材料', '被削材をクリア'],
    'Selection checks material, angle and diameter together. Confirm the insert / grade and tool-length reference in the next step.': ['初篩同時比對材料、角度與直徑。下一步請核對刀片、牌號與刀長基準。', '被削材、角度、直径を同時に照合します。次の画面でインサート、材種、工具長の基準を確認してください。'],
    'How the ranges are checked': ['如何判定適用範圍', '適用範囲の判定方法'],
    "ACE uses its diameter, tip correction and maximum depth together. NC uses the selected insert and holder's catalog range; the actual tool-length reference must be measured. Micro uses the catalog's nominal Wmin–Wmax range for selection; it is not a programmed Z depth.": ['ACE 同時核對直徑、刀尖補正與最大深度。NC 依刀片與刀柄的型錄範圍篩選，刀長基準須實測。Micro 以型錄標示的 Wmin–Wmax 選型，程式中的 Z 深度須另行設定。', 'ACE は直径、刃先補正、最大深さを併せて確認します。NC はインサートとホルダのカタログ範囲で選定し、工具長の基準は実測します。Micro はカタログの公称範囲 Wmin–Wmax で選定し、プログラムの Z 深さは別途設定します。'],
    'Loading Micro catalog selection data…': ['正在載入 Micro 型錄選型資料…', 'Micro のカタログ選定データを読み込んでいます…'],
    'Micro: local catalog pp. 24–25. Wmin–Wmax are nominal selection limits. The calculator checks insert / grade, spindle speed, feed and the selected depth / Z reference.': ['Micro 參考本機型錄第 24–25 頁。Wmin–Wmax 為選型用的名義範圍。計算工具會核對刀片、牌號、主軸轉速、進給及所選深度或 Z 基準。', 'Micro はカタログの 24～25 ページを参照しています。Wmin–Wmax は選定用の公称範囲です。計算ツールでインサート、材種、主軸回転数、送り、選択した深さまたは Z 基準を確認します。'],
    'Micro catalog data could not be loaded. Results currently cover ACE and NC only.': ['Micro 型錄載入失敗，目前只顯示 ACE 與 NC。', 'Micro のカタログを読み込めませんでした。現在は ACE と NC のみ表示しています。'],
    'REPLACEABLE INSERT': ['可換式刀片', '刃先交換式'],
    'MICRO SPOTTING': ['微小徑點鑽', '小径スポット加工'],
    'MULTI-FUNCTION': ['多功能', '多機能'],
    'Spotting with catalog-based depth and cutting data.': ['依型錄深度及切削資料進行點鑽。', 'カタログの深さと切削条件に基づくスポット加工。'],
    'Small spot diameters for precise drill positioning.': ['以小直徑點鑽精確定位鑽頭。', '小径スポット加工でドリルを正確に位置決めします。'],
    'Choose the insert, grade and compatible holder.': ['選擇刀片、牌號與相容的刀柄。', 'インサート、材種、適合するホルダを選びます。'],
    'Matching tool / angle': ['符合的刀具與角度', '適合工具と先端角'],
    'Get cutting data': ['查看切削資料', '切削条件を見る'],
    'Catalog nominal Wmin–Wmax selection. Set speed, feed and the depth / Z reference in the calculator.': ['依型錄名義範圍 Wmin–Wmax 選型。請在計算工具設定轉速、進給及深度或 Z 基準。', 'カタログの公称範囲 Wmin–Wmax で選定します。計算ツールで回転数、送り、深さまたは Z 基準を設定してください。'],
    'Catalog diameter / tip-correction model; Dmax and Tmax are checked together.': ['依型錄直徑與刀尖補正，同時核對 Dmax 及 Tmax。', 'カタログの直径と刃先補正に基づき、Dmax と Tmax を同時に確認します。'],
    'Geometric lower limit; catalog Dmin is unconfirmed for this angle.': ['下限依幾何計算，此角度的型錄 Dmin 尚待確認。', '下限は形状から求めた値です。この角度のカタログ Dmin は未確認です。'],
    'Catalog diameter range; assembled-tool depth / Z requires a measured reference.': ['依型錄直徑範圍篩選。組裝後的刀具深度或 Z 基準須實測。', 'カタログの直径範囲で選定します。組み付け後の工具の深さまたは Z 基準は実測が必要です。'],
    // 鑽孔的原生繁體中文優先保留，日文依英文介面轉換。
    'Drilling Tool Finder | Nine9 Support Center': ['鑽孔選型｜Nine9 支援中心', '穴あけ工具の選定｜Nine9 サポートセンター'],
    'Find the shortest suitable Nine9 Super Drill or Super Power Drill body for your hole diameter, depth and material.': ['依孔徑、深度與材料找出符合需求的最短 Nine9 Super Drill 或 Super Power Drill 刀體。', '穴径、深さ、被削材に適合する最短の Nine9 Super Drill または Super Power Drill のボディを探します。'],
    'Find a drill family for your hole diameter, depth and workpiece material.': ['從孔徑、深度與材料，找到適合的鑽孔系列。', '穴径、深さ、被削材に適したドリルシリーズを選びます。'],
    'Drilling resources': ['鑽孔資料導覽', '穴あけ関連資料'],
    'Drilling finder': ['鑽孔選型', 'ドリル選定'],
    'Catalog & data notes': ['型錄與資料說明', 'カタログとデータの説明'],
    'Loading catalog data…': ['正在載入型錄資料…', 'カタログデータを読み込んでいます…'],
    'Define your job': ['設定加工需求', '加工条件の指定'],
    'Load example': ['載入範例', '入力例を使う'],
    'Reset': ['重設', 'リセット'],
    'Hole diameter': ['加工孔徑', '穴径'],
    'Hole diameter tolerances': ['孔徑上下公差', '穴径の寸法許容差'],
    'Upper diameter deviation, mm': ['孔徑上偏差，mm', '穴径の上の寸法許容差（mm）'],
    'Lower diameter deviation, mm': ['孔徑下偏差，mm', '穴径の下の寸法許容差（mm）'],
    'Finished hole diameter. Tolerance deviations are optional.': ['完工孔徑，右側公差可選填。', '仕上がり穴径です。寸法許容差の入力は任意です。'],
    'Optional tolerance: upper / lower deviation in mm.': ['可選填孔徑上偏差及下偏差，單位為 mm。', '上・下の寸法許容差は任意で入力できます（mm）。'],
    'Drilling depth': ['鑽孔深度', '穴あけ深さ'],
    'Enter depth': ['輸入深度', '深さを入力'],
    'Required depth measured from the workpiece surface.': ['從工件表面量起的需求深度。', 'ワーク表面から測った必要な深さです。'],
    'Select material': ['請選擇材料', '被削材を選択'],
    'Filters tools and cutting data by material suitability.': ['依材料適用性篩選刀具與切削資料。', '被削材に適合する工具と切削条件に絞り込みます。'],
    'Choose your drill family': ['選擇鑽孔系列', 'ドリルシリーズを選択'],
    'Enter your job requirements to compare standard bodies.': ['輸入加工需求，開始比對標準刀體。', '加工条件を入力して標準ボディを比較します。'],
    'Bodies are sorted by catalog drilling depth T. Choose the shortest body that meets your required depth.': ['依型錄可鑽深 T 由短到長排列，優先選擇滿足需求深度的最短刀體。', 'カタログの穴あけ深さ T が短い順に表示します。必要な深さを満たす最短のボディを選んでください。'],
    'Matching drill families': ['符合需求的鑽孔系列', '条件に合うドリルシリーズ'],
    'Every recommendation can be checked against its product catalog.': ['每一組推薦都能回到產品型錄核對。', '推奨品の仕様は各製品のカタログで確認できます。'],
    'Catalogs & manufacturer questions': ['型錄與原廠待確認清單', 'カタログとメーカーへの確認事項'],
    'Enter a finished hole diameter greater than 0.': ['請輸入大於 0 的完工孔徑。', '仕上がり穴径には 0 より大きい値を入力してください。'],
    'Enter a drilling depth greater than 0.': ['請輸入大於 0 的鑽孔深度。', '穴あけ深さには 0 より大きい値を入力してください。'],
    'Enter numeric tolerance deviations, such as +0.05 and −0.02.': ['公差請填帶正負號的數字，例如 +0.05、−0.02。', '寸法許容差は +0.05、−0.02 のように符号付きの数値で入力してください。'],
    'The lower deviation must not exceed the upper deviation.': ['下偏差不可大於上偏差，請檢查公差。', '下の寸法許容差は上の寸法許容差以下にしてください。'],
    'The minimum required hole diameter must be greater than 0.': ['要求孔徑的下限必須大於 0。', '穴径の下限は 0 より大きくしてください。'],
    'Diameter not entered': ['孔徑未填', '穴径未入力'],
    'Depth not entered': ['深度未填', '深さ未入力'],
    'Filtered by diameter, depth and material suitability. The shortest suitable body is recommended first.': ['已依孔徑、深度與材料適用性篩選，優先推薦最短可用刀體。', '穴径、深さ、被削材への適合性で絞り込みました。条件を満たす最短のボディを優先して推奨します。'],
    'Enter the hole diameter and depth first. You can add the material next.': ['先填孔徑與深度，材料可接著補齊。', '最初に穴径と深さを入力してください。被削材は後から選択できます。'],
    'No standard tool meets these requirements. See the reasons below.': ['目前沒有符合需求的標準刀具，請查看下方原因。', '条件に合う標準工具がありません。下記の理由をご確認ください。'],
    'Use recommended body': ['使用推薦刀體', '推奨ボディを使用'],
    'Use this body': ['帶入這支刀體', 'このボディを使用'],
    'Selection unavailable': ['暫不開放選用', '選択不可'],
    'The dimensions and entered conditions match. Continue to the product tool for cutting settings.': ['尺寸與已填條件符合，請前往產品頁取得切削設定。', '寸法と入力条件が一致しました。製品ページで切削条件を設定してください。'],
    'Enter diameter and depth to start selecting.': ['先填寫孔徑與深度，開始選型。', '穴径と深さを入力して選定を始めてください。'],
    'Shortest · Recommended': ['最短尺寸・優先推薦', '最短サイズ・推奨'],
    'Matching body': ['符合條件的刀體', '適合ボディ'],
    'Product catalog PDF ↗': ['產品型錄 PDF ↗', '製品カタログ PDF ↗'],
    '0 material-compatible families': ['0 個材料適用系列', '被削材に適合するシリーズはありません'],
    'No verified standard pairing is available. Please refer to the product catalog.': ['目前尚無可核對的標準配對資料，請查看產品型錄。', '標準の組み合わせを確認できません。製品カタログをご覧ください。'],
    'Could not load catalog data. Reload the page or refer to the catalog notes.': ['型錄資料載入失敗。請重新整理頁面，或查看型錄與資料說明。', 'カタログデータを読み込めませんでした。ページを再読み込みするか、カタログの説明をご覧ください。'],
    'SPD · Center pilot + periphery': ['SPD · 中心導引＋外刃', 'SPD · センターパイロット＋外周刃'],
    'The inner and outer positions use the same insert. Cutting values follow the selected 3D or 4D body.': ['內、外刃採同型刀片，依所選 3D 或 4D 刀體配對切削條件。', '内刃と外刃に同じインサートを使用します。選択した 3D または 4D ボディに応じて切削条件が決まります。'],
    'Match the center pilot and periphery inserts separately. Internal coolant of at least 10 bar is required.': ['中心導引與外刃分開配對，內冷供液壓力至少需 10 bar。', 'センターパイロットと外周刃のインサートを個別に選びます。10 bar 以上の内部給油が必要です。'],
    'Enter the finished hole diameter and drilling depth first.': ['請先填寫加工孔徑與鑽孔深度。', 'まず仕上がり穴径と穴あけ深さを入力してください。'],
    'Enter the finished hole diameter first.': ['請先填寫完工孔徑。', 'まず仕上がり穴径を入力してください。'],
    'Enter the required drilling depth first.': ['請先填寫需求鑽孔深度。', 'まず必要な穴あけ深さを入力してください。'],
    'Select a workpiece material first.': ['請先選擇工件材料。', 'まず被削材を選択してください。'],
    'SPD internal coolant availability is unconfirmed.': ['尚未確認 SPD 可否使用內冷。', 'SPD で内部給油が可能かどうか未確認です。'],
    'Confirm SPD internal coolant pressure of at least 10 bar.': ['請確認 SPD 的內冷壓力至少為 10 bar。', 'SPD の内部給油圧が 10 bar 以上であることを確認してください。'],
    'The depth class is selected automatically from catalog body T ÷ nominal diameter D.': ['依型錄刀體可鑽深 T ÷ 名義直徑 D 自動選擇深度級別。', 'カタログの穴あけ深さ T ÷ 呼び径 D に基づき、深さ区分を自動選択します。'],
    'These machining conditions are not applicable; selection is unavailable.': ['目前加工條件不適用，暫不開放選用。', '現在の加工条件では選択できません。'],
    'Verified standard drill-body data is unavailable for this series; a match cannot be confirmed.': ['此系列尚缺可核對的標準刀體資料，無法確認是否符合需求。', 'このシリーズの標準ボディのデータが不足しているため、適合を確認できません。'],
    'Catalog drilling depth T is unavailable for this diameter; the required reach cannot be confirmed.': ['此孔徑尚缺可核對的可鑽深 T 資料，無法確認是否滿足需求。', 'この穴径のカタログ穴あけ深さ T が不明のため、必要な深さを満たすか確認できません。'],
    'This series is not recommended for non-ferrous metals': ['本系列不建議用於非鐵金屬', 'このシリーズは非鉄金属には推奨していません'],
    'No applicable material pairing is listed in this catalog; no recommendation is provided': ['此型錄未列出適用的材料配對，無法推薦。', 'カタログに適合する被削材の組み合わせがないため、推奨品はありません。'],
    'No applicable pairing is listed for this material; no recommendation is provided': ['此材料未列出適用配對，無法推薦。', 'この被削材に適合する組み合わせの記載がないため、推奨品はありません。'],
    'No standard tool matches both the material and dimensions': ['沒有同時符合材料與尺寸的標準刀具', '被削材と寸法の両方に適合する標準工具はありません'],
    'Ask about another tool series suitable for this material.': ['請洽詢適合此材料的其他刀具系列。', 'この被削材に適した別の工具シリーズについてお問い合わせください。'],
    'Standard drill bodies cannot reach this depth': ['目前標準刀體的鑽孔深度不足', '標準ボディでは必要な深さに届きません'],
    'If this diameter and depth must be maintained, ask about a longer drill body or another tool solution.': ['若須維持此孔徑與深度，請洽詢較長刀體或其他刀具方案。', 'この穴径と深さが必要な場合は、より長いボディや別の工具についてお問い合わせください。'],
    'Available depth varies by diameter. Enter the diameter to check; if this depth must be maintained, ask about another tool solution.': ['各刀徑的可用深度不同，請填寫孔徑核對。若須維持此深度，請洽詢其他刀具方案。', '加工可能な深さは穴径によって異なります。穴径を入力して確認してください。この深さが必要な場合は別の工具についてお問い合わせください。'],
    'No verified standard pairing data is available': ['尚無可核對的標準配對資料', '標準の組み合わせを確認できません'],
    'This finder matches listed nominal diameters. Neither series lists this size, so no standard part can be selected directly.': ['本頁按標準名目刀徑配對，兩系列均未列出此尺寸，無法直接選用標準料號。', 'カタログの呼び径で照合します。どちらのシリーズにもこの寸法がなく、標準品を直接選択できません。'],
    'The available catalog data cannot confirm this job. Check the reasons below.': ['目前型錄資料不足以確認這組需求，請依下方原因核對。', 'カタログの情報だけでは適合を確認できません。下記の理由をご確認ください。'],
    'Check each series catalog. If this diameter must be maintained, ask about another tool solution.': ['請核對各系列型錄。若須維持此孔徑，請洽詢其他刀具方案。', '各シリーズのカタログをご確認ください。この穴径が必要な場合は、別の工具についてお問い合わせください。'],
    // 由鑽孔初篩直接連到的資料說明頁。
    'Drilling Catalog & Data Notes | Nine9 Support Center': ['鑽孔型錄與資料說明｜Nine9 支援中心', '穴あけカタログとデータの説明｜Nine9 サポートセンター'],
    '← Back to drilling finder': ['← 回到鑽孔選型', '← ドリル選定に戻る'],
    'NINE9 · DRILLING CATALOGS': ['NINE9 · 鑽孔型錄', 'NINE9 · ドリルカタログ'],
    'Drilling catalog & data notes': ['鑽孔型錄與資料說明', 'ドリルカタログとデータの説明'],
    'Each product maintains its own catalog, bodies, cutting data and manufacturer questions. Open the relevant product for details.': ['各產品分別維護型錄、刀體、切削資料與原廠待確認問題。請開啟對應產品查看詳細資料。', 'カタログ、ボディ、切削条件、メーカーへの確認事項は製品ごとに管理しています。詳しくは各製品のページをご覧ください。'],
    '51 standard bodies, catalog pages 136–141. Inner and outer edges use the same insert model. Cutting conditions follow the selected 3D / 4D body and application.': ['型錄第 136–141 頁列有 51 個標準刀體。內外刃使用同型刀片，切削條件依所選 3D 或 4D 刀體與工法決定。', 'カタログ 136～141 ページに標準ボディ 51 種を掲載しています。内刃と外刃は同じインサートです。選択した 3D または 4D ボディと用途に応じて切削条件を決めます。'],
    'Open product tool →': ['進入產品工具 →', '製品の設定ツールを開く →'],
    'Manufacturer questions →': ['原廠待確認清單 →', 'メーカーへの確認事項 →'],
    'SPD · CENTER + PERIPHERY': ['SPD · 中心導引＋外刃', 'SPD · センターパイロット＋外周刃'],
    "81 standard bodies, catalog pages 128–135. Center and peripheral inserts are paired separately. Through-coolant of at least 10 bar is required. The 7D class is selected automatically from the chosen body's catalog T / nominal D, independently of the required hole depth. Exactly 7D has no listed row and still requires manufacturer confirmation.": ['型錄第 128–135 頁列有 81 個標準刀體。中心刀片與外刃分開配對，內冷壓力至少為 10 bar。7D 分組依所選刀體型錄 T ÷ 標稱 D 自動判定，與需求孔深無關。恰好 7D 的資料仍待原廠確認。', 'カタログ 128～135 ページに標準ボディ 81 種を掲載しています。中心刃と外周刃のインサートを個別に選びます。内部給油圧は 10 bar 以上必要です。7D 区分は必要な穴深さにかかわらず、選択したボディのカタログ値 T ÷ 呼び径 D で自動判定します。ちょうど 7D の場合は記載がなく、メーカー確認が必要です。'],
    'The finder checks material suitability, then matches actual part numbers by nominal diameter and required depth. Recommendations start with the shortest catalog drilling depth T. Materials without a suitable catalog pairing receive no recommendation or selection link. These two families are not recommended for non-ferrous metals. When the shorter family meets the required depth, selection of the longer family is disabled; its catalog remains available. Shank diameter is shown in the results for checking the clamping interface.': ['先確認材料適用性，再依標稱孔徑與需求深度比對實際料號，依型錄可鑽深 T 由短到長推薦。型錄未列對應材料時，沒有推薦或選用入口。兩系列均不建議加工非鐵金屬。若較短系列符合需求，較長系列僅供查閱型錄。請用結果中的柄徑核對夾持介面。', '被削材の適合性を確認し、呼び径と必要な深さで品番を照合します。カタログの穴あけ深さ T が短い順に推奨します。適合表にない被削材には推奨品や選択リンクを表示しません。両シリーズとも非鉄金属には推奨していません。短いシリーズで必要な深さを満たせば、長いシリーズではカタログの閲覧のみ可能です。結果のシャンク径で取付部をご確認ください。'],
    // 雕刻頁的原始文字為繁體中文，需另外提供英文。
    'NINE9 · ENGRAVING TOOL FINDER': ['NINE9 · 雕刻刀選型', 'NINE9 · 彫刻工具選定'],
    'FIND YOUR TOOL': ['刀具選型', '工具選定'],
    'CATALOG MATCH': ['型錄比對', 'カタログ照合'],
  };
  const engraving = {
    '雕刻刀選型 Engraving｜Nine9 支援中心': ['彫刻工具の選定｜Nine9 サポートセンター', 'Engraving Tool Finder | Nine9 Support Center'],
    '從刻線寬度、雕刻深度、材料與角度，比對 Nine9 雕刻刀系列。': ['線幅、彫刻深さ、被削材、角度から Nine9 の彫刻工具を比較します。', 'Compare Nine9 engraving tools by line width, depth, material and angle.'],
    '目前位置': ['現在位置', 'Breadcrumb'],
    '依加工用途找產品': ['加工用途から製品を探す', 'Products by Application'],
    '雕刻 Engraving': ['彫刻', 'Engraving'],
    '你想刻出多細的線？': ['どれくらいの線幅で彫刻しますか？', 'How fine a line do you need?'],
    '從刻線寬度或深度開始，找到合適的雕刻刀系列。': ['線幅または深さを指定して、適切な彫刻工具を探します。', 'Start with the line width or depth to find a suitable engraving tool.'],
    'Nine9 X060 可換式刀片雕刻刀': ['Nine9 X060 刃先交換式彫刻工具', 'Nine9 X060 indexable engraving tool'],
    '一支刀柄，多種雕刻角度': ['1 本のホルダで複数の彫刻角度に対応', 'One holder for multiple engraving angles'],
    '設定你的刻線': ['彫刻する線の条件', 'Define your engraving'],
    '線寬、深度至少填一項，其餘可先不指定。': ['線幅と深さのいずれかを入力してください。その他は任意です。', 'Enter a line width, a depth or both. Other fields are optional.'],
    '清除條件': ['条件をクリア', 'Reset filters'],
    '刻槽角度': ['溝角度', 'Groove angle'],
    '不指定，幫我找': ['角度を指定しない', 'Any angle'],
    '圖面有要求時再選擇。': ['図面に指定がある場合に選択してください。', 'Choose an angle if specified on the drawing.'],
    '雕刻深度': ['彫刻深さ', 'Engraving depth'],
    '例如 0.2': ['例 0.2', 'e.g. 0.2'],
    '從工件表面量起的總深度。': ['ワーク表面から測った全深さです。', 'Total depth measured from the workpiece surface.'],
    '刻線寬度': ['線幅', 'Line width'],
    '例如 0.5': ['例 0.5', 'e.g. 0.5'],
    '刻出來的線條實際寬度。': ['彫刻した線の実際の幅です。', 'Actual width of the engraved line.'],
    '工件材料': ['被削材', 'Workpiece material'],
    '先不指定材料': ['被削材を指定しない', 'Any material'],
    '比對有切削資料的刀片牌號。': ['切削データがあるインサート材種を照合します。', 'Check insert grades with published cutting data.'],
    '試試看': ['入力例', 'Try an example'],
    '細線標記': ['細線マーキング', 'Fine marking'],
    '較深刻槽': ['深い溝', 'Deeper groove'],
    '薄淺雕刻': ['浅彫り', 'Shallow engraving'],
    '刻槽剖面示意：W為上方刻線寬度，t為向下深度，α為兩側夾角。非比例圖。': ['溝の断面図。W は上部の線幅、t は深さ、α は溝の開き角です。縮尺は実寸と異なります。', 'Groove cross section. W is the width at the top, t is the depth and α is the included angle. Not to scale.'],
    '看工件的刻槽剖面': ['ワークの溝断面', 'Groove cross section'],
    '依線寬、深度與角度找刀具': ['線幅、深さ、角度で工具を選定', 'Find tools by width, depth and angle'],
    '找到適合的雕刻刀': ['条件に合う彫刻工具', 'Find a suitable engraving tool'],
    '5 個系列可比較': ['5 シリーズを比較できます', '5 families to compare'],
    '先瀏覽系列，或填入加工需求縮小範圍。': ['シリーズを比較するか、加工条件を入力して絞り込んでください。', 'Browse the families or enter your requirements to narrow the results.'],
    '已比對型錄的線寬與深度範圍；實際槽底形狀及兩者的對應關係，選定刀片後再確認。': ['カタログの線幅と深さの範囲を照合しました。インサート選定後に実際の溝底形状と線幅・深さの関係を確認してください。', 'The catalog ranges for width and depth have been checked. After choosing an insert, confirm the groove bottom and the relationship between width and depth.'],
    '淬硬鋼請在下一步補充 HRC 硬度，各系列的適用上限不同。': ['焼入れ鋼では、次の画面で HRC 硬さを入力してください。上限はシリーズによって異なります。', 'For hardened steel, enter the HRC hardness in the next step. Each family has its own limit.'],
    '雕刻刀系列': ['彫刻工具シリーズ', 'Engraving tool families'],
    '查看未符合的系列': ['条件外のシリーズを表示', 'Show excluded families'],
    '選定系列後，再把設定補齊。': ['シリーズを選んで詳細条件を設定します。', 'Complete the setup after choosing a family.'],
    '確認刀尖底形、夾持柄徑與機台轉速，再決定刀片與切削條件。': ['刃先形状、シャンク径、主軸回転数を確認してから、インサートと切削条件を決めてください。', 'Check the tip shape, shank diameter and spindle speed before choosing the insert and cutting conditions.'],
    'NC Spot Drill 產品資料': ['NC Spot Drill 製品情報', 'NC Spot Drill product information'],
    '型錄資料：Engraving Tool，p.68–83': ['Engraving Tool カタログ 68～83 ページ', 'Engraving Tool catalog, pp. 68–83'],
    '查看產品型錄 PDF': ['製品カタログ PDF を開く', 'View product catalog PDF'],
    '關閉規格視窗': ['仕様画面を閉じる', 'Close specifications'],
    '碳鋼': ['炭素鋼', 'Carbon steel'],
    '合金鋼': ['合金鋼', 'Alloy steel'],
    '不鏽鋼': ['ステンレス鋼', 'Stainless steel'],
    '鑄鐵': ['鋳鉄', 'Cast iron'],
    '非鐵金屬': ['非鉄金属', 'Non-ferrous metals'],
    '淬硬鋼': ['焼入れ鋼', 'Hardened steel'],
    '鈦／鈦合金': ['チタン／チタン合金', 'Titanium / titanium alloys'],
    '細緻刻字・多角度刀尖': ['細字彫刻・豊富な先端角', 'Fine lettering with multiple tip angles'],
    '30° 至 90°，可依刻槽需求選擇小平底或圓弧底刀尖。': ['先端角は 30°～90°。溝形状に合わせて微小平底または丸底の刃先を選びます。', 'Choose a small flat or radiused tip from 30° to 90° to suit the groove.'],
    '45° V 型雕刻': ['45° V 溝彫刻', '45° V-groove engraving'],
    '60° V 型雕刻': ['60° V 溝彫刻', '60° V-groove engraving'],
    '適合較寬刻線；依刀片牌號選擇不同最小刻線寬度。': ['幅広の線に適しています。最小線幅はインサート材種によって異なります。', 'Suitable for wider lines. The minimum width varies by insert grade.'],
    'W03 與 W06 刀片涵蓋不同刻線寬度及深度。': ['W03 と W06 のインサートは対応する線幅と深さが異なります。', 'W03 and W06 inserts cover different line widths and depths.'],
    '薄淺刻字・細柄刀具': ['浅い文字彫刻・細径シャンク', 'Shallow lettering with a slim shank'],
    'Ø4 mm 刀柄，依刻線尺寸選擇 S101、S102 或 S103 刀片。': ['Ø4 mm シャンク。線の寸法に応じて S101、S102、S103 のインサートを選びます。', 'With the Ø4 mm shank, choose an S101, S102 or S103 insert to suit the line dimensions.'],
    '60°／90° 多用途雕刻': ['60°／90° 多用途彫刻', '60° / 90° multipurpose engraving'],
    '搭配型錄所列 NC Spot Drill 基本刀柄，選擇對應角度的雕刻刀片。': ['カタログ記載の NC Spot Drill 標準ホルダに、必要な角度の彫刻インサートを組み合わせます。', 'Pair a listed NC Spot Drill basic holder with the engraving insert for your angle.'],
    '依刀片確認': ['インサートごとに確認', 'Check the insert'],
    '瀏覽型錄規格': ['カタログ仕様', 'Browse catalog specifications'],
    '需核對槽形或加工條件': ['溝形状または加工条件の確認が必要', 'Check groove shape or cutting conditions'],
    '目前條件未符合': ['現在の条件に不適合', 'Outside the selected conditions'],
    '刻線寬度範圍': ['線幅の範囲', 'Line width range'],
    '雕刻深度上限': ['最大彫刻深さ', 'Maximum engraving depth'],
    '刀尖角度': ['先端角', 'Tip angle'],
    '可選夾持柄徑': ['選択可能なシャンク径', 'Available shank diameters'],
    '查看系列規格': ['シリーズ仕様を見る', 'View family specifications'],
    '查看候選刀片': ['候補のインサートを見る', 'View candidate inserts'],
    '先核對這些候選系列': ['候補シリーズの確認事項', 'Review these candidate families'],
    '尺寸上仍有可能，但型錄缺少直接確認的條件。展開卡片，看看需要補充什麼。': ['寸法は適合する可能性がありますが、カタログだけでは判断できません。カードを開いて必要な確認事項をご覧ください。', 'The dimensions may fit, but the catalog lacks details to confirm a match. Open a card to see what to check.'],
    '目前沒有同時符合的刀片': ['すべての条件を満たすインサートがありません', 'No insert matches all conditions'],
    '可以先放寬角度，或檢查線寬與深度。下方保留各系列未符合的原因供你比較。': ['角度の指定を外すか、線幅と深さをご確認ください。下に各シリーズが条件に合わない理由を表示しています。', 'Try removing the angle filter or checking the width and depth. Compare the reasons for each excluded family below.'],
    '圓角 V 形／小平底': ['丸み付き V 形／微小平底', 'Rounded V / small flat tip'],
    '圓弧底': ['丸底', 'Radiused bottom'],
    '角形刀尖': ['角形刃先', 'Angular tip'],
    '系列規格': ['シリーズ仕様', 'Family specifications'],
    '候選刀片': ['候補のインサート', 'Candidate inserts'],
    '以下列出此系列的型錄規格，尚未完成材料與加工條件配對。': ['このシリーズのカタログ仕様です。被削材と加工条件の照合はまだ完了していません。', 'These are the catalog specifications for this family. Material and cutting conditions still need to be checked.'],
    '這是型錄範圍初篩；選定刀片後，再確認實際槽底形狀與機台條件。': ['カタログ範囲での一次選定です。インサート選定後に実際の溝底形状と機械条件を確認してください。', 'These initial matches use catalog ranges. After choosing an insert, check the actual groove bottom and machine conditions.'],
    '目前分別比對線寬與深度的型錄範圍；兩者組成的實際槽形，選定刀片後再確認。': ['線幅と深さはカタログ範囲と個別に照合しています。インサート選定後に両者で決まる実際の溝形状を確認してください。', 'Width and depth are checked separately against the catalog. Confirm the resulting groove shape after selecting an insert.'],
    '此系列可選夾持柄徑': ['このシリーズのシャンク径', 'Available shank diameters for this family'],
    '刀片／牌號': ['インサート／材種', 'Insert / grade'],
    '角度・底形': ['角度・底形状', 'Angle / bottom shape'],
    '線寬 mm': ['線幅 mm', 'Width mm'],
    '深度 mm': ['深さ mm', 'Depth mm'],
    '設定': ['設定', 'Setup'],
    '最小線寬需核對': ['最小線幅を要確認', 'Verify minimum width'],
    '加工條件需核對': ['加工条件を要確認', 'Check cutting conditions'],
    '帶入設定': ['設定を引き継ぐ', 'Use this setup'],
    '各刀片的範圍分別依型錄列出。可用刃角數不代表同時參與切削的齒數。': ['各インサートの範囲はカタログに基づきます。使用可能なコーナー数と同時に切削する刃数は異なります。', 'Ranges are listed per insert from the catalog. The number of usable corners does not indicate how many teeth cut simultaneously.'],
    '開啟切削設定工具': ['切削条件設定ツールを開く', 'Open cutting settings'],
    '產品技術資料': ['製品技術資料', 'Product technical data'],
    '核對原型錄 PDF': ['元のカタログ PDF を確認', 'Check the original catalog PDF'],
    '型錄資料載入失敗，請重新整理頁面。': ['カタログデータを読み込めませんでした。ページを再読み込みしてください。', 'Could not load the catalog data. Reload the page.'],
    '圓弧底刀片未列最小線寬，需確認實際槽形': ['丸底インサートの最小線幅が未記載のため、実際の溝形状を確認してください', 'The minimum width for the radiused insert is unlisted. Check the actual groove shape'],
    '尺寸表可達此深度，但材料切削表未涵蓋，需補充加工條件': ['寸法表では対応可能ですが、被削材の切削表にこの深さの記載がありません。加工条件をご確認ください', 'The dimension table allows this depth, but the material table does not cover it. Check the cutting conditions'],
    '先依尺寸初篩，材料與牌號於選定後確認': ['寸法で一次選定しています。選定後に被削材と材種を確認してください', 'Filtered by dimensions. Confirm the material and grade after selection'],
    '目前尺寸、角度與材料沒有同一片刀片可配對': ['寸法、角度、被削材のすべてに適合するインサートがありません', 'No single insert matches the dimensions, angle and material'],
    '請輸入大於 0 的刻線寬度': ['線幅には 0 より大きい値を入力してください', 'Enter a line width greater than 0'],
    '請輸入大於 0 的雕刻深度': ['彫刻深さには 0 より大きい値を入力してください', 'Enter an engraving depth greater than 0'],
    '請選擇型錄列出的角度': ['カタログ記載の角度を選択してください', 'Choose an angle listed in the catalog'],
    '請選擇清單中的工件材料': ['リストから被削材を選択してください', 'Choose a workpiece material from the list']
  };
  for (const [source, [ja, en]] of Object.entries(engraving)) labels[source] = [source, ja, en];

  // 選材清單和結果摘要共用同一組名稱，ISO 群組及碳含量保持原樣。
  function convert(text, lang) {
    const zh = lang === 'zh-TW', ja = lang === 'ja';
    const literal = s => labels[s]?.[zh ? 0 : ja ? 1 : 2];
    const tr = s => literal(s) ?? convert(s, lang) ?? s;
    let m;
    if ((m = /^([PMKNSH] · )(.+)$/.exec(text))) return m[1] + tr(m[2]);
    if ((m = /^(Carbon steel|Low alloy steel)( (?:· )?C ?[<>] ?0\.3%)$/.exec(text))) return tr(m[1]) + m[2];

    // 雕刻引擎以「；」串接多項命中或排除原因，另有獨立的硬度及槽形警示。
    if (!zh) {
      const english = !ja;
      if ((m = /^(.+) 工件硬度需符合此處候選刀片的條件：(.+)，請於下一步確認。$/.exec(text))) {
        return tr(m[1]) + (ja ? ' 次の画面でワークの硬さが候補インサートの条件（' + m[2] + '）を満たすか確認してください。' : ' In the next step, check that the workpiece meets the candidate hardness limits (' + m[2] + ').');
      }
      if ((m = /^(已比對型錄.+。) (淬硬鋼請.+。)$/.exec(text))) return tr(m[1]) + ' ' + tr(m[2]);
      if (text.includes('；') && !Object.hasOwn(labels, text)) {
        const parts = text.split('；');
        const translated = parts.map(s => tr(s));
        if (translated.some((s, i) => s !== parts[i])) return translated.join(ja ? '。' : '. ');
      }
      if ((m = /^(\d+) 種刀片／牌號符合初篩$/.exec(text))) return ja ? '適合するインサートと材種の組み合わせ ' + m[1] + ' 件' : m[1] + ' matching insert / grade ' + (m[1] === '1' ? 'pair' : 'pairs');
      if ((m = /^(\d+) 個系列符合初篩(?: · (\d+) 個需核對)?$/.exec(text))) {
        const result = ja ? m[1] + ' シリーズが適合' : m[1] + (m[1] === '1' ? ' family matches' : ' families match');
        return result + (m[2] ? ' · ' + m[2] + (ja ? ' シリーズは要確認' : ' to review') : '');
      }
      if ((m = /^(收合|查看)未符合的 (\d+) 個系列$/.exec(text))) return ja
        ? '条件外の ' + m[2] + ' シリーズを' + (m[1] === '查看' ? '表示' : '閉じる')
        : (m[1] === '查看' ? 'Show ' : 'Hide ') + m[2] + ' excluded ' + (m[2] === '1' ? 'family' : 'families');
      if ((m = /^最大 ([\d.]+(?: mm)?)$/.exec(text))) return (ja ? '最大 ' : 'Max. ') + m[1];
      if ((m = /^([A-Z0-9-]+) 刀片規格，尺寸單位為 mm。$/.exec(text))) return m[1] + (ja ? ' のインサート仕様（単位 mm）' : ' insert specifications in mm.');
      if ((m = /^訂購碼 (.+)$/.exec(text))) return (ja ? '注文コード ' : 'Order code ') + m[1];
      if ((m = /^(線寬|深度) (-?[\d.]+(?:e[+-]?\d+)? mm)$/.exec(text))) return (m[1] === '線寬' ? (ja ? '線幅 ' : 'Width ') : (ja ? '深さ ' : 'Depth ')) + m[2];
      if ((m = /^刻線寬 ([\d.]+ mm) 有候選刀片$/.exec(text))) return ja ? '線幅 ' + m[1] + ' に対応する候補あり' : 'Inserts available for a ' + m[1] + ' line';
      if ((m = /^深度 ([\d.]+ mm) 未超過候選刀片尺寸上限$/.exec(text))) return ja ? '深さ ' + m[1] + ' は候補インサートの上限以内' : 'Depth ' + m[1] + ' is within the insert limits';
      if ((m = /^有 (\d+°) 刀片$/.exec(text))) return m[1] + (ja ? ' のインサートあり' : ' inserts available');
      if ((m = /^此系列沒有 (\d+°) 刀片$/.exec(text))) return ja ? 'このシリーズには ' + m[1] + ' のインサートがありません' : 'No ' + m[1] + ' insert in this family';
      if ((m = /^(.+)有實體刀片／牌號配對$/.exec(text))) return ja ? tr(m[1]) + ' に適合するインサートと材種あり' : 'Matching insert and grade for ' + tr(m[1]);
      if ((m = /^型錄沒有此系列與(.+)的實體刀片配對$/.exec(text))) return ja ? 'このシリーズには ' + tr(m[1]) + ' に適合するインサートの記載がありません' : 'No insert listed in this family for ' + tr(m[1]);
      if (english && !/[\u3400-\u9fff]/.test(text)) return;
    }

    // 點鑽的超界、間隙及端點訊息需保留原始材料和角度條件。
    if (lang !== 'en') {
      const scope = s => {
        const parts = /^(.+) (?:at (\d+°)|across the listed angles)$/.exec(s);
        if (!parts) return tr(s);
        return tr(parts[1]) + ' · ' + (parts[2] || (zh ? '型錄所列角度' : 'カタログ掲載の全角度'));
      };
      if ((m = /^(.+) Cutting values need confirmation\.$/.exec(text))) return tr(m[1]) + (zh ? ' 切削值尚待確認。' : ' 切削条件は確認が必要です。');
      if ((m = /^(.+) · (All angles|\d+°) · (Any spot diameter|Ø.+? mm)$/.exec(text))) return [tr(m[1]), tr(m[2]), tr(m[3])].join(' · ');
      if ((m = /^(\d+) matching setups?$/.exec(text))) return zh ? m[1] + ' 種符合的組合' : '適合する組み合わせ ' + m[1] + ' 件';
      if ((m = /^(.+ Spot Drill) matching setup$/.exec(text))) return m[1] + (zh ? ' 符合的組合' : ' の適合する組み合わせ');
      if ((m = /^Spot diameter (Ø.+? mm) (.+)\.$/.exec(text))) {
        const reason = {
          'is too large': ['過大。', ' は大きすぎます。'],
          'is too small': ['過小。', ' は小さすぎます。'],
          'falls between the available ranges': ['落在適用範圍之間的空隙。', ' は適用範囲の間にあるため使用できません。'],
          'is outside the usable cutting section': ['超出可用切削區段。', ' は使用可能な切れ刃の範囲外です。']
        }[m[2]];
        if (reason) return (zh ? '點鑽直徑 ' : 'スポット径 ') + m[1] + reason[zh ? 0 : 1];
      }
      if ((m = /^No listed setup matches (.+)\.$/.exec(text))) return zh ? '沒有符合「' + scope(m[1]) + '」的型錄組合。' : scope(m[1]) + ' に適合する組み合わせはありません。';
      if ((m = /^(The maximum available spot diameter|The available ranges) for (.+?) (?:is|start at) (Ø.+? mm)\. No listed tool supports (Ø.+? mm) with these selections\.$/.exec(text))) {
        const high = m[1].startsWith('The maximum');
        return zh ? '在「' + scope(m[2]) + '」條件下，' + (high ? '最大點鑽直徑為 ' : '適用範圍從 ') + m[3] + (high ? '。' : ' 起。') + '型錄沒有支援 ' + m[4] + ' 的刀具。'
          : scope(m[2]) + ' の' + (high ? '最大スポット径は ' : '適用範囲の下限は ') + m[3] + ' です。' + m[4] + ' に対応する工具はありません。';
      }
      if ((m = /^No listed tool covers this diameter for (.+)\. The supported ranges are shown below\.$/.exec(text))) return zh ? '在「' + scope(m[1]) + '」條件下沒有支援此直徑的刀具。可用範圍如下。' : scope(m[1]) + ' でこの直径に対応する工具はありません。下記の範囲をご確認ください。';
      if ((m = /^For (.+), this boundary does not give a valid cutting depth\. Choose a diameter inside one of the available ranges below\.$/.exec(text))) return zh ? '在「' + scope(m[1]) + '」條件下，此邊界無法得到有效切削深度。請在下列範圍內選擇直徑。' : scope(m[1]) + ' ではこの境界値で有効な切込み深さが得られません。下記の範囲内から直径を選んでください。';
      if ((m = /^No (?:(\d+°) )?tool is listed for (.+)\.$/.exec(text))) return zh ? '型錄未列出適合' + tr(m[2]) + '的' + (m[1] || '') + '刀具。' : tr(m[2]) + ' に適合する ' + (m[1] || '') + ' 工具の記載がありません。';
      if ((m = /^Point angle (\d+°) is not available\.$/.exec(text))) return zh ? '目前沒有 ' + m[1] + ' 的刀尖角度。' : '先端角 ' + m[1] + ' は選択できません。';
      if ((m = /^(?:The available point angles for this material are|Listed point angles:) (.+)\.$/.exec(text))) return (zh ? '可選刀尖角度為 ' : '選択可能な先端角は ') + m[1] + (zh ? '。' : ' です。');
      if ((m = /^Available ranges: (.+)\.$/.exec(text))) return (zh ? '可用範圍為 ' : '適用範囲は ') + m[1].replace(/above /g, '> ').replace(/; /g,'、').replace(' (open lower limits are excluded)', zh ? '（標示 > 時不含下限）' : '（> の付く下限値は含みません）') + (zh ? '。' : ' です。');

      // 鑽孔建議、刀體選項與未符合原因。孔徑公差仍只記錄使用者的需求。
      if ((m = /^Required hole range: (.+? mm)\. Tolerances are recorded as job requirements\.$/.exec(text))) return zh ? '要求孔徑範圍為 ' + m[1] + '。公差作為加工需求紀錄。' : '必要な穴径範囲は ' + m[1] + ' です。寸法許容差は加工要件として記録します。';
      if ((m = /^([\d,.]+ mm) deep$/.exec(text))) return (zh ? '深度 ' : '深さ ') + m[1];
      if ((m = /^Recommended: (.+)\. Drilling depth (T.+? mm) — the shortest size that meets your requirements\.$/.exec(text))) return zh ? '優先推薦 ' + m[1] + '，可鑽深 ' + m[2] + '，為符合需求的最短尺寸。' : '推奨品 ' + m[1] + '。穴あけ深さ ' + m[2] + ' で、条件を満たす最短サイズです。';
      if ((m = /^(\d+) selectable famil(?:y|ies) · (\d+) matching bodies$/.exec(text))) return zh ? m[1] + ' 個系列可選 · ' + m[2] + ' 個刀體尺寸符合' : '選択可能なシリーズ ' + m[1] + ' 件 · 適合ボディ ' + m[2] + ' 件';
      if ((m = /^(\d+) drill families · Enter diameter and depth first$/.exec(text))) return m[1] + (zh ? ' 個鑽孔系列 · 請先填孔徑與深度' : ' シリーズ · まず穴径と深さを入力してください');
      if ((m = /^(\d+) (matching|standard) bod(?:y|ies)( · Unavailable)?$/.exec(text))) {
        const hit = m[2] === 'matching';
        return zh ? m[1] + (hit ? ' 個刀體尺寸符合' : ' 個標準刀體') + (m[3] ? ' · 暫不開放' : '') : (hit ? '適合ボディ ' : '標準ボディ ') + m[1] + ' 件' + (m[3] ? ' · 選択不可' : '');
      }
      if (/^(?:Shortest · )?.+ · Shank Ø[\d,.]+$/.test(text)) return text.replace(/^Shortest/, zh ? '最短尺寸' : '最短サイズ').replace('Shank ', zh ? '柄徑 ' : 'シャンク径 ');
      if (/^Ø.+? mm · Drilling depth T.+? mm · Shank Ø.+? mm$/.test(text)) return text.replace('Drilling depth', zh ? '可鑽深' : '穴あけ深さ').replace('Shank', zh ? '後柄' : 'シャンク径');
      if (/(?:^| · )Catalog p\d+(?: ↗)?$/.test(text)) return text.replace(/^Center /, zh ? '中心 ' : '中心刃 ').replace(' / Periphery ', zh ? ' / 外刃 ' : ' / 外周刃 ').replace('Catalog p', zh ? '型錄 p' : 'カタログ p');
      if ((m = /^(Super (?:Power )?Drill) meets the required depth with a shorter drill body\. This series is not available for selection\.$/.exec(text))) return zh ? m[1] + ' 的較短刀體已能滿足需求深度，本系列暫不開放選用。' : m[1] + ' の短いボディで必要な深さに届くため、このシリーズは選択できません。';
      if ((m = /^No recommended standard tool for (.+)$/.exec(text))) return zh ? '目前沒有適用「' + tr(m[1]) + '」的標準刀具' : tr(m[1]) + ' 用の推奨標準工具はありません';
      if ((m = /^This series has no recommended catalog pairing for (.+)\.$/.exec(text))) return zh ? '此系列沒有適用於' + tr(m[1]) + '的型錄推薦組合。' : 'このシリーズには ' + tr(m[1]) + ' 用の推奨組み合わせがありません。';
      if ((m = /^For (.+), neither series has a recommended catalog pairing\.$/.exec(text))) return zh ? '兩系列均無適用於' + tr(m[1]) + '的推薦配對。' : 'どちらのシリーズにも ' + tr(m[1]) + ' 用の推奨組み合わせがありません。';
      if ((m = /^For (.+), no standard pairing meets both material suitability and the required dimensions\.$/.exec(text))) return zh ? '目前沒有同時符合' + tr(m[1]) + '及需求尺寸的標準配對。' : tr(m[1]) + ' と指定寸法の両方に適合する標準の組み合わせがありません。';
      if ((m = /^Standard (Ø.+? mm) drill bodies cannot reach this depth$/.exec(text))) return zh ? m[1] + ' 的標準刀體深度不足' : '標準の ' + m[1] + ' ボディでは必要な深さに届きません';
      if ((m = /^Required depth: (.+? mm)\. The greatest verified catalog drilling depth (at this diameter|across both series) is (T.+? mm), short by (.+? mm)\.$/.exec(text))) {
        const fixed = m[2] === 'at this diameter';
        return zh ? '需求深度 ' + m[1] + '。' + (fixed ? '此孔徑' : '兩系列中') + '最大可鑽深 ' + m[3] + '，仍短 ' + m[4] + '。' : '必要な深さは ' + m[1] + ' です。' + (fixed ? 'この穴径' : '両シリーズ') + 'で確認できる最大穴あけ深さは ' + m[3] + ' で、' + m[4] + ' 不足しています。';
      }
      if ((m = /^No standard (Ø.+? mm) drill body is listed(?: in the catalog\. (.+))?$/.exec(text))) {
        const title = zh ? '型錄未列 ' + m[1] + ' 的標準刀體' : m[1] + ' の標準ボディはカタログにありません';
        return title + (m[2] ? '。' + tr(m[2]) : '');
      }
      if ((m = /^Nearby listed nominal diameters are (.+? mm)\. Match the actual nominal diameter\.$/.exec(text))) return zh ? '鄰近標準孔徑為 ' + m[1] + '，需按實際名目刀徑配對。' : '近い呼び径は ' + m[1] + ' です。実際の呼び径に合わせて選定してください。';
      if ((m = /^This series lists nominal diameters within (.+? mm)\.$/.exec(text))) return zh ? '本系列標準孔徑範圍為 ' + m[1] + '。' : 'このシリーズの呼び径の範囲は ' + m[1] + ' です。';
      if ((m = /^(.+); part (.+)\. The required depth of (.+? mm) exceeds this capacity by (.+? mm)\.$/.exec(text))) {
        const size = /^For (Ø.+? mm), the longest listed drilling depth is (T.+? mm)$/.exec(m[1]);
        const any = /^Across this series, the greatest listed drilling depth is (T.+? mm) \((Ø.+? mm)\)$/.exec(m[1]);
        if (size || any) {
          const d = size ? size[1] : any[2], depth = size ? size[2] : any[1];
          return zh ? (size ? d + ' 的' : '本系列') + '最大可鑽深為 ' + depth + '（' + (any ? d + '、' : '') + '料號 ' + m[2] + '）。需求深度 ' + m[3] + ' 超出 ' + m[4] + '。' : (size ? d + ' の' : 'このシリーズの') + '最大穴あけ深さは ' + depth + '（' + (any ? d + '、' : '') + '品番 ' + m[2] + '）です。必要な深さ ' + m[3] + ' に対し ' + m[4] + ' 不足しています。';
        }
      }
    }
    // 複合摘要依原節點分段，無文字的項目（尺寸、牌號）直接保留。
    if (text.includes(' · ')) {
      const parts = text.split(' · ');
      const result = parts.map(s => tr(s)).join(' · ');
      if (text !== result) return result;
    }
    return undefined;
  }

  window.NINE9_I18N.register(labels, convert);
})();
