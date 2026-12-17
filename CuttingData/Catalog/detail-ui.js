/* 只處理型錄詳頁的顯示與導覽。料號直接取自已選結果，型錄查表與網址仍由各工具產生。 */
(() => {
  'use strict';
  window.NINE9_I18N.register({
    'Copy order code': ['複製訂購碼', '注文コードをコピー'],
    'Order code copied': ['已複製訂購碼', '注文コードをコピーしました'],
    'Select the order code and copy it manually.': ['請選取訂購碼後手動複製。', '注文コードを選択してコピーしてください。'],
    'Order code': ['訂購碼', '注文コード'],
    'View specifications': ['查看規格', '仕様を確認'],
    'Back to setup': ['回到設定', '設定に戻る'],
    'Workpiece dimensions': ['工件尺寸', 'ワーク寸法'],
    'Insert options': ['刀片條件', 'インサート条件'],
    'NineSwiss 202609 · PDF pp. 3–5': ['NineSwiss 202609 · PDF 第 3–5 頁', 'NineSwiss 202609 · PDF 3～5 ページ'],
    'NineSwiss 202609 · PDF p. 6': ['NineSwiss 202609 · PDF 第 6 頁', 'NineSwiss 202609 · PDF 6 ページ'],
    'View material data': ['查看材料資料', '被削材データを見る'],
    'View cutting data': ['查看切削資料', '切削データを見る']
  }, (text, lang) => {
    if (lang !== 'en' && text.startsWith('p.53 · ')) return 'p.53 · ' + window.NINE9_I18N.translate(text.slice(7));
  });
  const host = document.getElementById('tool-host');
  const message = document.getElementById('code-feedback');
  let timer;
  // 詳細選項每次選型會重繪。由容器代理按鈕，避免重複綁定或保留舊料號。
  host.addEventListener('click', async event => {
    const button = event.target.closest('button[data-jump],button[data-copy-code]');
    if (!button) return;
    if (button.dataset.jump) {
      const target = document.getElementById(button.dataset.jump);
      if (target) {
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'start' });
      }
      return;
    }
    const code = button.querySelector('strong');
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code.textContent);
      message.textContent = 'Order code copied';
    } catch {
      // 非安全連線或未授權寫入剪貼簿時，仍可選取畫面上的原始字串。
      const selection = window.getSelection();
      if (code.isConnected && selection) selection.selectAllChildren(code);
      message.textContent = 'Select the order code and copy it manually.';
    }
    clearTimeout(timer);
    message.hidden = false;
    timer = setTimeout(() => { message.hidden = true; }, 2800);
  });
})();
