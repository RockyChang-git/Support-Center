/* 與銑削初篩共用材料、刀徑和安裝方式。條件與警語內的數值保持型錄原文。 */
(() => {
  'use strict';
  const api = window.NINE9_I18N;
  api.register({
    'Power Mill cutting data | Nine9 Support Center':['Power Mill 切削資料｜Nine9 支援中心','Power Mill 切削データ｜Nine9 サポートセンター'],
    'Milling · Catalog data':['銑削 · 型錄資料','フライス加工 · カタログデータ'],
    '← Milling tool finder':['← 回到銑削選型','← フライス工具の選定に戻る'],
    'Cutter setup':['銑刀設定','カッタの設定'],
    'Find by part number or cutter Ø':['依料號或刀徑搜尋','品番または刃径で検索'],
    'Clear search':['清除搜尋','検索をクリア'],
    'No cutters found. Try another part number or diameter.':['查無銑刀，請改用其他料號或刀徑。','該当するカッタがありません。別の品番または刃径で検索してください。'],
    'View cutting data ↓':['查看切削資料 ↓','切削データを見る ↓'],
    '↑ Edit cutter setup':['↑ 返回銑刀設定','↑ カッタの設定に戻る'],
    'Series drawing':['系列尺寸圖','シリーズ寸法図'],
    'Select an insert to apply its grade and radius.':['點選刀片，帶入對應的牌號與刀尖半徑。','インサートを選択すると、材種とコーナ半径が設定されます。'],
    'Cutter part number':['銑刀料號','カッタ品番'],
    'Select a cutter':['選擇銑刀','カッタを選択'],
    'Select material':['選擇材料','被削材を選択'],
    'Clear insert filters':['清除刀片篩選條件','インサートの絞り込みを解除'],
    'All grades':['不限牌號','すべての材種'],
    'Cutting data':['切削資料','切削データ'],
    'Matching inserts':['符合條件的刀片','該当するインサート'],
    'Catalog inserts':['型錄刀片','カタログ掲載インサート'],
    'Insert choices':['可選刀片','選択可能なインサート'],
    'Insert':['刀片','インサート'],
    'Grade':['牌號','材種'],
    'Product resources':['產品資料','製品資料'],
    'All cutting tools':['全部切削工具','すべての切削工具'],
    'Power Mill references':['Power Mill 參考資料','Power Mill 参考資料'],
    'Catalog':['型錄','カタログ'],
    'Series drawing ·':['系列尺寸圖 ·','シリーズ寸法図 ·'],
    'Length L':['長度 L','全長 L'],
    'Teeth Z':['刃數 Z','刃数 Z'],
    'Example setup · Ø16 mm, cylindrical shank, SCM440. Change the cutter or material to look up your setup.':['選型範例 · Ø16 mm 圓柱直柄，材料 SCM440。可變更銑刀或材料來查詢。','選定例 · Ø16 mm ストレートシャンク、被削材 SCM440。カッタまたは被削材を変更して検索できます。'],
    'This cutter is not listed. Choose a part number from the catalog.':['型錄未列出這支銑刀，請重新選擇料號。','このカッタは未掲載です。カタログの品番を選んでください。'],
    'The shared radius or grade is not listed for this cutter. Check the insert and select the material again.':['這支銑刀未列出連結中的半徑或牌號。請核對刀片並重新選擇材料。','リンクの半径または材種はこのカッタに対応していません。インサートを確認し、被削材を選び直してください。'],
    'Confirm the extension and assembled reach separately.':['請另行確認延長桿及組裝後的有效伸出長度。','エクステンションと組付け後の有効突出し長さを別途確認してください。'],
    'Select a cutter part number to see the available inserts.':['請選擇銑刀料號以查看可用刀片。','カッタ品番を選択すると対応するインサートが表示されます。'],
    'Select a work material to see catalog cutting ranges and matching grades.':['請選擇工件材料以查看型錄切削範圍及適用牌號。','被削材を選択すると、カタログの切削条件範囲と対応材種が表示されます。'],
    'The selected material has no cutting row for this cutter. Choose another material or cutter.':['這支銑刀沒有該材料的切削資料，請選擇其他材料或銑刀。','このカッタには選択した被削材の切削データがありません。別の被削材またはカッタを選択してください。'],
    'Hardened steel calls for NC2032. The C04 insert list only includes NC30. No C04 cutting values are shown.':['淬硬鋼指定 NC2032，但 C04 刀片僅列出 NC30，因此不顯示 C04 切削值。','焼入れ鋼には NC2032 が指定されていますが、C04 は NC30 のみのため、切削値は表示されません。'],
    'NC2032 inserts are listed for A06, but the A06 cutting table has no data for this grade.':['A06 有列出 NC2032 刀片，但切削表未提供此牌號的資料。','A06 に NC2032 インサートの記載はありますが、切削条件表にこの材種のデータはありません。'],
    'No listed insert matches this material, grade and radius together. Try clearing the insert filters.':['沒有刀片同時符合材料、牌號和半徑，請清除刀片篩選條件後再試。','被削材、材種、半径をすべて満たすインサートがありません。絞り込みを解除してください。'],
    'No matching inserts.':['沒有符合條件的刀片。','該当するインサートはありません。'],
    'Grade mismatch. Available alternatives':['所選牌號不符，可改用以下刀片','選択した材種は適合しません。代替候補をご確認ください。'],
    'Cutting speed · Vc':['切削速度 · Vc','切削速度 · Vc'],
    'Feed per tooth · fz':['每刃進給 · fz','一刃送り · fz'],
    'Enlarge diagram':['放大剖面圖','断面図を拡大'],
    'Close diagram':['關閉剖面圖','断面図を閉じる'],
    'Switch to':['切換至','図の切り替え'],
    'Schematic only. Not to scale.':['剖面示意圖，未按實際比例繪製。','断面の模式図です。実際の縮尺とは異なります。'],
    'Depth of cut · Ap':['軸向切深 · Ap','軸方向切込み · Ap'],
    'Width of cut · Ae':['徑向切寬 · Ae','径方向切込み · Ae'],
    'mm/tooth':['mm/刃','mm/刃'],
    'Check the operation against the catalog figures. The operation names still need confirmation.':['請依型錄圖示核對工法，工法名稱仍待確認。','カタログの図で加工方法を照合してください。加工方法の名称は確認中です。']
  }, (text, lang) => {
    if (lang === 'en') return;
    const ja = lang === 'ja';
    let m;
    if ((m = text.match(/^Choose a cutter · (\d+)$/))) return ja ? 'カッタを選択（'+m[1]+' 件）' : '選擇銑刀（共 '+m[1]+' 支）';
    if ((m = text.match(/^(90° shoulder milling|Torus radius milling|Screw-fit head|Cylindrical shank) · (.+)$/))) return api.translate(m[1])+' · '+api.translate(m[2]);
    if ((m = text.match(/^Catalog p\. (\d+) ↗$/))) return (ja ? 'カタログ ' : '型錄 ')+'p. '+m[1]+' ↗';
    if ((m = text.match(/^(Figure|Catalog diagram) (\d+)$/))) return (m[1] === 'Figure' ? (ja?'図 ':'圖 ') : (ja?'カタログ図 ':'型錄圖 '))+m[2];
    if ((m = text.match(/^Keep the ramp angle below ([\d.]+)°\. The catalog specifies a ([\d.]+)% feed reduction for slotting\. The ranges above are unadjusted\.$/))) {
      return ja ? 'ランピング角は '+m[1]+'° 未満としてください。溝加工ではカタログの指定により送りを '+m[2]+'% 下げます。上記は調整前の範囲です。'
        : '斜坡進刀角須小於 '+m[1]+'°。型錄指定開槽時進給降低 '+m[2]+'%，上方顯示的是調整前的範圍。';
    }
    if ((m = text.match(/^The catalog recommends Ae below ([\d.]+) mm\.( This row applies only below 52 HRC\.)?$/))) {
      return ja ? 'カタログの推奨は Ae '+m[1]+' mm 未満です。'+(m[2]?'この行は 52 HRC 未満にのみ適用されます。':'')
        : '型錄建議 Ae 小於 '+m[1]+' mm。'+(m[2]?'此列僅適用於低於 52 HRC 的材料。':'');
    }
  });
})();
