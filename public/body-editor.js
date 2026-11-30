import {Editor,Node,StarterKit,TableKit,TextStyle,FontSize,TextAlign,NodeSelection} from './editor-toolkit.js';
import {escapeHTML as esc,markdown,safeLink} from './format.js';
import {safeImageURL} from './images.js';
import {fontSizes,fontSize,alignments,normalizeDocument,renderBody} from './rich-text.js';
import {t} from './i18n.js';
import {cleanPastedHTML} from './paste-html.js';

// Fixed classes keep editing and publication consistent without relaxing CSP.
const Sizes=FontSize.extend({addGlobalAttributes(){return [{types:['textStyle'],attributes:{fontSize:{default:null,parseHTML:el=>fontSize(el.dataset.fontSize||el.style.fontSize),renderHTML:a=>fontSize(a.fontSize)?{'data-font-size':fontSize(a.fontSize),class:'text-size-'+parseInt(fontSize(a.fontSize))}:{}}}}];}});
const StyledText=TextStyle.extend({parseHTML(){return [{tag:'span[data-font-size]',consuming:false}];}});
const Alignment=TextAlign.extend({addGlobalAttributes(){return [{types:this.options.types,attributes:{textAlign:{default:null,parseHTML:el=>alignments.includes(el.dataset.align||el.style.textAlign)?el.dataset.align||el.style.textAlign:null,renderHTML:a=>alignments.includes(a.textAlign)?{'data-align':a.textAlign,class:'text-align-'+a.textAlign}:{}}}}];}});
const Picture=Node.create({
  name:'image',group:'block',atom:true,draggable:true,
  addAttributes(){return {src:{default:''},alt:{default:''},caption:{default:''},size:{default:'full'},align:{default:'center'}};},
  parseHTML(){return [
    {tag:'figure.article-image',getAttrs:el=>{const img=el.querySelector('img'),src=safeImageURL(img?.getAttribute('src'));return src?{src,alt:img.alt||'',caption:el.querySelector('figcaption')?.textContent||'',size:['small','medium','full'].find(s=>el.classList.contains('image-'+s))||'full',align:['left','center','right'].find(s=>el.classList.contains('align-'+s))||'center'}:false;}},
    {tag:'img[src]',getAttrs:el=>{const src=safeImageURL(el.getAttribute('src'));return src?{src,alt:el.alt||'',caption:''}:false;}}
  ];},
  renderHTML({node}){const a=node.attrs;return ['figure',{class:`article-image image-${a.size} align-${a.align}`,contenteditable:'false'},['img',{src:safeImageURL(a.src),alt:a.alt,referrerpolicy:'no-referrer'}],...(a.caption?[['figcaption',{},a.caption]]:[])];}
});

export function createBodyEditor({source,format,root,preview,toolbar,upload,onChange,onBusy,onError,renderPreview=body=>renderBody(body,format.value)}){
  let editor,mode='write',busy=false,locked=false,loading=false;
  const fileInput=toolbar.querySelector('[data-body-files]'),status=toolbar.querySelector('[data-image-status]');
  const tools=document.createElement('div');tools.className='rich-toolbar';toolbar.append(tools);
  const mount=document.createElement('div'),inspector=document.createElement('div');inspector.className='image-inspector';inspector.hidden=true;root.replaceChildren(mount,inspector);root.classList.add('rich-body-editor');
  const tableDialog=document.createElement('dialog'),linkDialog=document.createElement('dialog');document.body.append(tableDialog,linkDialog);
  const button=(cmd,en,zh,face='')=>`<button type="button" data-rich-command="${cmd}" title="${esc(t(en,zh))}" aria-label="${esc(t(en,zh))}">${face||esc(t(en,zh))}</button>`;
  const tableActions=[['addRowBefore','Row above','上方插行'],['addRowAfter','Row below','下方插行'],['addColumnBefore','Column before','左侧插列'],['addColumnAfter','Column after','右侧插列'],['deleteRow','Delete row','删除行'],['deleteColumn','Delete column','删除列'],['mergeCells','Merge cells','合并单元格'],['splitCell','Split cell','拆分单元格'],['toggleHeaderRow','Header row','切换表头行'],['toggleHeaderColumn','Header column','切换表头列'],['deleteTable','Delete table','删除表格']];
  function translate(){
    tools.innerHTML=`<div class="format-row"><label><span class="sr-only">${t('Text style','文本样式')}</span><select data-text-style aria-label="${t('Text style','文本样式')}"><option value="paragraph">${t('Paragraph','正文')}</option><option value="2">${t('Heading 1','标题 1')}</option><option value="3">${t('Heading 2','标题 2')}</option><option value="4">${t('Heading 3','标题 3')}</option></select></label><label><span class="sr-only">${t('Font size','字号')}</span><select data-font-size aria-label="${t('Font size','字号')}"><option value="">${t('Default size','默认字号')}</option>${fontSizes.map(n=>`<option value="${n}px">${n} px</option>`).join('')}</select></label><div class="format-group">${button('toggleBold','Bold (Ctrl+B)','加粗 (Ctrl+B)','<strong>B</strong>')}${button('toggleItalic','Italic (Ctrl+I)','斜体 (Ctrl+I)','<em>I</em>')}${button('toggleUnderline','Underline (Ctrl+U)','下划线 (Ctrl+U)','<u>U</u>')}${button('toggleStrike','Strikethrough','删除线','<s>S</s>')}</div><label><span class="sr-only">${t('Text alignment','文字对齐')}</span><select data-text-align aria-label="${t('Text alignment','文字对齐')}">${[['left','Left','左对齐'],['center','Centre','居中'],['right','Right','右对齐'],['justify','Justify','两端对齐']].map(([v,en,zh])=>`<option value="${v}">${t(en,zh)}</option>`).join('')}</select></label>${button('clear','Clear formatting','清除格式')}</div>
    <div class="format-row">${button('toggleBulletList','Bullet list','项目列表')}${button('toggleOrderedList','Numbered list','编号列表')}${button('toggleBlockquote','Quote','引用')}${button('link','Link','链接')}${button('table','Table','表格')}${button('toggleCodeBlock','Code','代码')}${button('setHorizontalRule','Divider','分隔线')}</div>
    <div class="table-controls" hidden><span>${t('Table','表格')}</span><label><span class="sr-only">${t('Table actions','表格操作')}</span><select data-table-action aria-label="${t('Table actions','表格操作')}"><option value="">${t('Edit rows and columns','编辑行列')}</option>${tableActions.map(([v,en,zh])=>`<option value="${v}">${t(en,zh)}</option>`).join('')}</select></label><span>${t('Drag across cells to select several.','拖过多个单元格可以多选。')}</span></div>`;
    tableDialog.innerHTML=`<form method="dialog"><h2>${t('Insert table','插入表格')}</h2><div class="dialog-fields"><label>${t('Rows','行数')}<input name="rows" type="number" value="3" min="1" max="20" required></label><label>${t('Columns','列数')}<input name="cols" type="number" value="3" min="1" max="10" required></label></div><label class="dialog-check"><input name="header" type="checkbox" checked>${t('Header row','首行为表头')}</label><div class="editor-actions"><button class="button" type="button" data-cancel>${t('Cancel','取消')}</button><button class="button primary" type="submit">${t('Insert','插入')}</button></div></form>`;
    linkDialog.innerHTML=`<form method="dialog"><h2>${t('Add a link','添加链接')}</h2><label>${t('Link URL','链接地址')}<input name="url" type="text" placeholder="https://example.com" required maxlength="2048"></label><p class="dialog-error" role="alert" hidden></p><div class="editor-actions"><button class="button" type="button" data-cancel>${t('Cancel','取消')}</button><button class="button" type="button" data-unlink>${t('Remove link','移除链接')}</button><button class="button primary" type="submit">${t('Apply','应用')}</button></div></form>`;
    editor?.setOptions({editorProps:{...editor.options.editorProps,attributes:{class:'prose rich-document',role:'textbox','aria-multiline':'true','aria-label':t('Article body','文章正文'),spellcheck:'true'}}});
    update();show();imageControls(true);
  }
  function show(){root.hidden=mode!=='write';source.hidden=mode!=='source';preview.hidden=mode!=='preview';tools.hidden=mode!=='write';if(mode==='preview')preview.innerHTML=renderPreview(source.value);update();}
  function update(){
    const disabled=busy||locked;
    tools.querySelectorAll('button,select').forEach(el=>el.disabled=disabled);
    toolbar.querySelectorAll('[data-editor-mode]').forEach(b=>{b.setAttribute('aria-pressed',String(mode===b.dataset.editorMode));b.disabled=disabled;if(b.dataset.editorMode==='source')b.hidden=format.value==='richtext';});
    toolbar.querySelector('[data-image-undo]').disabled=disabled||mode!=='write'||!editor?.can().undo();toolbar.querySelector('[data-image-redo]').disabled=disabled||mode!=='write'||!editor?.can().redo();
    toolbar.querySelector('[data-add-image]').disabled=disabled||mode!=='write';fileInput.disabled=disabled||mode!=='write';
    if(!editor)return;
    for(const [cmd,type] of Object.entries({toggleBold:'bold',toggleItalic:'italic',toggleUnderline:'underline',toggleStrike:'strike',toggleBulletList:'bulletList',toggleOrderedList:'orderedList',toggleBlockquote:'blockquote',toggleCodeBlock:'codeBlock',link:'link'}))tools.querySelector(`[data-rich-command="${cmd}"]`)?.setAttribute('aria-pressed',String(editor.isActive(type)));
    tools.querySelector('[data-text-style]').value=editor.isActive('heading')?String(editor.getAttributes('heading').level):'paragraph';
    tools.querySelector('[data-font-size]').value=editor.getAttributes('textStyle').fontSize||'';
    tools.querySelector('[data-text-align]').value=editor.getAttributes(editor.isActive('heading')?'heading':'paragraph').textAlign||'left';
    tools.querySelector('.table-controls').hidden=!editor.isActive('table');
    for(const [action] of tableActions)tools.querySelector(`[data-table-action] option[value="${action}"]`).disabled=!editor.can()[action]();
  }
  function sync(){if(loading)return;format.value='richtext';source.value=JSON.stringify(editor.getJSON());onChange();update();}
  function imageControls(force=false){
    const node=editor?.state.selection.node;
    inspector.hidden=node?.type.name!=='image';if(inspector.hidden)return;
    if(!force&&inspector.contains(document.activeElement))return;
    const a=node.attrs;
    inspector.innerHTML=`<div class="image-tools"><label>${t('Size','尺寸')}<select data-image-field="size">${[['small','Small','小图'],['medium','Medium','中图'],['full','Full width','全宽']].map(([v,en,zh])=>`<option value="${v}" ${a.size===v?'selected':''}>${t(en,zh)}</option>`).join('')}</select></label><label>${t('Align','对齐')}<select data-image-field="align">${[['left','Left','左对齐'],['center','Centre','居中'],['right','Right','右对齐']].map(([v,en,zh])=>`<option value="${v}" ${a.align===v?'selected':''}>${t(en,zh)}</option>`).join('')}</select></label><div class="image-move">${[['up','Move up','上移'],['down','Move down','下移'],['remove','Remove','移除']].map(([v,en,zh])=>`<button type="button" data-image-action="${v}">${t(en,zh)}</button>`).join('')}</div></div><label>${t('Image caption','图片说明')}<input data-image-field="caption" maxlength="500" value="${esc(a.caption)}"></label><label>${t('Image description','图片描述')}<input data-image-field="alt" maxlength="500" value="${esc(a.alt)}"></label>`;
    inspector.querySelectorAll('input,select,button').forEach(el=>el.disabled=busy||locked);
  }
  async function insertFiles(files){
    if(busy||locked||mode!=='write')return;files=Array.from(files||[]);if(!files.length)return;
    if(files.length>12){onError(t('Add up to 12 images at a time.','每次最多添加 12 张图片。'));return;}
    let place={from:editor.state.selection.from,to:editor.state.selection.to};
    const selection=window.getSelection(),dom=editor.view.dom;
    if(selection?.anchorNode&&dom.contains(selection.anchorNode)&&dom.contains(selection.focusNode)){
      const a=editor.view.posAtDOM(selection.anchorNode,selection.anchorOffset),b=editor.view.posAtDOM(selection.focusNode,selection.focusOffset);place={from:Math.min(a,b),to:Math.max(a,b)};
    }
    const nodes=[],failures=[];busy=true;onBusy(true);editor.setEditable(false,false);update();
    try{
      for(let i=0;i<files.length;i++){
        status.textContent=t(`Uploading image ${i+1} of ${files.length}.`,`正在上传第 ${i+1} / ${files.length} 张图片。`);
        try{const {url}=await upload(files[i]);nodes.push({type:'image',attrs:{src:url,alt:'',caption:'',size:'full',align:'center'}});}catch(err){failures.push(err.message);}
      }
      if(nodes.length)editor.chain().setTextSelection(place).insertContent([...nodes,{type:'paragraph'}]).run();
      status.textContent=nodes.length?t(`${nodes.length} images added. Save the post to keep your changes.`,`已添加 ${nodes.length} 张图片，请保存文章。`):t('No images added.','没有添加图片。');
      if(failures.length)onError(failures.join(' '));
    }finally{busy=false;onBusy(false);editor.setEditable(!locked,false);update();fileInput.value='';if(nodes.length)editor.commands.focus();}
  }
  function load(){
    loading=true;editor?.destroy();if(mode==='source'&&format.value==='richtext')mode='write';
    editor=new Editor({element:mount,injectCSS:false,content:format.value==='richtext'?normalizeDocument(source.value):markdown(source.value),extensions:[StarterKit.configure({heading:{levels:[2,3,4]},link:{openOnClick:false,autolink:true,defaultProtocol:'https',isAllowedUri:url=>safeLink(url)!=='#'},trailingNode:false}),TableKit.configure({table:{resizable:false,allowTableNodeSelection:true}}),StyledText,Sizes,Alignment.configure({types:['heading','paragraph']}),Picture],
      editorProps:{transformPastedHTML:cleanPastedHTML,attributes:{class:'prose rich-document',role:'textbox','aria-multiline':'true','aria-label':t('Article body','文章正文'),spellcheck:'true'},handlePaste(view,event){if(event.clipboardData?.files.length){event.preventDefault();insertFiles(event.clipboardData.files);return true;}const html=event.clipboardData?.getData('text/html');if(html&&view.state.selection.$from.parent.isTextblock&&view.state.selection.$from.parent.content.size===0){event.preventDefault();editor.commands.insertContent(cleanPastedHTML(html));return true;}return false;},handleDrop(view,event){if(event.dataTransfer?.files.length){event.preventDefault();const pos=view.posAtCoords({left:event.clientX,top:event.clientY});if(pos)editor.commands.setTextSelection(pos.pos);insertFiles(event.dataTransfer.files);return true;}return false;}},
      onUpdate:sync,onSelectionUpdate(){update();imageControls();},onTransaction(){if(!loading)update();}
    });loading=false;editor.setEditable(!locked&&!busy,false);status.textContent='';show();imageControls(true);
  }
  toolbar.addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault();});
  toolbar.addEventListener('click',e=>{
    if(busy||locked)return;const b=e.target.closest('button');if(!b)return;
    if(b.dataset.editorMode){mode=b.dataset.editorMode;show();return;}
    if(b.hasAttribute('data-add-image')){fileInput.click();return;}
    if(b.hasAttribute('data-image-undo')){editor.chain().focus().undo().run();return;}
    if(b.hasAttribute('data-image-redo')){editor.chain().focus().redo().run();return;}
    const cmd=b.dataset.richCommand;if(!cmd)return;
    if(cmd==='table'){tableDialog.showModal();return;}
    if(cmd==='link'){linkDialog.querySelector('[name=url]').value=editor.getAttributes('link').href||'';linkDialog.querySelector('.dialog-error').hidden=true;linkDialog.showModal();return;}
    if(cmd==='clear')editor.chain().focus().unsetAllMarks().clearNodes().unsetTextAlign().run();
    else editor.chain().focus()[cmd]().run();update();imageControls();
  });
  tools.addEventListener('change',e=>{
    if(busy||locked)return;const el=e.target,v=el.value,c=editor.chain().focus();
    if(el.matches('[data-text-style]')){const alignment=editor.getAttributes(editor.isActive('heading')?'heading':'paragraph').textAlign||'left';if(v==='paragraph')c.setParagraph().setTextAlign(alignment).run();else c.setHeading({level:Number(v)}).setTextAlign(alignment).run();}
    if(el.matches('[data-font-size]')){if(v)c.setFontSize(v).run();else c.unsetFontSize().run();}
    if(el.matches('[data-text-align]'))c.setTextAlign(v).run();
    if(el.matches('[data-table-action]')&&v){c[v]().run();el.value='';}
    update();
  });
  fileInput.addEventListener('change',()=>insertFiles(fileInput.files));
  source.addEventListener('input',()=>{if(format.value!=='markdown')return;loading=true;editor.commands.setContent(markdown(source.value),{emitUpdate:false});loading=false;onChange();});
  inspector.addEventListener('input',e=>{const key=e.target.dataset.imageField;if(key&&!busy&&!locked)editor.commands.updateAttributes('image',{[key]:e.target.value});});
  inspector.addEventListener('click',e=>{
    const action=e.target.closest('[data-image-action]')?.dataset.imageAction;if(!action||busy||locked)return;
    if(action==='remove'){editor.chain().focus().deleteSelection().run();imageControls();return;}
    const {selection,tr}=editor.state,node=selection.node;if(node?.type.name!=='image')return;
    const index=selection.$from.index(),parent=selection.$from.parent,pos=selection.from;
    const neighbor=action==='up'?index-1:index+1;if(neighbor<0||neighbor>=parent.childCount)return;
    const target=action==='up'?pos-parent.child(neighbor).nodeSize:pos+parent.child(neighbor).nodeSize;
    tr.delete(pos,pos+node.nodeSize).insert(target,node);tr.setSelection(NodeSelection.create(tr.doc,target));editor.view.dispatch(tr);editor.commands.focus();imageControls(true);
  });
  tableDialog.addEventListener('submit',e=>{e.preventDefault();if(busy||locked)return;const f=e.target,rows=Number(f.elements.rows.value),cols=Number(f.elements.cols.value);if(rows<1||rows>20||cols<1||cols>10)return;editor.chain().focus().insertTable({rows,cols,withHeaderRow:f.elements.header.checked}).run();tableDialog.close();});
  linkDialog.addEventListener('submit',e=>{
    e.preventDefault();if(busy||locked)return;const href=safeLink(e.target.elements.url.value.trim());
    if(href==='#'){const error=linkDialog.querySelector('.dialog-error');error.textContent=t('Use an HTTP or HTTPS link.','请使用 HTTP 或 HTTPS 链接。');error.hidden=false;return;}
    const c=editor.chain().focus();if(editor.state.selection.empty&&!editor.isActive('link'))c.insertContent({type:'text',text:href,marks:[{type:'link',attrs:{href}}]}).run();else c.extendMarkRange('link').setLink({href}).run();linkDialog.close();
  });
  linkDialog.addEventListener('click',e=>{if(e.target.closest('[data-unlink]')){editor.chain().focus().extendMarkRange('link').unsetLink().run();linkDialog.close();}});
  for(const dialog of [tableDialog,linkDialog]){dialog.className='rich-dialog';dialog.addEventListener('click',e=>{if(e.target.closest('[data-cancel]'))dialog.close();});dialog.addEventListener('close',()=>editor?.commands.focus());}
  translate();load();
  return {load,translate,refresh:update,setLocked(value){locked=value;editor?.setEditable(!locked&&!busy,false);root.inert=locked||busy;update();},isBusy:()=>busy};
}
