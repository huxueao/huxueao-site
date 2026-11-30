import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeDocument,renderRichText,renderBody,fontSize} from '../public/rich-text.js';
import {createHandler} from '../worker/index.js';
import {openDB} from '../dev/db.mjs';
const text=(value,marks=[])=>({type:'text',text:value,marks});
const p=(value)=>({type:'paragraph',content:[text(value)]});
const doc={type:'doc',content:[{type:'heading',attrs:{level:2,textAlign:'center'},content:[text('Heading',[{type:'bold'},{type:'textStyle',attrs:{fontSize:'24px'}}])]},p('Main text'),{type:'table',content:[{type:'tableRow',content:[{type:'tableHeader',attrs:{colspan:2,rowspan:1},content:[p('Header')]}]},{type:'tableRow',content:[{type:'tableCell',content:[p('Left')]},{type:'tableCell',content:[p('Right')]}]}]},{type:'image',attrs:{src:'/media/example',alt:'Image',caption:'Caption',size:'medium',align:'right'}}]};
test('rich text keeps formatting, tables, pictures and safe attributes across serialization',()=>{
 const clean=normalizeDocument(JSON.stringify(doc));assert.deepEqual(normalizeDocument(JSON.stringify(clean)),clean);
 const html=renderRichText(clean);assert.match(html,/<h2 class="text-align-center">/);assert.match(html,/text-size-24/);assert.match(html,/<strong>Heading<\/strong>/);assert.match(html,/<th colspan="2" rowspan="1">/);assert.match(html,/image-medium align-right/);assert.match(html,/<figcaption>Caption<\/figcaption>/);
 assert.equal(fontSize('18pt'),'24px');assert.equal(fontSize('url(javascript:evil)'),null);
 assert.equal(renderBody('# Title\n\n**Old text**'),'<h2>Title</h2><p><strong>Old text</strong></p>');
});
test('rich text rejects unsafe structure and URLs, escapes text, and never renders arbitrary styles',()=>{
 for(const bad of [{type:'doc',content:[{type:'script',text:'evil'}]},{type:'doc',content:[{type:'image',attrs:{src:'javascript:evil'}}]},{type:'doc',content:[{type:'paragraph',content:[text('click',[{type:'link',attrs:{href:'javascript:alert(1)'}}])]}]},{type:'doc',content:[{type:'paragraph',attrs:{textAlign:'center" onclick="evil'},content:[]}]},{type:'doc',content:[{type:'table',content:[p('invalid')]}]}])assert.throws(()=>normalizeDocument(bad));
 const html=renderRichText({type:'doc',attrs:{style:'background:url(evil)'},content:[{...p('<img src=x onerror=alert(1)>'),attrs:{onclick:'evil'}},{type:'paragraph',content:[text('safe',[{type:'textStyle',attrs:{fontSize:'24px',style:'evil',color:'red'}}])]}]});
 assert.doesNotMatch(html,/<img|onclick=|style=|color=/);assert.match(html,/&lt;img/);
 let nested=p('deep');for(let i=0;i<40;i++)nested={type:'blockquote',content:[nested]};assert.throws(()=>normalizeDocument({type:'doc',content:[nested]}));
});
test('rich posts save, publish and reload; old clients cannot overwrite the rich format',async()=>{
 const DB=openDB(),origin='https://site.example',h=createHandler({authenticate:async()=>({email:'owner@example.com'})});
 const req=(path,method='GET',body)=>h.fetch(new Request(origin+path,{method,headers:{Origin:origin,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})}),{DB});
 const entry={kind:'article',title:'Rich article',slug:'rich-article',excerpt:'',body:JSON.stringify(doc),body_format:'richtext',references_text:'Reference',tags:[],status:'draft'};
 try{
  let r=await req('/api/admin/entries','POST',entry);assert.equal(r.status,201);let saved=(await r.json()).entry;
  assert.equal(saved.body_format,'richtext');assert.deepEqual(JSON.parse(saved.body),normalizeDocument(doc));
  assert.equal((await(await req('/api/content')).json()).entries.length,0);
  r=await req('/api/admin/entries/'+saved.id,'PUT',{...saved,status:'published'});assert.equal(r.status,200);saved=(await r.json()).entry;
  const pub=(await(await req('/api/content')).json()).entries[0];assert.equal(pub.body_format,'richtext');assert.equal(pub.references_text,'Reference');assert.equal(pub.body,saved.body);
  const old={...saved};delete old.body_format;assert.equal((await req('/api/admin/entries/'+saved.id,'PUT',old)).status,409);
  assert.equal((await req('/api/admin/entries/'+saved.id,'PUT',{...saved,body_format:'markdown'})).status,409);
  assert.equal((await req('/api/admin/entries/'+saved.id,'PUT',{...saved,body:'{}'})).status,400);
  assert.equal((await(await req('/api/admin/entries')).json()).entries[0].body,saved.body);
  r=await req('/api/admin/entries','POST',{...entry,slug:'legacy',body_format:'markdown',body:'Original **Markdown**'});let legacy=(await r.json()).entry;
  r=await req('/api/admin/entries/'+legacy.id,'PUT',{...legacy,body_format:'richtext',body:JSON.stringify(doc)});assert.equal(r.status,200);assert.equal((await r.json()).entry.body_format,'richtext');
 }finally{DB.raw.close();}
});
