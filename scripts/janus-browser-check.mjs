import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.TEST_BASE||'http://127.0.0.1:4321';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
await mkdir('.local/screenshots',{recursive:true});
const context=await browser.newContext({viewport:{width:1440,height:1060}}),page=await context.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('janus-strata-v1')||'null'));
const overflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow');
try{
  await page.goto(base);await page.locator('.home-grid .section-title').getByRole('heading',{name:'Projects',exact:true}).waitFor();await page.locator('.brand-coin').evaluate(img=>img.decode());
  assert.equal(await page.locator('.site-nav a').count(),2);assert.equal(await page.locator('#guide-dialog').count(),0);assert.ok((await page.locator('.brand-coin').boundingBox()).width<=112);
  await page.screenshot({path:'.local/screenshots/janus-home-desktop.png',fullPage:true});
  // These actions only change the desktop UI. Never navigate to owner routes from this menu.
  await page.locator('#start').click();
  assert.equal(await page.locator('#start-menu .admin-link').getAttribute('href'),'/admin');
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#start-menu').isHidden());
  await page.locator('#filter').fill('candle flight');
  assert.equal(await page.locator('.game-tile').count(),1);
  await page.locator('#filter').clear();
  await page.locator('.win-min').click();
  assert.ok(await page.locator('#explorer').isHidden());
  await page.locator('#task').click();
  await page.locator('.win-max').click();
  assert.equal((await page.locator('#explorer').boundingBox()).width,page.viewportSize().width);
  await page.locator('.win-max').click();
  await page.locator('.win-close').click();
  assert.ok(await page.locator('#task').isHidden());
  await page.locator('#shortcuts a[href="/"]').click();
  assert.ok(await page.locator('#explorer').isVisible());
  await page.getByRole('button',{name:'Switch to Chinese'}).click();await page.locator('.home-grid .section-title').getByRole('heading',{name:'项目',exact:true}).waitFor();await page.reload();await page.locator('.home-grid .section-title').getByRole('heading',{name:'项目',exact:true}).waitFor();assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
  const face=page.locator('#floating-mascot');await face.hover();assert.equal(await face.locator('.eyes-hover').evaluate(el=>getComputedStyle(el).display),'block');const b=await face.boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();assert.ok(await face.evaluate(el=>el.classList.contains('is-dragging')));await page.mouse.move(180,240,{steps:8});await page.mouse.up();assert.ok(!(await face.evaluate(el=>el.classList.contains('is-dragging'))));assert.ok((await face.boundingBox()).x<240);await face.focus();await page.keyboard.press('ArrowRight');assert.ok(await page.evaluate(()=>!!localStorage.getItem('janus-mascot-position')));
  await page.getByRole('button',{name:'切换到英文'}).click();
  await page.goto(base+'/index');await page.locator('.home-grid .section-title').getByRole('heading',{name:'Projects',exact:true}).waitFor();assert.equal(new URL(page.url()).pathname,'/');
  await page.goto(base+'/projects');await page.getByRole('heading',{name:'Projects',exact:true}).waitFor();await page.locator('.project-copy .button[href="/play/strata"]').click();await page.getByRole('heading',{name:'Choose your deck'}).waitFor();await page.screenshot({path:'.local/screenshots/janus-game-setup.png',fullPage:true});
  await page.getByRole('button',{name:'Learn to play'}).click();await page.getByRole('button',{name:'Start practice'}).click();await page.locator('[data-field]').first().click();await page.locator('[data-action-type="pick"]').click();assert.ok(await page.locator('.pixel-particle').count()>0);await page.getByRole('heading',{name:'Choose a crew card'}).waitFor();
  await page.getByRole('button',{name:'Switch to Chinese'}).click();await page.getByRole('heading',{name:'选择队员牌'}).waitFor();await page.locator('[data-card-id="worker"]').first().click();await page.locator('[data-action-type="play"]').click();await page.locator('[data-action-type="end"]').click();await page.locator('[data-action-type="combat"]').waitFor();await page.locator('[data-action-type="combat"]').click();await page.locator('[data-unit][data-owner="0"]').first().click();await page.locator('[data-action-type="attack"]').click();await page.getByRole('heading',{name:'可以开始了'}).waitFor();assert.equal(await save(),null);await page.screenshot({path:'.local/screenshots/janus-tutorial.png',fullPage:true});await page.getByRole('button',{name:'选择牌组',exact:true}).click();
  await page.getByRole('button',{name:'查看卡牌',exact:true}).click();assert.ok(await page.locator('.inventory-row.cat-crew').count()>0);assert.ok(await page.locator('.inventory-row.cat-dig').count()>0);await page.getByRole('button',{name:'关闭',exact:true}).click();
  await page.getByRole('button',{name:'开始对局',exact:true}).click();await page.getByRole('button',{name:'保留并开始'}).click();
  for(let i=0;i<80;i++){const s=await save();if(s.stage==='over'||s.active===0&&!s.pending)break;const hit=page.getByRole('button',{name:'承受伤害',exact:true});if(await hit.count())await hit.click();await page.waitForTimeout(200);}
  const before=await save();assert.equal(before.active,0);await page.getByRole('button',{name:'新手教程',exact:true}).click();await page.getByRole('button',{name:'退出教程',exact:true}).click();assert.deepEqual(await save(),before);
  await page.getByRole('button',{name:'切换到英文'}).click();assert.deepEqual(await save(),before);await page.locator('[data-action-type="end"]').click();
  for(let i=0;i<80;i++){const s=await save();if(s.stage==='over'||s.active===0&&!s.pending)break;const hit=page.getByRole('button',{name:'Take the hit',exact:true});if(await hit.count())await hit.click();await page.waitForTimeout(200);}
  const after=await save();assert.ok(after.turn>before.turn);await page.reload();await page.locator('.board').waitFor();assert.equal((await save()).turn,after.turn);
  await page.getByRole('button',{name:'Rules',exact:true}).click();await page.getByRole('heading',{name:'Crew and combat'}).waitFor();await page.getByRole('button',{name:'Switch to Chinese'}).evaluate(el=>el.click());await page.getByRole('heading',{name:'队员与战斗'}).waitFor();await page.getByRole('button',{name:'关闭',exact:true}).click();
  await page.screenshot({path:'.local/screenshots/janus-board-desktop.png',fullPage:true});await page.setViewportSize({width:390,height:844});await overflow();await page.screenshot({path:'.local/screenshots/janus-board-mobile.png',fullPage:true});
  await page.goto(base);await page.locator('.home-grid .section-title').getByRole('heading',{name:'项目',exact:true}).waitFor();await overflow();await page.screenshot({path:'.local/screenshots/janus-home-mobile.png',fullPage:true});
  await page.goto(base+'/dev/login');await page.getByRole('button',{name:'Enter local workspace'}).click();await page.getByRole('button',{name:'新建内容',exact:true}).waitFor();await page.getByLabel('标题',{exact:true}).fill('Janus 浏览器测试');const slug='janus-browser-check-'+Date.now();await page.getByLabel('网址标识（小写英文或数字）').fill(slug);await page.locator('[data-editor-mode="source"]').click();await page.locator('#body').fill('# 测试\n\n中文 **正文**。');
  await page.getByRole('button',{name:'切换到英文'}).click();assert.equal(await page.getByLabel('Title',{exact:true}).inputValue(),'Janus 浏览器测试');await page.getByRole('button',{name:'Save draft',exact:true}).click();await page.getByText('Draft saved.',{exact:true}).waitFor();assert.ok(!(await (await page.request.get(base+'/api/content')).json()).entries.some(e=>e.slug===slug));
  await page.getByRole('button',{name:'Publish',exact:true}).click();await page.getByText('Published.',{exact:true}).waitFor();const reader=await context.newPage();await reader.goto(base+'/entry/'+slug);await reader.getByRole('heading',{name:'Janus 浏览器测试'}).waitFor();await reader.locator('.prose strong').getByText('正文').waitFor();await reader.close();
  await page.getByRole('button',{name:'Move to draft',exact:true}).click();await page.getByText('Draft saved.',{exact:true}).waitFor();await overflow();await page.screenshot({path:'.local/screenshots/janus-editor-mobile.png',fullPage:true});
  const reduced=await browser.newContext({reducedMotion:'reduce',viewport:{width:390,height:844}}),rp=await reduced.newPage();await rp.goto(base+'/play/strata');await rp.getByRole('button',{name:'Learn to play'}).click();await rp.getByRole('button',{name:'Start practice'}).click();await rp.locator('[data-field]').first().click();await rp.locator('[data-action-type="pick"]').click();assert.equal(await rp.locator('.pixel-particle').count(),0);
  await rp.locator('[data-card-id="worker"]').first().click();await rp.screenshot({path:'.local/screenshots/janus-tutorial-mobile.png'});await rp.locator('[data-action-type="play"]').click();await rp.locator('[data-action-type="end"]').click();await rp.locator('[data-action-type="combat"]').click();await rp.locator('[data-unit][data-owner="0"]').first().click();await rp.locator('[data-action-type="attack"]').click();await rp.getByRole('heading',{name:'Ready to play'}).waitFor();await rp.getByRole('button',{name:'Choose a deck',exact:true}).click();await reduced.close();
  assert.deepEqual(errors,[]);console.log('Janus browser checks passed: bilingual site/editor/game/rules, floating mascot, full interactive tutorial, save isolation, real AI turn, mobile layout, publication workflow, reduced motion.');
}finally{await browser.close();}
