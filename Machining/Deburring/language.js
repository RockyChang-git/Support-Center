/* 去毛邊初篩專用文字。英文沿用頁面原文，譯文依序為繁體中文、日文。 */
window.NINE9_I18N.register({
  'Choose an edge, material and angle to compare inserts.': ['選擇去毛邊位置、工件材料與夾角，比較適用刀片。', 'バリを取る位置、被削材、刃先角を選んでインサートを比較します。'],
  'Front · Ø6.8 mm': ['正面 · Ø6.8 mm', '表面 · Ø6.8 mm'],
  'Back · Ø8.8 mm': ['背面 · Ø8.8 mm', '裏面 · Ø8.8 mm'],
  'Filters': ['篩選條件', '絞り込み条件'],
  // 材料按鈕將 ISO 代號分開顯示。其餘材料名稱沿用共用字典。
  'Non-ferrous metals': ['非鐵金屬', '非鉄金属'],
  'Hardened steel (HRC < 60)': ['淬硬鋼（HRC < 60）', '焼入れ鋼（HRC < 60）'],
  'Refine by series': ['依系列進一步篩選', 'シリーズ別に絞り込む'],
  'All series': ['全部系列', '全シリーズ'],
  'Remove filter': ['移除條件', '条件を解除'],
  'Reference only': ['僅供參考', '参考値のみ'],
  'Hole Ø and workpiece C are for reference only.': ['孔徑及工件倒角 C 僅供參考。', '穴径とワークの面取り量 C は参考値です。'],
  'Clear grade': ['不限刀片牌號', 'インサート材種の指定を解除'],
  'Depth T': ['深度 T', '深さ T'],
  'NC depth T': ['NC 深度 T', 'NC 深さ T'],
  'Hole Ø': ['孔徑 Ø', '穴径 Ø'],
  'Workpiece C': ['工件倒角 C', 'ワークの面取り量 C'],
  'Set C to 0.1 mm': ['將 C 設為 0.1 mm', 'C を 0.1 mm に設定'],
  'Use the catalog T dimension. Hole diameter and workpiece C do not determine T.': ['請使用型錄深度 T。孔徑和工件倒角 C 無法換算出 T。', 'カタログの深さ T を使用してください。穴径とワークの面取り量 C から T は求められません。'],
  'Back access requires a separate clearance check. NC is listed for front edges only.': ['背面加工須另行確認進刀間隙。型錄中 NC 僅列正面加工。', '裏面加工では進入時のすきまを別途確認してください。NC は表面加工のみカタログに掲載されています。'],
  'Choose a series to filter by size or tool geometry.': ['選擇系列後，可依尺寸或刀具規格篩選。', 'シリーズを選ぶと、寸法や工具形状で絞り込めます。'],
  'Hole chart active for front edges at C = 0.1 mm. Verify clearance separately.': ['已套用正面 C = 0.1 mm 孔徑表。請另行確認進刀間隙。', '表面の C = 0.1 mm 用の穴径表を適用中です。進入時のすきまは別途確認してください。'],
  'Enter the hole diameter to check the 0.1C chart.': ['輸入孔徑即可查詢 0.1C 孔徑表。', '穴径を入力すると、0.1C の穴径表で照合できます。'],
  'Hole Ø filters the MCC chart only at C = 0.1 mm. Other dimensions are for reference.': ['僅在 C = 0.1 mm 時依孔徑篩選 MCC。其他尺寸僅供參考。', 'MCC の穴径表で絞り込めるのは C = 0.1 mm の場合のみです。その他の寸法は参考値です。'],

  // 結果列表、手機導覽與讀屏提示。
  'View results': ['查看結果', '結果を表示'],
  '↑ Edit filters': ['↑ 調整篩選條件', '↑ 条件を変更'],
  'Matching inserts': ['符合條件的刀片', '条件に合うインサート'],
  'Insert or order code': ['刀片型號或訂購碼', '型番または注文コード'],
  'Select an insert to view holders and cutting data.': ['選擇刀片，查看適用刀桿與切削資料。', 'インサートを選ぶと、適合ホルダと切削データを確認できます。'],
  'Front edge · X060 holders': ['正面 · X060 刀桿', '表面 · X060 ホルダ'],
  'Front, back or both · 6 flutes': ['正面、背面或雙面 · 6 刃', '表面・裏面・両面 · 6 枚刃'],
  'Insert / Order code': ['刀片型號／訂購碼', '型番／注文コード'],
  'Angle': ['角度', '角度'],
  'Flutes': ['刃數', '刃数'],
  'Insert Ø (mm)': ['刀片直徑 Ø（mm）', 'インサート径 Ø（mm）'],
  'Show fewer inserts': ['收合刀片清單', '一覧を折りたたむ'],

  // 查無結果時，只解除使用者指定的限制。
  'No matching inserts': ['查無符合條件的刀片', '条件に合うインサートがありません'],
  'Check the insert number or order code.': ['請核對刀片型號或訂購碼。', 'インサートの型番または注文コードを確認してください。'],
  'No MCC hole range covers this diameter with the current filters.': ['目前條件下，MCC 孔徑表沒有涵蓋此孔徑的刀片。', '現在の条件では、MCC の穴径表にこの穴径に対応するインサートがありません。'],
  'NC has no catalog row for hardened steel.': ['NC 型錄未列出淬硬鋼的切削資料。', 'NC のカタログには焼入れ鋼の切削条件が掲載されていません。'],
  'Clear search': ['清除搜尋', '検索語をクリア'],
  'Clear hole diameter': ['清除孔徑', '穴径をクリア'],
  'Clear depth T': ['清除深度 T', '深さ T をクリア'],
  'Clear flute count': ['不限刃數', '刃数の指定を解除'],
  'Clear seat': ['不限座型', 'インサート座の指定を解除'],
  'Clear angle': ['不限角度', '角度の指定を解除'],
  'Clear material': ['不限材料', '被削材の指定を解除']
}, (text, lang) => {
  if (lang !== 'zh-TW' && lang !== 'ja') return;
  const count = /^(Show all )?(\d+) inserts?$/.exec(text);
  if (!count) return;
  const [, showAll, n] = count;
  if (lang === 'ja') return showAll ? '全 ' + n + ' 件を表示' : 'インサート ' + n + ' 件';
  return (showAll ? '顯示全部 ' : '') + n + ' 款刀片';
});
