// 直接檢查正式頁的三語題庫與目錄。新增問題或工法時，避免漏翻譯或留下無法觸發的追問。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
const words = vm.runInNewContext(read('words.js') + '\nGUIDE_WORDS');
const questions = vm.runInNewContext(read('questions.js') + '\nINQUIRY_QUESTIONS');
const catalog = vm.runInNewContext(read('../nine9/js/products-data.js') + '\nPRODUCT_FAMILIES');

function checkLanguages(text, key) {
  assert.equal(text?.length, 3, key);
  for (const [index, lang] of ['zh-TW','en','ja'].entries()) {
    assert.ok(text[index]?.trim(), key + ' ' + lang);
  }
}

test('聯絡頁的介面、問題、提示及選項都有繁中、英文、日文', () => {
  for (const [key, text] of Object.entries(words)) checkLanguages(text, key);
  for (const [, key] of read('index.html').matchAll(/data-word="([^"]+)"/g)) {
    assert.ok(words[key], key);
  }
  for (const [topic, fields] of Object.entries(questions)) {
    assert.ok(words[topic] && words[topic + 'Hint'], topic);
    for (const field of fields) {
      const key = topic + '.' + field.id;
      checkLanguages(field.label, key);
      for (const prop of ['hint', 'placeholder']) {
        if (prop in field) checkLanguages(field[prop], key + '.' + prop);
      }
      for (const option of field.options || []) checkLanguages(option.label, key + '.' + option.id);
    }
  }
});

test('每種工法有對應尺寸問題，追問條件都能由現有選項觸發', () => {
  const families = [...catalog.map(item => item.title), 'unknown'];
  const sizes = questions.select.filter(q => q.when?.field === 'family');
  for (const family of families) {
    assert.equal(sizes.filter(q => q.when.values.includes(family)).length, 1, family);
  }
  for (const fields of Object.values(questions)) {
    for (const {id, when} of fields) {
      if (!when) continue;
      const parent = fields.find(q => q.id === when.field);
      const choices = parent?.kind === 'family' ? families : parent?.options?.map(o => o.id);
      for (const value of when.values) assert.ok(choices?.includes(value), id + ' ' + value);
    }
  }
});
