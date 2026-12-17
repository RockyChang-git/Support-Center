/* 鑽孔、銑削沿用原本的 select 儲存需求；按鈕只負責選取，不增加材料配對。 */
window.mountFinderMaterials = function (select, items) {
  'use strict';
  const title = select.labels[0];
  title.id = select.id + '-title';
  const group = document.createElement('div');
  group.className = 'stock-choices';
  group.setAttribute('role','group');
  group.setAttribute('aria-labelledby',title.id);
  const controls = [{id:'',label:'All materials'}, ...items].map(item => {
    const button = document.createElement('button');
    button.type = 'button';
    button.value = item.id;
    if (item.iso) {
      const tag = document.createElement('b');
      tag.className = 'iso-tag';
      tag.textContent = tag.dataset.iso = item.iso;
      button.append(tag);
    }
    const name = document.createElement('span');
    // 使用原始完整選項翻譯，避免銑削 JIS 料號脫離材料名稱。
    name.translate = false;
    const translate = () => {
      name.textContent = (window.NINE9_I18N?.translate(item.label) || item.label).replace(/^[PMKNSH] · /,'');
    };
    button.append(name);
    button.addEventListener('click', () => {
      select.value = select.value === button.value ? '' : button.value;
      select.dispatchEvent(new Event('input',{bubbles:true}));
    });
    group.append(button);
    return {button,translate};
  });
  const language = () => controls.forEach(c => c.translate());
  language();
  document.addEventListener('nine9:languagechange', language);
  select.after(group);
  select.hidden = true;
  return () => controls.forEach(({button}) => button.setAttribute('aria-pressed', String(select.value === button.value)));
};
