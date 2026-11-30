import test from 'node:test';import assert from 'node:assert/strict';
import {imageMarkdown,parseImage,splitImageBlocks,safeImageURL} from '../public/images.js';
import {markdown} from '../public/format.js';
test('image Markdown preserves text, captions, URLs, sizes and alignment',()=>{
  const image={url:'/media/a-b',alt:'A [detail] "quoted" \\ view',caption:'夜色 "Night" [view] \\',size:'medium',align:'right'},s=imageMarkdown(image);assert.deepEqual(parseImage(s),image);
  const rendered=markdown('Before **bold**.\n\n'+s+'\n\nAfter *text*.');assert.match(rendered,/image-medium align-right/);assert.match(rendered,/<figcaption>夜色 &quot;Night&quot;/);assert.match(rendered,/<p>After <em>text<\/em>\.<\/p>/);
  assert.match(markdown('![A photo](https://example.com/photo.png)'),/<figure/);assert.match(markdown('Before ![x](/media/a) after'),/class="inline-image"/);
});
test('legacy text is byte-for-byte preserved by the block editor parser',()=>{
  const sources=['# Title\n\nTwo **bold** paragraphs.\n\n> quote\n\n- list\n- next\n', '```\n![code](/media/a)\n```\n\n![real](/media/b)\n\nEnd', 'First\n\n![one](/media/a)\n\nMiddle\n\n![two](/media/b)\n\nLast'];
  for(const source of sources)assert.equal(splitImageBlocks(source).map(b=>b.text).join(''),source);
  assert.equal(splitImageBlocks(sources[1]).filter(b=>b.type==='image').length,1);assert.equal(splitImageBlocks(sources[2]).filter(b=>b.type==='image').length,2);
  assert.ok(!markdown('```\n![example](/media/a)\n```').includes('<img'));assert.ok(!markdown('`![example](/media/a)`').includes('<img'));
});
test('images cannot inject markup, CSS, handlers or unsafe URLs',()=>{
  for(const url of ['javascript:alert(1)','data:image/svg+xml,evil','//evil.example/x','http://example.com/x','https://a:b@example.com/x','/\\evil.example/x','https://example.com/"onerror=x'])assert.equal(safeImageURL(url),'');
  const rendered=markdown(imageMarkdown({url:'/media/a',alt:'" onerror="alert(1)',caption:'<script>alert(1)</script>',size:'full" onclick="x',align:'evil'}));
  assert.ok(!rendered.includes('<script>'));assert.match(rendered,/image-full align-center/);assert.match(rendered,/alt="&quot; onerror=&quot;alert\(1\)"/);
  assert.ok(!markdown('![x](javascript:evil)').includes('<img'));assert.ok(!markdown('![x](data:image/svg+xml,evil)').includes('<img'));
});
