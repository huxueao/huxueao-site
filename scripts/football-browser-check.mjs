import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const base = process.env.TEST_BASE || 'http://127.0.0.1:4321';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true
});

async function check(width, height, mobile = false) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.setDefaultTimeout(8000);
  const el = selector => page.locator(selector);
  const click = selector => mobile ? el(selector).tap() : el(selector).click();
  const metrics = id => el(id + ' b').evaluateAll(nodes => nodes.map(n => n.textContent.replaceAll(',', '').trim()));
  const ids = () => el('#tbl tr').evaluateAll(rows => rows.map(r => r.dataset.id));

  async function checkView(lang) {
    assert.equal(await el('html').getAttribute('lang'), lang === 'zh' ? 'zh-CN' : 'en');
    const viewport = await page.evaluate(() => [innerWidth, document.documentElement.scrollWidth, document.body.scrollWidth]);
    assert.ok(Math.max(...viewport) <= width + 1, 'Page overflow at ' + page.url() + ' ' + viewport);
    if (lang !== 'en') return;
    // Include SVG labels, select options and accessible names, but ignore the language switch and search input.
    const leaks = await page.evaluate(() => {
      const text = [document.title];
      for (const node of document.body.querySelectorAll('*')) {
        if (node.closest('[data-language]') || !(node.closest('select') || node).getClientRects().length) continue;
        text.push(node.getAttribute('aria-label'), node.getAttribute('placeholder'), node.getAttribute('title'));
        for (const child of node.childNodes) if (child.nodeType === Node.TEXT_NODE) text.push(child.data);
      }
      return [...new Set(text.filter(s => s && /\p{Script=Han}/u.test(s)))].slice(0, 8);
    });
    assert.deepEqual(leaks, [], 'Untranslated text at ' + page.url() + ': ' + leaks.join(', '));
  }
  async function toggle(lang) {
    await click('[data-language]');
    assert.equal(await page.evaluate(() => localStorage.getItem('janus-language')), lang);
    await checkView(lang);
  }

  try {
    await page.goto(new URL('/projects', base).href);
    const link = '.project-copy h2 a[href="/football-transfers/"]';
    assert.doesNotMatch(await el(link).innerText(), /\p{Script=Han}/u);
    await click(link);
    await el('#scatter circle[data-t="Como"]').waitFor();
    await checkView('en');
    assert.deepEqual(await metrics('#metrics'), ['96', '1565', '2.77×']);
    assert.match(await el('#focus').innerText(), /4\.98×/);
    assert.doesNotMatch(await el('#ranks').innerText(), /†/);
    assert.match(await el('#ranks button[data-t="Athletic Club"] .few').getAttribute('title'), /7 players/);
    await click('details summary');
    await checkView('en');
    await click('details summary');

    await el('#scatter circle[data-t="Stuttgart"]').press('Enter');
    assert.match(await el('#focus h2').innerText(), /Stuttgart/);
    await el('#query').fill('科莫');
    await click('#full tr[data-t="Como"] td:first-child');
    await click('#league [data-l="意甲"]');
    await el('#scope').selectOption('one');
    const filtered = await metrics('#metrics');
    assert.ok(Number(filtered[0]) < 96);
    await toggle('zh');
    assert.deepEqual(await metrics('#metrics'), filtered);
    assert.equal(await el('#scope').inputValue(), 'one');
    assert.equal(await el('#query').inputValue(), '科莫');
    assert.equal((await el('#focus h2').innerText()).trim(), '科莫');
    assert.match(await el('#focus').innerText(), /4\.51×/);
    await click('#reset');

    await click('#arch');
    await el('#history').waitFor();
    assert.deepEqual(await metrics('#histmetrics'), ['137', '5332', '3775']);
    await checkView('zh');
    await el('#q2').fill('Como');
    await toggle('en');
    assert.equal(new URL(page.url()).hash, '#history');
    assert.equal(await el('#q2').inputValue(), 'Como');
    assert.equal(await el('#ht tbody tr').count(), 1);
    await click('#home');
    const ageCells = el('#players tr:has(a[href*="id=2-925"]) td');
    assert.equal(await ageCells.nth(3).innerText(), '20');
    const currentAge = await ageCells.nth(4).innerText();
    await click('#players a[href*="id=2-925"]');
    await el('#svg circle').first().waitFor();
    assert.equal(new URL(page.url()).searchParams.get('id'), '2-925');
    assert.match(await el('#focus').innerText(), /Jacobo Ramón/);
    assert.equal(await el('#focus .ages').innerText(), 'Age at signing 20 · Age now ' + currentAge);
    await checkView('en');
    await toggle('zh');
    assert.equal(await el('#club option:checked').innerText(), '科莫');
    assert.equal(await el('#focus .ages').innerText(), '转会时 20 岁 · 现年 ' + currentAge + ' 岁');
    await page.reload();
    await el('#svg circle').first().waitFor();
    await checkView('zh');

    await click('#reset');
    for (const [key, col] of [['transfer',3], ['now',4]]) {
      for (let turn = 0; turn < 2; turn++) {
        const selector = '#head th[data-s="' + key + '"]';
        await click(selector);
        const ages = (await el('#tbl td:nth-child(' + col + ')').allTextContents()).map(Number);
        const order = await el(selector).getAttribute('aria-sort') === 'ascending' ? 1 : -1;
        assert.equal(ages.length, 25);
        assert.deepEqual(ages, [...ages].sort((a,b) => order * (a - b)));
      }
    }
    await el('#q').fill('德布劳内');
    assert.ok((await ids()).length);
    await el('#q').fill('');
    await el('#mode').selectOption('wage');
    await click('#head th[data-s="value"]');
    const first = await ids();
    await click('#next');
    const second = await ids();
    assert.equal(second.length, 25);
    assert.notDeepEqual(first, second);
    await toggle('en');
    assert.deepEqual(await ids(), second);
    assert.equal(await el('#mode').inputValue(), 'wage');
    await el('#q').fill('拉蒙');
    assert.ok((await ids()).includes('2-925'));
    await el('#q').fill('jacobo ramon');
    assert.deepEqual(await ids(), ['2-925']);
    await click('#clubback');
    await el('#scatter circle[data-t="Como"]').waitFor();
    assert.equal((await el('#focus h2').innerText()).trim(), 'Como');
    await checkView('en');
    assert.deepEqual(errors, []);
    console.log('Football report passed at ' + width + 'px');
  } finally {
    await context.close();
  }
}

try {
  await check(1440, 900);
  await check(390, 844, true);
} finally {
  await browser.close();
}
