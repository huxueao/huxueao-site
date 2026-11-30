import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
const base=process.env.TEST_BASE||'http://127.0.0.1:4323';
if(new URL(base).hostname!=='127.0.0.1')throw Error('Run editor mutation checks only on the local server.');
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const context=await browser.newContext({viewport:{width:1440,height:1000},permissions:['clipboard-read','clipboard-write']});
const page=await context.newPage(),errors=[],slug='janus-rich-check-'+Date.now();let entryId;
page.setDefaultTimeout(10000);context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const doc=()=>page.locator('.rich-document'),command=name=>page.locator(`[data-rich-command="${name}"]`);
const save=async name=>{await page.getByRole('button',{name,exact:true}).click();await page.getByText(name==='Save draft'||name==='Move to draft'?'Draft saved.':'Published.',{exact:true}).waitFor();};
await fs.mkdir('.local/screenshots',{recursive:true});
try{
 await page.goto(base+'/dev/login');await page.getByRole('button',{name:'Enter local workspace'}).click();await doc().waitFor();
 await page.getByLabel('Title',{exact:true}).fill('Notes with room to breathe');await page.getByLabel('URL slug',{exact:true}).fill(slug);
 // A real visual selection survives toolbar buttons and native dropdowns.
 await doc().fill('A useful heading');await doc().press('Control+A');await command('toggleBold').click();await command('toggleItalic').click();await command('toggleUnderline').click();await page.getByLabel('Font size',{exact:true}).selectOption('32px');await page.getByLabel('Text alignment',{exact:true}).selectOption('center');
 assert.equal(await doc().locator('strong em u, u em strong, u strong em, em strong u, strong u em, em u strong').count(),1);
 assert.equal(await doc().locator('.text-size-32').count(),1);assert.equal(await doc().locator('p.text-align-center').count(),1);
 await page.getByLabel('Text style',{exact:true}).selectOption('2');assert.equal(await doc().locator('h2').count(),1);
 await page.locator('[data-image-undo]').click();assert.equal(await doc().locator('h2').count(),0);await page.locator('[data-image-redo]').click();assert.equal(await doc().locator('h2').count(),1);
 // Link editing preserves the selected words and rejects unsafe schemes.
 await doc().press('Control+A');await command('link').click();await page.getByLabel('Link URL',{exact:true}).fill('javascript:alert(1)');await page.getByRole('button',{name:'Apply',exact:true}).click();await page.locator('.dialog-error:not([hidden])').waitFor();
 await page.getByLabel('Link URL',{exact:true}).fill('https://example.com/notes');await page.getByRole('button',{name:'Apply',exact:true}).click();assert.equal(await doc().locator('a').textContent(),'A useful heading');
 await doc().press('ArrowRight');await doc().press('End');await doc().press('Enter');await command('clear').click();await page.keyboard.type('Simple paragraphs, readable tables, and a place for sources.');await doc().press('Enter');
 await command('toggleBulletList').click();await page.keyboard.type('First point');await page.keyboard.press('Enter');await page.keyboard.type('Second point');assert.equal(await doc().locator('ul li').count(),2);await page.keyboard.press('Enter');await page.keyboard.press('Enter');
 // Insert and change a real editable table, including a multi-cell merge.
 await command('table').click();await page.getByLabel('Rows',{exact:true}).fill('3');await page.getByLabel('Columns',{exact:true}).fill('3');await page.getByRole('button',{name:'Insert',exact:true}).click();
 assert.equal(await doc().locator('table tr').count(),3);const cells=doc().locator('tr').first().locator('th');await cells.first().click();await page.keyboard.type('Project');await page.keyboard.press('Tab');await page.keyboard.type('Status');await page.keyboard.press('Tab');await page.keyboard.type('Notes');
 await page.getByLabel('Table actions',{exact:true}).selectOption('addRowAfter');assert.equal(await doc().locator('tr').count(),4);
 await page.getByLabel('Table actions',{exact:true}).selectOption('deleteRow');assert.equal(await doc().locator('tr').count(),3);
 await doc().locator('td').first().click();await page.keyboard.type('Janus');await page.getByLabel('Table actions',{exact:true}).selectOption('addColumnAfter');assert.equal(await doc().locator('tr').first().locator('th,td').count(),4);
 await page.getByLabel('Table actions',{exact:true}).selectOption('deleteColumn');assert.equal(await doc().locator('tr').first().locator('th,td').count(),3);
 const first=await doc().locator('tr').nth(1).locator('td').nth(0).boundingBox(),second=await doc().locator('tr').nth(1).locator('td').nth(1).boundingBox();
 await page.mouse.move(first.x+10,first.y+first.height/2);await page.mouse.down();await page.mouse.move(second.x+second.width/2,second.y+second.height/2,{steps:8});await page.mouse.up();
 assert.ok(await doc().locator('.selectedCell').count()>=2);await page.getByLabel('Table actions',{exact:true}).selectOption('mergeCells');assert.equal(await doc().locator('[colspan="2"]').count(),1);await page.getByLabel('Table actions',{exact:true}).selectOption('splitCell');assert.equal(await doc().locator('[colspan="2"]').count(),0);
 // Keep the readable article and table while trying delete/undo.
 await page.getByLabel('Table actions',{exact:true}).selectOption('deleteTable');assert.equal(await doc().locator('table').count(),0);await page.locator('[data-image-undo]').click();assert.equal(await doc().locator('table').count(),1);
 await page.locator('[name=references_text]').fill('Norman, D. The Design of Everyday Things.\nhttps://example.com/notes');await save('Save draft');entryId=await page.locator('[name=id]').inputValue();const saved=await page.locator('#body').inputValue();
 await page.reload();await page.locator(`[data-entry="${entryId}"]`).click();assert.equal(await page.locator('#body').inputValue(),saved);assert.equal(await doc().locator('table').count(),1);assert.equal(await doc().locator('.text-size-32').count(),1);
 await page.locator('[data-language]').click();assert.equal(await page.getByLabel('字号',{exact:true}).count(),1);assert.equal(await page.locator('#body').inputValue(),saved);await page.locator('[data-language]').click();
 await page.locator('.editor-toolbar').scrollIntoViewIfNeeded();await page.screenshot({path:'.local/screenshots/rich-editor-desktop.png'});
 await page.locator('[data-editor-mode=preview]').click();assert.equal(await page.locator('#body-preview table').count(),1);assert.equal(await page.locator('#body-preview .article-references').getAttribute('open'),null);
 await save('Publish');const reader=await context.newPage();await reader.goto(base+'/entry/'+slug);await reader.locator('.prose table').waitFor();assert.equal(await reader.locator('.prose .text-size-32').count(),1);assert.equal(await reader.locator('.prose h2').evaluate(el=>getComputedStyle(el).textAlign),'center');assert.equal(await reader.locator('.prose a').first().getAttribute('href'),'https://example.com/notes');await reader.screenshot({path:'.local/screenshots/rich-article-desktop.png',fullPage:true});
 await reader.setViewportSize({width:390,height:844});assert.ok(await reader.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await reader.screenshot({path:'.local/screenshots/rich-article-mobile.png',fullPage:true});await reader.close();
 await save('Move to draft');await page.locator('[data-editor-mode=write]').click();await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.locator('.editor-toolbar').scrollIntoViewIfNeeded();await page.screenshot({path:'.local/screenshots/rich-editor-mobile.png'});
 await page.setViewportSize({width:1440,height:1000});await page.locator('#new-entry').click();
 // Browser clipboard HTML, as used by Word/web pages: inline styles and tables.
 const html='<p style="text-align:right"><span style="font-size:18pt"><b>Pasted title</b></span></p><table><tr><th>Name</th><th>Value</th></tr><tr><td>Alpha</td><td>42</td></tr></table><p><a href="javascript:alert(1)">Unsafe link</a><img src="javascript:evil"><script>alert(1)</script></p>';
 await page.evaluate(async html=>navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([html],{type:'text/html'}),'text/plain':new Blob(['Pasted title'],{type:'text/plain'})})]),html);await doc().focus();await page.keyboard.press('Control+V');await doc().locator('table').waitFor();assert.equal(await doc().locator('.text-size-24').count(),1);assert.equal(await doc().locator('.text-align-right').count(),1);assert.equal(await doc().locator('[href^="javascript:"],img,script').count(),0);
 const recovery=await page.locator('#body').inputValue();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('oblique-editor-recovery-v1')).body_format),'richtext');page.once('dialog',d=>d.accept());await page.reload();await page.getByText('Recovered unsaved edits.',{exact:true}).waitFor();assert.equal(await page.locator('#body').inputValue(),recovery);assert.equal(await doc().locator('table').count(),1);
 // Viewing a legacy post never rewrites its Markdown; conversion happens on edit.
 await page.locator('#new-entry').click();await page.locator('#discard-editor').click();await page.locator('[data-editor-mode=source]').click();const old='# Old heading\n\nA **bold** word.\n\n![An image](</assets/janus-coin.png> "A coin"){size=small align=left}\n\n```js\nconst x = 1;\n```';await page.locator('#body').fill(old);await page.locator('[data-editor-mode=write]').click();assert.equal(await page.locator('#body').inputValue(),old);assert.equal(await page.locator('[name=body_format]').inputValue(),'markdown');assert.equal(await doc().locator('strong').textContent(),'bold');assert.equal(await doc().locator('.image-small.align-left figcaption').textContent(),'A coin');await page.locator('[data-language]').click();assert.equal(await page.locator('#body').inputValue(),old);
 assert.deepEqual(errors,[]);console.log('Rich editor browser checks passed: selection formatting, headings, sizes, alignment, lists, safe links, undo/redo, table rows/columns/merge/split, save/reload, public rendering, clipboard HTML, recovery, legacy Markdown, bilingual/mobile.');
}catch(e){console.error('Browser errors:',errors);await page.screenshot({path:'.local/screenshots/rich-error.png',fullPage:true}).catch(()=>{});throw e;}
finally{await browser.close();if(entryId){const db=new DatabaseSync('.local/oblique.sqlite');try{db.prepare('DELETE FROM entries WHERE id=? AND slug=?').run(entryId,slug);}finally{db.close();}}}
