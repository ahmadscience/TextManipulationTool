'use strict';
const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {pathToFileURL} = require('node:url');
const {chromium, devices} = require('playwright');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const url = f => pathToFileURL(path.join(ROOT, f)).href;
const SITE = 'https://ahmadscience.github.io/TextManipulationTool/';
const VARIES = ['shuffleLines', 'loremIpsum', 'uuidV4', 'randomNumbers', 'insertTimestamp', 'insertDateTime', 'gotoLine', 'selectLine'];

let browser, tool, guide;
const errors = [], requests = [];
before(async () => {
  browser = await chromium.launch();
  tool = await browser.newPage();
  tool.on('pageerror', e => errors.push(e.message));
  await tool.goto(url('TextManipulationTool.html'));
  tool.on('request', r => { if (!r.url().startsWith('blob:')) requests.push(r.url()); });
  guide = await browser.newPage();
  await guide.goto(url('index.html'));
});
after(() => browser.close());

const toast = () => tool.textContent('#toast');

// Drives the real UI: fill the boxes, click the button, read the editor.
async function run(op, input, x = '', y = '', modifiers = []) {
  await tool.fill('#D', input);
  await tool.fill('#X', x);
  await tool.fill('#Y', y);
  await tool.click(`[data-action="${op}"]`, {modifiers});
  if (/^sha/.test(op)) await tool.waitForFunction(v => document.getElementById('D').value !== v, input);
  return tool.inputValue('#D');
}

test('every guide example matches the tool, and every operation is documented', async () => {
  const rows = await guide.$$eval('tr[data-op]', trs => trs.map(tr => {
    const t = s => tr.querySelector(s)?.textContent ?? '';
    return {op: tr.dataset.op, label: t('th'), hasExample: !!tr.querySelector('.out'), input: t('.in'), x: t('.x'), y: t('.y'), out: t('.out')};
  }));
  const buttons = await tool.$$eval('[data-action]', bs => bs.map(b => [b.dataset.action, b.textContent]));
  assert.equal(buttons.length, 83);
  assert.deepEqual(rows.map(r => [r.op, r.label]), buttons.sort((a, b) =>
    rows.findIndex(r => r.op === a[0]) - rows.findIndex(r => r.op === b[0])));
  assert.deepEqual(rows.filter(r => !r.hasExample).map(r => r.op), VARIES);
  for (const r of rows.filter(r => r.hasExample)) {
    assert.equal(await run(r.op, r.input, r.x, r.y), r.out, r.op);
  }
});

test('operations with varying results', async () => {
  assert.deepEqual((await run('shuffleLines', '1\n2\n3')).split('\n').sort(), ['1', '2', '3']);
  assert.equal((await run('loremIpsum', '', '2')).split('\n\n').length, 2);
  const ids = (await run('uuidV4', '', '3')).split('\n');
  assert.equal(ids.length, 3);
  for (const id of ids) assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  const nums = (await run('randomNumbers', '', '200', '3')).split('\n').map(Number);
  assert.ok(nums.length === 200 && nums.every(n => n >= 0 && n <= 3));
  assert.ok(Math.abs(+(await run('insertTimestamp', '')) - Date.now() / 1000) < 5);
  assert.ok(Math.abs(Date.parse(await run('insertDateTime', '')) - Date.now()) < 5000);
  await run('selectLine', 'a\nbcd\ne', '2');
  assert.equal(await tool.evaluate(() => D.value.slice(D.selectionStart, D.selectionEnd)), 'bcd');
});

test('hashes and encodings agree with Node', async () => {
  for (const s of ['a'.repeat(55), 'b'.repeat(56), 'c'.repeat(64), 'é 日本 😀\nline 2']) {
    for (const [op, algo] of [['md5Hash', 'md5'], ['sha1Hash', 'sha1'], ['sha256Hash', 'sha256'], ['sha512Hash', 'sha512']]) {
      assert.equal(await run(op, s), crypto.createHash(algo).update(s).digest('hex'), op);
    }
    assert.equal(await run('base64Encode', s), Buffer.from(s).toString('base64'));
    assert.equal(await run('hexEncode', s), Buffer.from(s).toString('hex').match(/../g).join(' '));
  }
});

test('encoders round-trip', async () => {
  const s = 'say "hi" \\ é 日本 😀\n\ttab & <b>';
  for (const [enc, dec] of [['encodeURL', 'decodeURL'], ['base64Encode', 'base64Decode'], ['htmlEncode', 'htmlDecode'],
    ['hexEncode', 'hexDecode'], ['binaryEncode', 'binaryDecode'], ['unicodeEscape', 'unicodeUnescape'], ['jsonEscape', 'jsonUnescape'], ['rot13', 'rot13']]) {
    assert.equal(await run(dec, await run(enc, s)), s, enc);
  }
  const m = 'WHO? ME, YES.\nA/B 42';
  assert.equal(await run('morseDecode', await run('morseEncode', m)), m);
  const csv = 'a,b\n"x,""y""","line 1\nline 2"';
  assert.equal(await run('jsonToCsv', await run('csvToJson', csv)), csv);
});

test('bad or missing input never destroys text', async () => {
  for (const op of ['replace', 'splitByX', 'removeLinesWithX', 'keepLinesWithX', 'deleteBefore', 'deleteAfter', 'deleteInBetween']) {
    assert.equal(await run(op, 'abc\ndef'), 'abc\ndef', op);
  }
  assert.equal(await run('deleteInBetween', 'keep [open', '[', ']'), 'keep [open');
  for (const [op, s] of [['hexDecode', 'zz'], ['hexDecode', 'ff'], ['binaryDecode', '012'], ['base64Decode', '***'], ['decodeURL', '%'],
    ['jsonFormat', '{'], ['jsonToCsv', '[1]'], ['jwtDecode', 'a.b'], ['unicodeUnescape', '\\u{ffffffff}']]) {
    assert.equal(await run(op, s), s, op);
  }
  assert.equal(await run('uuidV4', '', '999999999'), '');
  assert.equal(await run('numberSequence', '', '1', '999999999'), '');
  assert.equal(await run('replace', 'a', 'a', 'not valid js(', ['Control']), 'a');
});

test('unicode, extraction and table edge cases', async () => {
  assert.equal(await run('reverseEachLine', 'a😀b'), 'b😀a');
  assert.equal(await run('removeAccents', '한글 é'), '한글 e');
  assert.equal(await run('camelCase', "Hello, world! Don't"), 'helloWorldDont');
  assert.equal(await run('extractEmails', 'x@mail.my-site.org.'), 'x@mail.my-site.org');
  assert.equal(await run('extractNumbers', '2024-01-02 is 5.'), '2024\n01\n02\n5');
  assert.equal(await run('csvToTable', 'a,b\n"x|y"'), '| a | b |\n| --- | --- |\n| x\\|y |  |');
  assert.equal(await run('sortLines', 'a\nb', '', '', ['Control']), 'b\na');
  assert.equal(await run('replace', 'item item', 'item', '`item_${i+1}`', ['Control']), 'item_1 item_2');
});

test('undo and redo keep typed text; each operation is one step', async () => {
  await tool.fill('#D', '');
  await tool.reload();
  await tool.click('#D');
  await tool.keyboard.type('b\na');
  await tool.click('[data-action="sortLines"]', {modifiers: ['Control']});
  await tool.click('[data-action="uppercase"]');
  await tool.click('#D');
  await tool.keyboard.press('Control+End');
  await tool.keyboard.type('!');
  const val = () => tool.inputValue('#D');
  await tool.keyboard.press('Control+z');
  assert.equal(await val(), 'B\nA');
  await tool.keyboard.press('Control+z');
  assert.equal(await val(), 'b\na');
  await tool.keyboard.press('Control+z');
  assert.equal(await val(), '');
  for (let i = 0; i < 3; i++) await tool.keyboard.press('Control+Shift+Z');
  assert.equal(await val(), 'B\nA!');
});

test('find and replace', async () => {
  await tool.fill('#D', 'cat cat');
  await tool.focus('#D');
  await tool.keyboard.press('Control+h');
  await tool.fill('#fp-find', 'cat');
  await tool.keyboard.press('Enter');
  await tool.keyboard.press('Enter');
  assert.equal(await tool.inputValue('#D'), 'cat cat');
  await tool.fill('#fp-replace', '$&s');
  await tool.click('#fp-repl-all');
  assert.equal(await tool.inputValue('#D'), '$&s $&s');
  await tool.fill('#D', 'a1 b2');
  await tool.check('#fp-regex');
  await tool.fill('#fp-find', '([a-z])(\\d)');
  await tool.fill('#fp-replace', '$2$1');
  await tool.evaluate(() => D.setSelectionRange(0, 0));
  await tool.click('#fp-repl-one');
  assert.equal(await tool.inputValue('#D'), '1a b2');
  await tool.click('#fp-repl-one');
  assert.equal(await tool.inputValue('#D'), '1a 2b');
  await tool.fill('#fp-find', '(');
  assert.equal(await tool.textContent('#fp-count'), 'Invalid regex');
  await tool.keyboard.press('Escape');
  await tool.keyboard.press('Control+f');
  assert.equal(await tool.isVisible('#fp-repl-all'), false);
  await tool.keyboard.press('Escape');
});

test('help cards match the guide and real results', async () => {
  const help = await tool.evaluate(() => HELP);
  const rows = await guide.$$eval('tr[data-op]', trs => trs.map(tr => {
    const t = s => tr.querySelector(s)?.textContent ?? '';
    return [tr.dataset.op, {d: tr.cells[1].textContent, in: t('.in'), x: t('.x'), y: t('.y'), out: t('.out')}];
  }));
  assert.deepEqual(Object.keys(help).sort(), rows.map(r => r[0]).sort());
  for (const [op, row] of rows) {
    const h = help[op];
    assert.equal(h.d, row.d, op);
    assert.ok(h.out, op);
    if (!VARIES.includes(op)) assert.deepEqual({d: h.d, in: h.in ?? '', x: h.x ?? '', y: h.y ?? '', out: h.out}, row, op);
    // Every box an example fills in must be explained.
    if (h.x) assert.ok(h.xIs, op + ' X');
    if (h.y) assert.ok(h.yIs, op + ' Y');
  }
});

test('help card works with mouse and keyboard', async () => {
  await tool.reload();
  await tool.fill('#X', '');
  await tool.fill('#D', 'keep me');
  for (const op of ['replace', 'jwtDecode', 'selectLine']) {  // the last two need scrolling
    await tool.hover(`[data-action="${op}"]`);
    await tool.waitForSelector('#help:not([hidden])');
    await tool.waitForFunction(o => document.querySelector('#help .h-title')?.textContent === document.querySelector(`[data-action="${o}"]`).textContent, op);
    const box = await tool.locator('#help').boundingBox();
    const view = tool.viewportSize();
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= view.width && box.y + box.height <= view.height, op);
  }
  assert.equal(await tool.getAttribute('#X', 'placeholder'), 'line number');
  await tool.keyboard.press('Escape');
  assert.equal(await tool.isVisible('#help'), false);
  await tool.focus('#sb-search');
  await tool.keyboard.press('Tab');
  await tool.keyboard.press('Tab');
  await tool.waitForSelector('#help:not([hidden])');
  assert.equal(await tool.textContent('#help .h-title'), 'Add text to start and end');
  assert.equal(await tool.getAttribute('[data-action=insert]', 'aria-describedby'), 'help');
  assert.equal(await tool.inputValue('#D'), 'keep me');
  await tool.click('[data-action=replace]');  // X is empty: ask for it
  assert.equal(await tool.evaluate(() => document.activeElement.id), 'X');
  await tool.fill('#sb-search', 'zzzz');
  assert.equal(await tool.isVisible('#sb-none'), true);
  await tool.fill('#sb-search', '');
});

test('buttons are readable, large enough and never cut off', async () => {
  for (const [width, min] of [[1280, 36], [768, 36], [390, 44], [320, 44]]) {
    const page = await browser.newPage({viewport: {width, height: 800}, hasTouch: width < 600});
    await page.goto(url('TextManipulationTool.html'));
    if (width < 600) for (const head of await page.$$('.sb-head')) await head.click();
    const bad = await page.evaluate(min => [...document.querySelectorAll('button, input')].filter(b => {
      const r = b.getBoundingClientRect();
      if (!r.width || b.type === 'checkbox') return false;
      const op = b.matches('.sb-btn');
      return r.left < 0 || r.right > innerWidth || (b.tagName === 'BUTTON' && b.scrollWidth > b.clientWidth + 1) ||
        (op && (r.height < min || parseFloat(getComputedStyle(b).fontSize) < 14));
    }).map(b => b.id || b.textContent), min);
    assert.deepEqual(bad, [], `${width}px`);
    if (width < 600) {
      await page.fill('#D', 'a\nb\na');
      await page.tap('[data-action=uniqueLines]');
      assert.equal(await page.inputValue('#D'), 'a\nb');
      assert.equal(await page.textContent('#toast'), 'Removed 1 line, 2 left');
      assert.match(await page.evaluate(() => getComputedStyle(document.querySelector('[data-action=uniqueLines]'), '::after').content), /keep the first/);
    }
    await page.close();
  }
});

test('copied JSON is repaired and errors are clear', async () => {
  for (const s of ['{\u201ca\u201d: 1}', '{"a":1,}', '{\u00a0"a":1}', '\ufeff{"a":1}']) {
    assert.equal(await run('jsonMinify', s), '{"a":1}', s);
    assert.match(await toast(), /^Repaired/);
  }
  // Valid JSON is never altered, and strings are left alone during repair.
  const tricky = '{"a":"\u201chi\u201d,]\u00a0"}';
  assert.equal(await run('jsonMinify', tricky), tricky);
  assert.equal(await run('jsonMinify', '{"a":"x,]\u00a0",}'), '{"a":"x,]\u00a0"}');
  assert.equal(await run('jsonToCsv', '{"a":1}'), 'a\n1');
  for (const [s, message] of [['', /Paste some JSON/], ['hello', /not JSON/], ['{"a":[1', /cut off/], ["{'a':1}", /double quotes/], ['{"a":1,\n"b" 2}', /line 2/]]) {
    assert.equal(await run('jsonFormat', s), s);
    assert.match(await toast(), message);
  }
});

test('tapping buttons on a phone never opens the keyboard', async () => {
  const context = await browser.newContext({...devices['Pixel 7']});
  const page = await context.newPage();
  await page.goto(url('TextManipulationTool.html'));
  const typing = () => page.evaluate(() => /INPUT|TEXTAREA/.test(document.activeElement.tagName));
  assert.equal(await typing(), false, 'on load');
  assert.equal(await page.locator('.sb-btn:visible').count(), 0, 'groups start closed');
  for (const head of await page.$$('.sb-head')) await head.tap();
  for (const op of ['uppercase', 'insert', 'replace', 'deleteInBetween', 'uuidV4', 'jsonFormat']) {
    await page.fill('#D', 'abc');
    await page.tap('#D');
    await page.tap(`[data-action=${op}]`);
    assert.equal(await typing(), false, op);
  }
  assert.equal(await page.isVisible('#help'), false, 'no card covers the result');
  await page.tap('[data-action=replace]');
  assert.equal(await page.getAttribute('#X', 'placeholder'), 'text to find');
  const look = await page.evaluate(() => ['.sb-btn', '.xy-wrap:not(.needed)', '#sb-search'].map(q => {
    const e = document.querySelector(q);
    return e && getComputedStyle(e).backgroundColor;
  }));
  assert.notEqual(look[0], look[2], 'buttons look different from text boxes');
  await context.close();
});

test('line breaks and tabs can be typed in X and Y', async () => {
  assert.equal(await run('replace', 'a\nb\nc', '\\n', ', '), 'a, b, c');
  assert.equal(await run('replace', 'a, b', ', ', '\\n'), 'a\nb');
  assert.equal(await run('splitByX', 'a\tb', '\\t'), 'a\nb');
  assert.equal(await run('replace', 'C:\\new', '\\\\n', '/n'), 'C:/new');
  assert.equal(await run('replace', 'a\\b', '\\', '/'), 'a/b');
});

test('sorting: dictionary order, numbers by value, final line break kept', async () => {
  assert.equal(await run('sortLines', 'pear\napple\nZebra\nbanana'), 'apple\nbanana\npear\nZebra');
  assert.equal(await run('sortLines', 'item10\nitem2\nitem1'), 'item1\nitem2\nitem10');
  assert.equal(await run('sortLines', '1.5\n-3\n1.25\n10\n9\n-20'), '-20\n-3\n1.25\n1.5\n9\n10');
  assert.equal(await run('sortLinesDesc', '9\n10\n-1'), '10\n9\n-1');
  for (const [op, out] of [['sortLines', 'a\nb\n'], ['reverseLines', 'a\nb\n'], ['addLineNumbers', '1. b\n2. a\n'], ['duplicateLines', 'b\nb\na\na\n'], ['joinLines', 'ba']]) {
    assert.equal(await run(op, 'b\na\n'), out, op);
  }
});

test('CSV from Excel: semicolons, tabs, uneven rows, columns', async () => {
  const json = async s => JSON.parse(await run('csvToJson', s));
  assert.deepEqual(await json('navn;pris\nKaffe;12,50\nTe;9,90'), [{navn: 'Kaffe', pris: '12,50'}, {navn: 'Te', pris: '9,90'}]);
  assert.deepEqual(await json('a\tb\n1,5\t2'), [{a: '1,5', b: '2'}]);
  assert.deepEqual(await json('a,a\n1,2,3'), [{a: '1', a_2: '2', column_3: '3'}]);
  assert.deepEqual(await json('size,name\n5" pipe,x'), [{size: '5" pipe', name: 'x'}]);
  assert.equal(await run('keepColumn', 'a,b,c\n1,"x,y",3', '3,2'), 'c,b\n3,"x,y"');
  assert.equal(await run('keepColumn', 'ann  12\nbo 7\n', '2'), '12\n7\n');
  assert.equal(await run('keepColumn', 'a,b', '9'), 'a,b');
  assert.match(await toast(), /only 2 columns/);
  assert.equal(await run('deleteFirst', '😀ab', '1'), 'ab');
});

test('clean-up edge cases', async () => {
  assert.equal(await run('removeHTMLTags', 'if 1 < 2 and 3 > 1'), 'if 1 < 2 and 3 > 1');
  assert.equal(await run('removeHTMLTags', '<style>p{}</style><!-- x --><a title="a>b">ok</a><br/>'), 'ok');
  assert.equal(await run('removeBlanks', 'a\n \t\nb'), 'a\nb');
  assert.equal(await run('removeExtraSpaces', 'a\t\tb\u00a0 c'), 'a b c');
  assert.equal(await run('slugify', 'Bjørn Ærlig Straße'), 'bjorn-aerlig-strasse');
  assert.equal(await run('removeAccents', 'Bjørn Łódź'), 'Bjorn Lodz');
  assert.equal(await run('extractUrls', '(www.example.com), https://en.wikipedia.org/wiki/A_(b).'), 'www.example.com\nhttps://en.wikipedia.org/wiki/A_(b)');
});

test('every operation says what it did', async () => {
  for (const [op, input, x, y, message] of [
    ['uniqueLines', 'a\na\nb', '', '', 'Removed 1 line, 2 left'], ['uniqueLines', 'a\nb', '', '', 'Nothing to change'],
    ['replace', 'a a', 'a', 'b', 'Replaced 2 matches'], ['replace', 'Error', 'error', '', /X was not found/],
    ['uppercase', 'A\nb', '', '', 'Changed 1 of 2 lines'], ['joinLines', 'a\nb', '', '', '2 lines became 1'],
    ['uppercase', '', '', '', /Paste or type/], ['sortLines', 'b\na', '', '', 'Reordered 2 lines']]) {
    await run(op, input, x, y);
    const said = await toast();
    message instanceof RegExp ? assert.match(said, message, op) : assert.equal(said, message, op);
  }
  // A typo in X must not empty the editor.
  assert.equal(await run('keepLinesWithX', 'Error 1\nok', 'error'), 'Error 1\nok');
});

test('operations change only the selected text', async () => {
  const on = async (op, text, from, to, x = '') => {
    await tool.fill('#D', text);
    await tool.fill('#X', x);
    await tool.evaluate(([a, b]) => D.setSelectionRange(a, b), [from, to]);
    await tool.click(`[data-action="${op}"]`);
    return tool.inputValue('#D');
  };
  assert.equal(await on('uppercase', 'aaa bbb', 0, 3), 'AAA bbb');
  assert.match(await toast(), /in the selection/);
  assert.equal(await tool.evaluate(() => D.value.slice(D.selectionStart, D.selectionEnd)), 'AAA');
  assert.equal(await on('sortLines', 'z\nccc\nbbb\na', 3, 8), 'z\nbbb\nccc\na');  // part of lines 2 and 3
  assert.equal(await on('joinLines', 'z\nc\nb\na', 2, 5, '+'), 'z\nc+b\na');
  assert.equal(await on('removeLinesWithX', 'x\nx\ny', 0, 1, 'x'), 'x\ny');
  assert.equal(await on('md5Hash', 'abc!', 0, 3), '900150983cd24fb0d6963f7d28e17f72!');
  await on('sha1Hash', 'abc!', 0, 3);
  await tool.waitForFunction(() => D.value === 'a9993e364706816aba3e25717850c26c9cd0d89d!');
  await tool.click('#btn-undo');
  assert.equal(await tool.inputValue('#D'), 'abc!');
  assert.equal(await run('uppercase', 'all of it'), 'ALL OF IT');
});

test('search understands the words people use', async () => {
  const words = {dedupe: 'uniqueLines', unique: 'uniqueLines', capital: 'uppercase', 'upper case': 'uppercase', newline: 'replace', 'line break': 'replace',
    comma: 'joinLines', beautify: 'jsonFormat', prettify: 'jsonFormat', minify: 'jsonMinify', whitespace: 'trimLines', strip: 'trimLines', prefix: 'insert',
    suffix: 'insert', quotes: 'insert', sql: 'insert', count: 'countLines', frequency: 'countLines', column: 'keepColumn', merge: 'joinLines', filter: 'keepLinesWithX',
    grep: 'keepLinesWithX', alphabetical: 'sortLines', descending: 'sortLinesDesc', excel: 'csvToJson', tsv: 'csvToJson', hash: 'sha256Hash', sha256: 'sha256Hash',
    'base 64': 'base64Encode', guid: 'uuidV4', lorem: 'loremIpsum', dummy: 'loremIpsum', epoch: 'insertTimestamp', diacritics: 'removeAccents', emoji: 'removeNonASCII',
    'json csv': 'jsonToCsv', 'extract url': 'extractUrls', 'leading zeros': 'padLines', 'empty lines': 'removeBlanks', 'remove lines': 'removeLinesWithX', 'remove spaces': 'trimLines'};
  for (const [q, op] of Object.entries(words)) {
    await tool.fill('#sb-search', q);
    assert.ok(await tool.isVisible(`[data-action=${op}]`), q);
  }
  await tool.fill('#sb-search', '');
  assert.equal(await tool.locator('.sb-btn:visible').count(), 83);
});

test('files: encodings, binary files, and the name on download', async () => {
  const open = async (name, buffer) => {
    await tool.evaluate(() => { document.getElementById('toast').textContent = ''; });
    await tool.setInputFiles('#file-open', {name, mimeType: 'text/plain', buffer});
    await tool.waitForFunction(() => document.getElementById('toast').textContent);
    return tool.inputValue('#D');
  };
  const s = 'Bjørn;Tromsø';
  assert.equal(await open('utf8.csv', Buffer.from('\ufeff' + s)), s);
  assert.equal(await open('utf16.txt', Buffer.from('\ufeff' + s, 'utf16le')), s);
  assert.equal(await open('old.csv', Buffer.from(s, 'latin1')), s);
  assert.equal(await open('book.xlsx', Buffer.from('PK\x03\x04\0\0')), s);
  assert.match(await toast(), /not a text file/);
  const [download] = await Promise.all([tool.waitForEvent('download'), tool.click('#btn-save')]);
  assert.equal(download.suggestedFilename(), 'old.csv');
});

test('text survives a reload but not a cleared editor', async () => {
  await tool.fill('#D', 'do not lose me');
  await tool.reload();
  assert.equal(await tool.inputValue('#D'), 'do not lose me');
  await tool.click('#btn-clear');
  await tool.reload();
  assert.equal(await tool.inputValue('#D'), '');
  const other = await browser.newPage();
  await other.goto(url('TextManipulationTool.html'));
  assert.equal(await other.inputValue('#D'), '');
  await other.close();
});

test('go to line scrolls to the right place when lines wrap', async () => {
  await tool.click('#btn-wrap');
  await run('gotoLine', Array.from({length: 200}, (_, i) => i === 149 ? 'TARGET' : 'word '.repeat(80)).join('\n'), '150');
  const [top, max] = await tool.evaluate(() => [D.scrollTop, D.scrollHeight]);
  assert.ok(Math.abs(top / max - 149 / 200) < 0.03, `${top} of ${max}`);
  await tool.click('#btn-wrap');
});

test('no script errors and no network requests while using the tool', () => {
  assert.deepEqual(errors, []);
  assert.deepEqual(requests.filter(u => u !== url('TextManipulationTool.html')), []);
});

test('pages are accessible and fit a phone', async () => {
  const axe = read('node_modules/axe-core/axe.min.js');
  for (const file of ['index.html', 'TextManipulationTool.html']) {
    for (const scheme of ['light', 'dark']) {
      const page = await browser.newPage({viewport: {width: 390, height: 800}, colorScheme: scheme});
      await page.goto(url(file));
      if (file !== 'index.html') {
        assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), scheme, 'follows the system');
        for (const head of await page.$$('.sb-head')) await head.click();
        await page.evaluate(() => { showHelp(document.querySelector('[data-action=replace]')); showToast('Done'); });
      }
      await page.waitForTimeout(1000);  // let animations finish
      await page.evaluate(axe);
      const bad = await page.evaluate(async () => (await axe.run()).violations.map(v => [v.id, v.nodes.map(n => n.target.join(' ')).slice(0, 5)]));
      assert.deepEqual(bad, [], `${file} ${scheme}`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${file} overflows`);
      await page.close();
    }
  }
});

test('search metadata is present and consistent', async () => {
  for (const [file, address] of [['index.html', SITE], ['TextManipulationTool.html', SITE + 'TextManipulationTool.html']]) {
    const page = await browser.newPage({javaScriptEnabled: false});  // what a crawler gets without scripts
    await page.goto(url(file));
    assert.equal(await page.getAttribute('link[rel=canonical]', 'href'), address);
    assert.equal(await page.locator('h1').count(), 1);
    assert.ok((await page.title()).length <= 60);
    const d = await page.getAttribute('meta[name=description]', 'content');
    assert.ok(d.length >= 70 && d.length <= 160, `${file} description is ${d.length}`);
    assert.equal(await page.locator('meta[http-equiv=refresh], meta[name=robots]').count(), 0);
    assert.ok(read('sitemap.xml').includes(`<loc>${address}</loc>`));
    await page.close();
  }
  const ld = JSON.parse(await guide.textContent('script[type="application/ld+json"]'));
  assert.equal(ld['@type'], 'WebApplication');
  assert.equal(ld.aggregateRating, undefined);
  for (const href of await guide.$$eval('a[href], img[src]', els => els.map(e => e.getAttribute('href') || e.getAttribute('src')))) {
    if (href.startsWith('#')) assert.equal(await guide.locator(`[id="${href.slice(1)}"]`).count(), 1, href);
    else if (!/^https:/.test(href)) assert.ok(fs.existsSync(path.join(ROOT, href)), href);
  }
});

test('no em or en dashes in published text', () => {
  for (const f of ['index.html', 'TextManipulationTool.html', 'README.md']) {
    assert.doesNotMatch(read(f), /[\u2013\u2014]|&[mn]dash;|&#821[12];/, f);
  }
});

test('credits and contact links are visible on desktop and phone', async () => {
  for (const width of [1280, 390]) {
    const page = await browser.newPage({viewport: {width, height: 800}});
    for (const file of ['TextManipulationTool.html', 'index.html']) {
      await page.goto(url(file));
      const links = page.locator('a:visible');
      const found = await links.evaluateAll(as => as.map(a => a.textContent + ' ' + a.href));
      assert.ok(found.includes('Ahmad https://ahmad.science/'), `${file} ${width}`);
      assert.ok(found.includes('Hire me or contact https://www.linkedin.com/in/ahmadscience/'), `${file} ${width}`);
      assert.match(await page.evaluate(() => document.body.innerText), /Original (tool )?by Rashid Saleem/);
    }
    await page.close();
  }
});
