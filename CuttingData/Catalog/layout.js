/* 初篩與切削資料頁都載入根目錄的共用導覽。 */
(() => {
  'use strict';
  async function mount(part) {
    const area = document.getElementById(`${part}-placeholder`);
    const response = await fetch(`../../${part}/${part}.html`);
    if (!response.ok) throw new Error(part);
    area.innerHTML = await response.text();
    if (part !== 'header') return;
    const button = area.querySelector('#mobileMenuBtn');
    const menu = area.querySelector('#topNav');
    if (!button || !menu) return;
    button.setAttribute('aria-controls', menu.id);
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => {
      const open = menu.classList.toggle('active');
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
  }
  for (const part of ['header', 'footer']) {
    mount(part).catch(error => console.warn('Shared navigation unavailable', error));
  }
})();
