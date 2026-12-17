/* 首頁沿用產品目錄的字典和切換事件。英文原文為索引，譯文依序為繁中、日文。 */
(() => {
  'use strict';
  const api = window.NINE9_I18N;
  const description = document.querySelector('meta[name="description"]');
  const skip = document.querySelector('.skip-to-main');
  const descriptionSource = description.content;
  const skipSource = skip.textContent;

  api.register({
    'Nine9 Support Center | Find a Tool & Cutting Data': [
      'Nine9 技術支援中心｜刀具選型與切削資料',
      'Nine9 サポートセンター｜工具選定と切削データ'
    ],
    [descriptionSource]: [
      '依加工用途或產品系列選擇 Nine9 刀具，查詢轉速與進給，並產生 NC 程式。',
      '加工用途や製品シリーズから Nine9 の工具を選び、回転数と送りを確認して NC プログラムを作成できます。'
    ],
    [skipSource]: ['跳至主要內容', 'メインコンテンツへ移動'],
    'Ready for': ['為下一刀，', '次の加工に、'],
    'the next cut.': ['做好準備。', '確かな準備。'],
    'Choose a tool for your job, then find the right speed and feed. Contact Nine9 technical support for special applications.': [
      '從工件條件選刀，依刀具系列查轉速與進給。特殊加工問題，直接聯絡 Nine9 技術支援。',
      '加工条件から工具を選び、製品シリーズごとに回転数と送りを確認できます。特殊な加工は Nine9 にご相談ください。'
    ],
    'Find a Tool': ['依工法找刀具', '加工方法から工具を選ぶ'],
    'Find Speed and Feed': ['查轉速與進給', '回転数と送りを確認'],

    // 首圖、輪播控制項與開場動畫。
    'Featured Nine9 tools': ['Nine9 精選刀具', 'Nine9 の注目工具'],
    'Indexable engraving tool': ['可換式刀片雕刻刀', '刃先交換式彫刻工具'],
    'Choose a featured tool': ['切換展示刀具', '表示する工具を選択'],
    'Slideshow controls': ['刀具輪播控制', 'スライドショーの操作'],
    'Play slideshow': ['播放刀具輪播', '工具の自動切り替えを再生'],
    'Pause slideshow': ['暫停刀具輪播', '工具の自動切り替えを停止'],
    'Previous tool': ['上一款刀具', '前の工具'],
    'Next tool': ['下一款刀具', '次の工具'],
    'View cutting data': ['看切削設定', '切削条件を見る'],
    'Select thread inserts': ['找螺紋刀片', 'ねじ用インサートを選ぶ'],
    'Boring setup': ['看搪孔設定', 'ボーリング条件を見る'],
    'Find chamfer tools': ['找倒角刀具', '面取り工具を探す'],
    'Check DL bars': ['核對 DL 刀桿', 'DLバーを確認'],
    'Select ER tools': ['選 ER 刀具', 'ER工具を選ぶ'],
    'Select a deburring tool': ['選去毛邊刀', 'バリ取り工具を選ぶ'],
    'AI · Design': ['AI · 設計', 'AI · 設計'],
    'Skip intro': ['略過開場', 'イントロをスキップ'],
    'Replay intro': ['重播開場', 'イントロを再生'],

    // 分類名稱與產品名稱由加工共用字典維護。
    'Browse tools by': ['選擇瀏覽方式', '工具の探し方'],
    'Applications': ['加工用途', '加工用途'],
    'Tool series': ['產品系列', '製品シリーズ'],
    'Search tools or applications': ['搜尋刀具或加工用途', '工具名や加工用途で検索'],
    'Full catalog': ['完整產品目錄', '製品カタログ一覧'],
    'No matches. Try a tool series or an application.': [
      '找不到符合的刀具，請改用產品系列或加工用途搜尋。',
      '該当する工具がありません。製品シリーズや加工用途で検索してください。'
    ],
    'Clear search': ['清除搜尋', '検索をクリア'],

    'Programs & toolpaths': ['程式與刀路', 'NCプログラムと工具軌跡'],
    'NC program tools': ['NC 程式工具', 'NCプログラム作成'],
    'Generate a starter program for your operation': ['產生支援工法的起始程式', '対応する加工の初期プログラムを作成'],
    'Thread milling simulator': ['螺紋銑削模擬', 'ねじフライスシミュレーター'],
    'Review the toolpath from the top and side': ['用俯視與側視圖檢視刀路', '工具軌跡を上面図と側面図で確認'],
    'Need help with a special application?': ['工件條件比較特殊？', '特殊な加工のご相談'],
    'Tell us the material, workpiece dimensions and tool model, along with the issue you are facing.': [
      '帶上工件材料、加工尺寸與刀具型號，告訴我們你遇到的問題。',
      '被削材、加工寸法、工具型番とあわせて、お困りの内容をお知らせください。'
    ],
    'Contact technical support': ['聯絡技術支援', '技術サポートに問い合わせる']
  });

  // 共用翻譯器處理 main 與標題。額外同步頁面描述、跳至主內容及站內支援連結。
  // #main 與 #machining 保留相對錨點，避免切換語系後跳回原本的網址。
  const links = document.querySelectorAll('main a[href^="/NCProgram/"], main a[href^="/ContactUs/"]');
  function syncHomeLanguage() {
    description.content = api.translate(descriptionSource);
    skip.textContent = api.translate(skipSource);
    links.forEach(link => { link.href = api.withLanguage(link.href); });
  }
  syncHomeLanguage();
  document.addEventListener('nine9:languagechange', syncHomeLanguage);
})();
