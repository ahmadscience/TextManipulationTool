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
  assert.equal(buttons.length, 79);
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
      assert.equal(await page.isVisible('#help.docked'), true);
    }
    await page.close();
  }
});

test('copied JSON is repaired and errors are clear', async () => {
  const toast = () => tool.textContent('#toast');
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
  for (const op of ['uppercase', 'insert', 'replace', 'deleteInBetween', 'uuidV4', 'jsonFormat']) {
    await page.fill('#D', 'abc');
    await page.tap('#D');
    await page.tap(`[data-action=${op}]`);
    assert.equal(await typing(), false, op);
  }
  assert.equal(await page.isVisible('#help'), false, 'no example card after an error');
  await page.tap('[data-action=replace]');
  assert.equal(await page.getAttribute('#X', 'placeholder'), 'text to find');
  const look = await page.evaluate(() => ['.sb-btn', '.xy-wrap:not(.needed)', '#sb-search'].map(q => {
    const e = document.querySelector(q);
    return e && getComputedStyle(e).backgroundColor;
  }));
  assert.notEqual(look[0], look[2], 'buttons look different from text boxes');
  await context.close();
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
      if (scheme === 'dark' && file !== 'index.html') await page.click('#btn-dark');
      if (file !== 'index.html') await page.evaluate(() => showHelp(document.querySelector('[data-action=replace]'), true));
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
