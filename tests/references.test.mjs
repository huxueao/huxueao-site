import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {splitReferences, renderReferences} from '../public/references.js';
import {createHandler} from '../worker/index.js';
import {openDB} from '../dev/db.mjs';

test('pasted references accept separate lines, wrapped paragraphs, and copied lists', () => {
  assert.deepEqual(splitReferences(' First source.\r\n Second source. '), ['First source.', 'Second source.']);
  assert.deepEqual(splitReferences('Author. A title\nthat wraps.\n\nNext author.\nAnother title.'), ['Author. A title that wraps.', 'Next author. Another title.']);
  assert.deepEqual(splitReferences('1. First source\nwith a long title.\n2. Second source\n\n[3] Third source\n• Fourth source'), ['First source with a long title.', 'Second source', 'Third source', 'Fourth source']);
  assert.deepEqual(splitReferences('2026. A year, not a list number.'), ['2026. A year, not a list number.']);
  assert.equal(renderReferences('\n  \n'), '');
});

test('references are collapsed and use safe clickable links without raw HTML', () => {
  const html = renderReferences('Source https://example.com/paper_(2026).\n[Paper](https://example.com/?a=1&b=2)\n<img src=x onerror=alert(1)>\n[x](javascript:alert(1))\nhttps://user:password@example.com/', '参考资料');
  assert.match(html, /^<details class="article-references"><summary>/);
  assert.doesNotMatch(html, /<details[^>]*\bopen\b/);
  assert.match(html, /参考资料/);
  assert.match(html, /href="https:\/\/example.com\/paper_\(2026\)"/);
  assert.match(html, /href="https:\/\/example.com\/\?a=1&amp;b=2"/);
  assert.match(html, />Paper<\/a>/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.doesNotMatch(html, /<img|href="javascript:|href="https:\/\/user:/);
  assert.match(renderReferences('(https://example.com/a).'), />https:\/\/example.com\/a<\/a>\)\./);
  assert.match(renderReferences('https://example.com/。'), />https:\/\/example.com\/<\/a>。/);
  assert.match(renderReferences('https://example.com/?q=%22'), /href="https:\/\/example.com\/\?q=%22"/);
});

test('references persist privately, publish, update and clear; old editor saves preserve them', async () => {
  const DB = openDB(), origin = 'https://site.example';
  const handler = createHandler({authenticate:async () => ({email:'owner@example.com'})});
  const req = (path, method = 'GET', body) => handler.fetch(new Request(origin+path, {method, headers:{Origin:origin,'Content-Type':'application/json'}, ...(body ? {body:JSON.stringify(body)} : {})}), {DB});
  const entry = {kind:'article',title:'References check',slug:'references-check',excerpt:'',body:'Original body\n\n![Image](/media/retained)',tags:[],status:'draft',references_text:'Author. Paper. https://example.com/'};
  try {
    let response = await req('/api/admin/entries', 'POST', entry);
    assert.equal(response.status, 201);
    let saved = (await response.json()).entry;
    assert.equal(saved.references_text, entry.references_text);
    assert.equal((await (await req('/api/content')).json()).entries.length, 0);
    assert.equal((await (await req('/api/admin/entries')).json()).entries[0].references_text, entry.references_text);
    response = await req('/api/admin/entries/'+saved.id, 'PUT', {...saved, status:'published'});
    assert.equal(response.status, 200); saved = (await response.json()).entry;
    assert.equal((await (await req('/api/content')).json()).entries[0].references_text, entry.references_text);
    const oldClient = {...saved, title:'Updated from an older tab'}; delete oldClient.references_text;
    response = await req('/api/admin/entries/'+saved.id, 'PUT', oldClient);
    assert.equal(response.status, 200); saved = (await response.json()).entry;
    assert.equal(saved.references_text, entry.references_text);
    assert.equal(saved.body, entry.body);
    assert.equal((await req('/api/admin/entries/'+saved.id, 'PUT', oldClient)).status, 409);
    response = await req('/api/admin/entries/'+saved.id, 'PUT', {...saved,references_text:'Updated reference.'});
    saved = (await response.json()).entry; assert.equal(saved.references_text,'Updated reference.');
    response = await req('/api/admin/entries/'+saved.id, 'PUT', {...saved,references_text:''});
    saved = (await response.json()).entry; assert.equal(saved.references_text,'');
    assert.equal((await (await req('/api/content')).json()).entries[0].references_text,'');
    for (const invalid of [null, 123, [], {}, 'x'.repeat(30001)]) {
      assert.equal((await req('/api/admin/entries/'+saved.id,'PUT',{...saved,references_text:invalid})).status,400);
      assert.equal((await req('/api/admin/entries','POST',{...entry,slug:'invalid-reference',references_text:invalid})).status,400);
    }
    const legacy = {...entry,slug:'no-references'}; delete legacy.references_text;
    response = await req('/api/admin/entries','POST',legacy);
    assert.equal(response.status,201); assert.equal((await response.json()).entry.references_text,'');
  } finally { DB.raw.close(); }
});

test('existing databases migrate once without changing entries or media', () => {
  const dir = mkdtempSync(join(tmpdir(),'janus-references-')), path = join(dir,'legacy.sqlite');
  let db;
  try {
    db = new DatabaseSync(path);
    db.exec(readFileSync(new URL('../migrations/0001_initial.sql',import.meta.url),'utf8'));
    db.prepare('INSERT INTO entries (id,kind,slug,title,body,created_at,updated_at) VALUES (?,?,?,?,?,?,?)').run('legacy','article','legacy','Existing title','Existing body','2026-01-01','2026-01-01');
    db.prepare('INSERT INTO media VALUES (?,?,?,?)').run('existing-image','image/png',new Uint8Array([1,2,3]),'2026-01-01');
    const original = db.prepare('SELECT * FROM entries').get(); db.close(); db = undefined;
    for (let i=0;i<2;i++) {
      db = openDB(path).raw;
      const {references_text,body_format,...after} = db.prepare('SELECT * FROM entries').get();
      assert.deepEqual(after,{...original}); assert.equal(references_text,'');assert.equal(body_format,'markdown');
      assert.deepEqual(db.prepare('SELECT bytes FROM media').get().bytes,new Uint8Array([1,2,3]));
      assert.equal(db.prepare('SELECT count(*) AS n FROM d1_migrations').get().n,3);
      db.close(); db = undefined;
    }
  } finally { db?.close(); rmSync(dir,{recursive:true,force:true}); }
});
