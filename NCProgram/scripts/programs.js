/* 用意：入口沿用共用頁首語系。正式工具仍保留各自支援的操作語言。 */
(() => {
  'use strict';
  const site = window.NINE9_I18N;
  const main = document.querySelector('.nc-portal');
  const description = document.querySelector('meta[name="description"]');
  const languageIndex = {'zh-TW': 0, en: 1, ja: 2};
  // 同一工法只保留一份連結和照片，文案依繁中、英文、日文排列。
  const labels = {
    title: ['NC 程式工具', 'NC Programming', 'NCプログラム作成'],
    description: [
      '使用 Nine9 螺紋銑削、螺旋鑽孔及雕刻工具產生 NC 程式。螺旋鑽孔提供 V1.0 與支援 3D 刀路預覽的 V2.0 Beta。',
      description.content,
      'Nine9のねじ切りフライス加工、ヘリカル穴あけ、彫刻用NCプログラムを作成。ヘリカル穴あけは V1.0 と、工具経路を3Dで確認できる V2.0 Beta から選べます。'
    ],
    intro: ['選擇工法，設定刀具與尺寸，產生 NC 程式。', 'Select a machining method to generate NC code.', '加工方法を選び、工具と寸法を設定します。'],
    speeds: ['查轉速與進給', 'Check speeds and feeds', '回転数と送りを確認'],
    thread: ['螺紋銑削', 'Thread milling', 'ねじ切りフライス加工'],
    threadCopy: ['選擇牙規與刀片，產生螺紋銑削程式。模擬器可同步顯示刀路的俯視圖與側視圖。', 'Choose a thread and insert. Preview the toolpath in synchronized top and side views.', 'ねじ規格とインサートを選び、工具経路を上面と側面から同時に確認できます。'],
    simulate: ['刀路模擬器', 'Simulator', 'シミュレーター'],
    classic: ['原版產生器', 'Classic tool', '従来版'],
    helix: ['螺旋鑽孔', 'Helical drilling', 'ヘリカル穴あけ'],
    helixCopy: ['選擇刀具，設定孔徑、孔深與螺距。V2.0 Beta 可預覽 3D 刀路。', 'Set the drill, hole diameter, depth and pitch. Preview the 3D toolpath in V2.0 Beta.', '工具と穴径・深さ・ピッチを設定します。V2.0 Beta では工具経路を3Dで確認できます。'],
    engrave: ['雕刻 CAD/CAM', 'Engraving CAD/CAM', '彫刻 CAD/CAM'],
    engraveCopy: ['匯入 DXF 圖檔或輸入文字，預覽雕刻刀路與 NC 程式。', 'Import a DXF or enter text to preview toolpaths and NC code.', 'DXFの読み込みや文字入力で、彫刻経路とNCコードを確認できます。'],
    workbench: ['開啟雕刻工作台', 'Open workbench', 'ワークベンチを開く'],
    help: ['有程式或刀路問題嗎？', 'Need help with your NC program?', 'NCプログラムや工具経路でお困りですか？'],
    contact: ['聯絡技術支援', 'Contact technical support', '技術サポートに相談'],
    pause: ['暫停螺紋示意動畫', 'Pause thread animation', 'ねじのアニメーションを一時停止'],
    play: ['播放螺紋示意動畫', 'Play thread animation', 'ねじのアニメーションを再生']
  };
  const translate = key => labels[key][languageIndex[site.language]];
  const scene = main.querySelector('.thread-scene');
  const control = main.querySelector('.motion');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !reduced.matches;

  // 用意：光點僅勾勒實拍工件的牙形，沒有加工參數。停止後切換語系也不會重播。
  function updateMotion() {
    scene.classList.toggle('is-playing', playing);
    control.title = translate(playing ? 'pause' : 'play');
    control.setAttribute('aria-label', control.title);
    control.querySelector('use').setAttribute('href', playing ? '#pause' : '#play');
    control.hidden = false;
  }

  function localize() {
    document.documentElement.lang = site.htmlLanguage;
    document.title = translate('title') + ' | Nine9 Support Center';
    description.content = translate('description');
    main.querySelectorAll('[data-key]').forEach(node => {
      node.textContent = translate(node.dataset.key);
    });
    main.querySelectorAll('a[href]').forEach(link => {
      link.href = site.withLanguage(link.href);
    });
    updateMotion();
  }

  control.addEventListener('click', () => {
    playing = !playing;
    updateMotion();
  });
  reduced.addEventListener('change', () => {
    playing = !reduced.matches;
    updateMotion();
  });
  document.addEventListener('nine9:languagechange', localize);
  localize();
})();
