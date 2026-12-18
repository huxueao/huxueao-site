// Run after npm run build:pages. No external server or previous checkout needed.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { chromium } from '@playwright/test';

const dist = resolve('dist');
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webp':'image/webp' };
const root = '/football-transfers/';
let legacy = true;
const server = createServer(async (req, res) => {
  let path = new URL(req.url, 'http://localhost').pathname;
  if (path === root) path += 'index.html';
  if (path === root + 'players') path += '.html';
  const file = resolve(dist, '.' + path);
  const ext = extname(file);
  if (!file.startsWith(dist + sep) || !types[ext]) return res.writeHead(404).end();
  try {
    let body;
    if (!legacy) body = await readFile(file);
    else if (ext === '.html') {
      const name = path.endsWith('players.html') ? 'players' : 'index';
      body = `<!doctype html><link rel="stylesheet" href="./janus.css">
        <link rel="stylesheet" href="./${name}.css"><body><script src="./${name}.js"></script>`;
    } else if (ext === '.css') body = ':root{--old-' + (path.endsWith('janus.css') ? 'shared' : 'page') + ':yes}';
    else body = "document.body.textContent = '科莫 †'";
    res.writeHead(200, {
      'Content-Type': types[ext] + '; charset=utf-8',
      'Cache-Control': legacy && ext !== '.html' ? 'public, max-age=86400' : 'no-store'
    }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
});
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + root;
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const body = page.locator('body');
  const oldStyles = () => page.evaluate(() => {
    const css = getComputedStyle(document.documentElement);
    return ['--old-page', '--old-shared'].map(key => css.getPropertyValue(key).trim());
  });
  for (const route of ['', 'players']) {
    await page.goto(url + route);
    assert.equal(await body.innerText(), '科莫 †');
    assert.deepEqual(await oldStyles(), ['yes','yes']);
  }

  legacy = false;
  // Keep the same browser cache and navigate normally, without request interception.
  async function check(route, target, en, zh) {
    await page.goto(url + route);
    assert.doesNotMatch(await body.innerText(), /†/, 'Cached legacy script on ' + root + route);
    assert.deepEqual(await oldStyles(), ['', ''], 'Cached legacy CSS on ' + root + route);
    for (const [lang, expected] of [['en', en], ['zh-CN', zh]]) {
      assert.equal(await page.locator('html').getAttribute('lang'), lang);
      assert.match(await page.locator(target).innerText({timeout:3000}), expected);
      assert.doesNotMatch(await body.innerText(), /†/);
      await page.locator('[data-language]').click();
    }
    assert.match(await page.locator(target).innerText(), en);
  }
  await check('', '#ranks', /Athletic Club/, /毕尔巴鄂竞技/);
  await check('players?id=2-925', '#focus .ages', /Age at signing 20 · Age now \d+/, /转会时 20 岁 · 现年 \d+ 岁/);
  await check('#history', '#histmetrics', /Arrivals/, /转入笔数/);
  assert.deepEqual(errors, []);
  console.log('Football cache upgrade passed on clubs, players and history');
} finally {
  await browser.close();
  server.close();
}
