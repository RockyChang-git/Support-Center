/* 題庫文案依序為繁中、英文、日文。題目只收集現場條件，不提供切削建議。 */
const INQUIRY_QUESTIONS = (() => {
  'use strict';

  const family = {
    id: 'family', kind: 'family',
    label: ['要做哪種加工？', 'What operation are you planning?', 'どのような加工ですか？']
  };
  const product = {
    id: 'product', kind: 'product',
    label: ['刀具系列', 'Tool series', '工具シリーズ']
  };
  const model = {
    id: 'model', kind: 'text',
    label: ['刀具或刀片型號', 'Tool or insert code', '工具・インサートの型番'],
    placeholder: ['可照刀身或包裝上的標示填寫', 'As marked on the tool or box', '工具や箱に記載の型番']
  };
  const material = {
    id: 'material', kind: 'text',
    label: ['工件材料與硬度', 'Workpiece material and hardness', '被削材と硬さ'],
    placeholder: ['例如 SUS304，硬度不詳可略', 'e.g. SUS304, hardness if known', '例　SUS304、硬さは分かる範囲で']
  };
  const machine = {
    id: 'machine', kind: 'text',
    label: ['機台與裝夾方式', 'Machine and toolholding', '工作機械と工具の取付方法'],
    placeholder: ['例如 立式加工中心、ER32 夾頭', 'e.g. Vertical mill, ER32 collet', '例　立形マシニングセンタ、ER32 コレット']
  };
  const settings = {
    id: 'settings', kind: 'text',
    label: ['目前的切削條件', 'Current cutting conditions', '現在の切削条件'],
    placeholder: ['轉速、進給、切深與冷卻方式', 'RPM, feed, depth of cut, coolant', '回転数、送り、切込み、給油方法'],
    hint: ['請註明進給單位，如 mm/min 或 mm/rev。', 'Include feed units, such as mm/min or mm/rev.', '送りの単位（mm/min、mm/rev など）もご記入ください。']
  };

  // family 採用正式目錄的英文 title，不受畫面語系影響。切換工法時不能把舊尺寸當成新工法的答案。
  function geometry(id, values, label, placeholder) {
    return {id, kind: 'text', label, placeholder, when: {field: 'family', values}};
  }
  const dimensions = [
    geometry('spot', ['Spotting', 'Centering'],
      ['孔型、角度與直徑', 'Hole form, angle and diameter', '穴形状・角度・径'],
      ['例如 90° 點鑽，開口 Ø4 mm', 'e.g. 90° spot, Ø4 mm opening', '例　90° スポット、入口径 Ø4 mm']),
    geometry('hole', ['Drilling', 'Helical Drilling', 'Boring'],
      ['孔徑、深度與孔型', 'Hole diameter, depth and type', '穴径・深さ・穴の種類'],
      ['例如 Ø12 mm，深 30 mm，盲孔', 'e.g. Ø12 mm, 30 mm deep, blind', '例　Ø12 mm、深さ 30 mm、止まり穴']),
    geometry('thread', ['Threading'],
      ['螺紋規格與有效長度', 'Thread size and length', 'ねじ規格と有効長さ'],
      ['例如 M8 × 1.25 內螺紋，長 12 mm', 'e.g. M8 × 1.25 internal, 12 mm long', '例　M8 × 1.25 めねじ、有効長 12 mm']),
    geometry('line', ['Engraving'],
      ['刻線寬度與深度', 'Line width and depth', '彫刻線の幅と深さ'],
      ['例如 寬 0.4 mm，深 0.1 mm', 'e.g. 0.4 mm wide, 0.1 mm deep', '例　幅 0.4 mm、深さ 0.1 mm']),
    geometry('edge', ['Chamfering & Corner Radii', 'Deburring'],
      ['加工位置與邊緣尺寸', 'Edge location and dimensions', '加工位置とエッジ寸法'],
      ['例如 Ø8 mm 孔背面倒角 C0.5', 'e.g. C0.5 on the back of a Ø8 mm hole', '例　Ø8 mm 穴の裏側、C0.5 面取り']),
    geometry('mill', ['Milling'],
      ['銑削範圍與深度', 'Milling width and depth', '切削幅と深さ'],
      ['例如 槽寬 16 mm，深 5 mm', 'e.g. Slot 16 mm wide, 5 mm deep', '例　溝幅 16 mm、深さ 5 mm']),
    geometry('turn', ['Turning'],
      ['車削部位與尺寸', 'Turning feature and dimensions', '旋削箇所と寸法'],
      ['例如 內孔 Ø6 mm，深 10 mm', 'e.g. Ø6 mm bore, 10 mm deep', '例　内径 Ø6 mm、深さ 10 mm']),
    geometry('er', ['ER Taper-Shank Cutter'],
      ['ER 規格與加工用途', 'ER size and application', 'ER サイズと加工用途'],
      ['例如 ER20，用於點鑽', 'e.g. ER20 for spotting', '例　ER20、スポット加工用']),
    geometry('feature', ['unknown'],
      ['加工部位與尺寸', 'Feature and dimensions', '加工箇所と寸法'],
      ['可以直接描述工件形狀和尺寸', 'Describe the shape and size', 'ワークの形状や寸法をご記入ください'])
  ];
  const details = (label, placeholder, required = true) =>
    ({id: 'details', kind: 'textarea', label, placeholder, wide: true, required});

  return {
    select: [
      {...family, required: true},
      {...product, label: ['有考慮的刀具系列嗎？', 'Any series in mind?', '検討中の工具シリーズはありますか？']},
      material, ...dimensions, machine, model,
      details(['希望達到什麼加工效果？', 'What do you need the tool to do?', 'どのような仕上がりをご希望ですか？'],
        ['例如 希望從正面加工孔背面的倒角，不必翻面裝夾。', 'e.g. I need to chamfer the back of a hole without flipping the part.', '例　ワークを反転せずに、穴の裏面を面取りしたいです。'])
    ],
    cutting: [
      {
        id: 'focus', kind: 'select', required: true, wide: true,
        label: ['要確認哪一項設定？', 'What would you like to check?', 'どの設定を確認しますか？'],
        options: [
          {id: 'speed', label: ['轉速與進給', 'Speed and feed', '回転数と送り']},
          {id: 'depth', label: ['切深與走刀次數', 'Depth of cut and passes', '切込みと加工回数']},
          {id: 'nc', label: ['NC 程式與刀路', 'NC program and toolpath', 'NCプログラムと工具経路']},
          {id: 'other', label: ['其他設定', 'Other settings', 'その他の設定']}
        ]
      },
      {
        id: 'controller', kind: 'text', wide: true, when: {field: 'focus', values: ['nc']},
        label: ['控制器廠牌與型號', 'Controller make and model', '制御装置のメーカーと型式'],
        placeholder: ['例如 FANUC 0i-MF', 'e.g. FANUC 0i-MF', '例　FANUC 0i-MF']
      },
      product, model, material, settings,
      details(['遇到什麼限制或疑問？', 'What constraints or questions do you have?', 'お困りの点や制約を教えてください'],
        ['請描述加工尺寸、機台限制或有疑問的程式段。', 'Include dimensions, machine limits or the program block in question.', '加工寸法、機械の制約、確認したいプログラム箇所などをご記入ください。'])
    ],
    trouble: [
      {
        id: 'symptoms', kind: 'checks', required: true, wide: true,
        label: ['現場出現哪些狀況？', 'What are you seeing?', 'どのような現象が起きていますか？'],
        hint: ['可複選', 'Select all that apply', '複数選択可'],
        options: [
          {id: 'wear', label: ['磨耗過快', 'Rapid wear', '摩耗が早い']},
          {id: 'break', label: ['崩刃或斷刀', 'Chipping or breakage', '欠け・折損']},
          {id: 'size', label: ['尺寸超差', 'Out of tolerance', '寸法公差外']},
          {id: 'finish', label: ['表面粗糙', 'Rough finish', '仕上げ面が粗い']},
          {id: 'burr', label: ['毛邊', 'Burrs', 'バリ']},
          {id: 'vibration', label: ['振動或異音', 'Vibration or noise', 'びびり・異音']},
          {id: 'chips', label: ['排屑不良', 'Chip buildup', '切りくず詰まり']},
          {id: 'other', label: ['其他', 'Other', 'その他']}
        ]
      },
      // 複選時只要命中任一值就顯示，磨耗和崩刃共用一次壽命追問。
      {
        id: 'life', kind: 'text', when: {field: 'symptoms', values: ['wear', 'break']},
        label: ['加工多久後發生？', 'When does the tool fail?', 'どのくらい加工すると発生しますか？'],
        placeholder: ['例如 以往可做 100 件，現在約 30 件', 'e.g. After 30 parts, previously 100', '例　以前は100個、現在は約30個']
      },
      {
        id: 'measurement', kind: 'text', when: {field: 'symptoms', values: ['size']},
        label: ['目標尺寸、公差與實測值', 'Target, tolerance and actual size', '狙い寸法・公差・実測値'],
        placeholder: ['例如 Ø10 ±0.02 mm，實測 10.05 mm', 'e.g. Ø10 ±0.02 mm, measured 10.05 mm', '例　Ø10 ±0.02 mm、実測 10.05 mm']
      },
      product, model, material, settings,
      details(['異常如何發生？試過哪些調整？', 'How does it happen? What have you tried?', '発生状況と試した対策を教えてください'],
        ['例如 換刀片後，只有在孔出口出現毛邊，調整進給仍未改善。', 'e.g. After an insert change, burrs appear only at the hole exit. Changing the feed did not help.', '例　インサート交換後、穴の出口だけにバリが出ます。送りを変えても改善しません。'])
    ],
    order: [
      product, model,
      {
        id: 'quantity', kind: 'text', required: true,
        label: ['需求數量與單位', 'Quantity and unit', 'ご希望の数量と単位'],
        placeholder: ['例如 刀桿 2 支、刀片 10 片', 'e.g. 2 holders and 10 inserts', '例　ホルダ2本、インサート10個']
      },
      {
        id: 'delivery', kind: 'text',
        label: ['希望到貨日期', 'Preferred delivery date', 'ご希望の納期'],
        placeholder: ['例如 下個月中旬', 'e.g. Middle of next month', '例　来月中旬']
      },
      details(['想詢價的品項與交貨地點', 'Items to quote and delivery location', 'お見積りの品目と納入先'],
        ['請填品名和收貨城市。不確定型號時可描述用途與規格。', 'List the items and delivery city. If unsure of the code, describe the application and size.', '品名と納入先の市区町村をご記入ください。型番が不明な場合は用途と仕様をお知らせください。'])
    ],
    dealer: [
      {
        id: 'service', kind: 'select', required: true,
        label: ['需要哪種協助？', 'What service do you need?', 'どのようなご相談ですか？'],
        options: [
          {id: 'find', label: ['尋找經銷商', 'Find a distributor', '販売店を探したい']},
          {id: 'support', label: ['在地技術支援', 'Local technical support', '現地の技術サポート']},
          {id: 'partner', label: ['經銷合作', 'Distribution partnership', '販売提携のご相談']}
        ]
      },
      {
        id: 'area', kind: 'text', required: true,
        label: ['服務城市或區域', 'Service area or city', 'ご希望の地域・都市'],
        placeholder: ['例如 台中市', 'e.g. Taichung', '例　台中市']
      },
      product, model,
      details(['希望當地夥伴協助什麼？', 'How can a local partner help?', 'ご希望のサポート内容'],
        ['可補充用途、採購需求或合作方式。', 'Describe the application, purchase or partnership you have in mind.', '用途、購入条件、ご希望の提携内容などをご記入ください。'], false)
    ],
    other: [
      product, model,
      details(['想了解什麼？', 'What would you like to know?', 'お問い合わせ内容'],
        ['請描述您的問題和希望取得的資料。', 'Describe your question and the information you need.', 'ご質問やご希望の資料についてお聞かせください。'])
    ]
  };
})();
