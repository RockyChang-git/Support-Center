/* 七個加工分類共用的短標籤。型號、工法與技術說明沿用各分類字典。 */
window.NINE9_I18N.register({
  'Try an example':['試用範例','加工例を試す'],
  'Filters':['篩選條件','絞り込み条件'],
  'Any':['不限','指定なし'],
  'More filters':['進階篩選','詳細条件'],
  'All series':['全部系列','全シリーズ'],
  'Remove filter':['移除條件','条件を解除'],
  'View results':['查看結果','結果を表示'],
  'Edit filters':['調整篩選條件','条件を変更'],
  'Matching setups':['符合條件的組合','該当する組み合わせ'],
  'Matching inserts':['符合條件的刀片','該当するインサート'],
  'Matching bars':['符合條件的搪刀桿','該当するボーリングバー'],
  'Matching cutters':['符合條件的刀具','該当する工具'],
  'Thread and insert pairs':['螺紋與刀片配對','ねじとインサートの組み合わせ'],
  'Model or order code':['型號或訂購碼','型番または注文コード'],
  'Insert code':['刀片型號','インサート型番'],
  'No matching code.':['查無符合的型號或訂購碼。','一致する型番や注文コードがありません。'],
  'Try removing a filter':['可移除以下條件再查詢','次の条件を解除して再検索できます'],
  'Show fewer':['收合清單','折りたたむ'],
  'Previous page':['上一頁','前のページ'],
  'Next page':['下一頁','次のページ'],
  'Model':['型號','型番'],
  'Bar':['搪刀桿','バー'],
  'Cutter':['刀具','工具'],
  'Insert':['刀片','インサート'],
  'Order code':['訂購碼','注文コード'],
  'Insert / holder':['刀片／刀桿','インサート／ホルダ'],
  'Head / holder':['刀頭／刀桿','ヘッド／ホルダ'],
  'Bar / holder':['內孔刀桿／刀座','内径バー／ホルダ'],
  'Contact Ø':['接觸直徑','接触径'],
  'Cutting Ø':['切削直徑','切削径'],
  'Max. width':['最大寬度','最大幅'],
  'Max. depth':['最大深度','最大深さ'],
  'At this width':['此寬度的直徑','この幅での直径'],
  'Catalog page':['型錄頁碼','カタログページ'],
  'DM12 · Shank and insert':['DM12 · 刀柄與刀片','DM12 · シャンクとインサート'],
  'DL · Bar and holder':['DL · 內孔刀桿與刀座','DL · 内径バーとホルダ'],
  'ACE / NC · Chamfer geometry':['ACE／NC · 倒角尺寸','ACE／NC · 面取り寸法'],
  'Tool series':['刀具系列','工具シリーズ'],
  'ANSI has no material rows in this table. Clear the material to browse sizes.':['型錄沒有 ANSI 的材料對照。清除材料條件即可查尺寸。','この表に ANSI の被削材データはありません。被削材の指定を解除すると寸法を確認できます。'],
  'Chamfer Mill · 45° · Ø8 mm':['倒角銑刀 · 45° · Ø8 mm','面取りカッタ · 45° · Ø8 mm'],
  'No Quick Pick pair matches this designation.':['Quick Pick 未列出符合此牙規的配對。','この呼びに合う組み合わせは Quick Pick に記載されていません。'],
  'Check the ER size, nut thread and cutter combination.':['請核對 ER 介面、螺帽牙規及刀具的搭配。','ER サイズ、ナットのねじ規格と工具の組み合わせをご確認ください。'],
  'No match for the selected operation and sizes.':['找不到同時符合此工法與尺寸的組合。','指定した加工方法と寸法に一致する組み合わせがありません。']
}, (text, lang) => {
  if (lang !== 'zh-TW' && lang !== 'ja') return;
  const page = /^Browse all (\d+)$/.exec(text);
  if (page) return lang === 'ja' ? '全 ' + page[1]+' 件をページごとに見る' : '分頁瀏覽全部 '+page[1]+' 筆';
  const cutter = /^cutter (Ø[\d.]+ mm)$/.exec(text);
  if (cutter) return (lang === 'ja' ? '刃径 ' : '刀徑 ') + cutter[1];
  const more = /^Show all (\d+)$/.exec(text);
  if (more) return lang === 'ja' ? '全 ' + more[1] + ' 件を表示' : '顯示全部 ' + more[1] + ' 筆';
  const range = /^(\d+)–(\d+) of (\d+)$/.exec(text);
  if (range) return lang === 'ja' ? range[3]+' 件中 '+range[1]+'–'+range[2]+' 件' : '第 '+range[1]+'–'+range[2]+' 筆，共 '+range[3]+' 筆';
});
