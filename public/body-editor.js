import {escapeHTML as esc,markdown} from './format.js';
import {imageMarkdown,splitImageBlocks} from './images.js';
import {t} from './i18n.js';

export function createBodyEditor({source,root,preview,toolbar,upload,onChange,onBusy,onError,renderPreview=markdown}){
  let blocks=[],selection={start:0,end:0},mode='write',busy=false,history=[''],cursor=0,lastTyping=0;
  const fileInput=toolbar.querySelector('[data-body-files]'),status=toolbar.querySelector('[data-image-status]');
  const textLabels=()=>[t('Article body','文章正文'),t('Continue writing…','继续写正文……')];
  const offset=i=>blocks.slice(0,i).reduce((n,b)=>n+b.text.length,0);
  function changed(typing=false){
    if(source.value!==history[cursor]){
      history=history.slice(0,cursor+1);const now=performance.now();
      if(typing&&lastTyping&&now-lastTyping<500&&cursor>0)history[cursor]=source.value;
      else{history.push(source.value);if(history.length>80)history.shift();cursor=history.length-1;}
      lastTyping=typing?now:0;onChange();
    }
    updateButtons();
  }
  function fit(el){el.style.height='auto';el.style.height=Math.max(90,el.scrollHeight+2)+'px';}
  function remember(el){if(el===source)selection={start:el.selectionStart,end:el.selectionEnd};else if(el?.matches('[data-body-text]')){const start=offset(Number(el.dataset.bodyText));selection={start:start+el.selectionStart,end:start+el.selectionEnd};}}
  function updateButtons(){
    toolbar.querySelectorAll('[data-editor-mode]').forEach(b=>{b.setAttribute('aria-pressed',String(mode===b.dataset.editorMode));b.disabled=busy;});
    toolbar.querySelector('[data-image-undo]').disabled=busy||cursor===0;toolbar.querySelector('[data-image-redo]').disabled=busy||cursor===history.length-1;
    toolbar.querySelector('[data-add-image]').disabled=busy||mode==='preview';fileInput.disabled=busy;
  }
  function show(){
    root.hidden=mode!=='write';source.hidden=mode!=='source';preview.hidden=mode!=='preview';
    if(mode==='preview')preview.innerHTML=renderPreview(source.value);
    if(mode==='write')root.querySelectorAll('[data-body-text]').forEach(fit);
    updateButtons();
  }
  function imageCard(b,i){const a=b.image;return `<div class="editor-image" data-image-index="${i}">
    <figure class="article-image image-${a.size} align-${a.align}"><img src="${esc(a.url)}" alt="${esc(a.alt)}" referrerpolicy="no-referrer"><p class="image-load-error" hidden>${t('Image unavailable. Upload it again or remove it.','图片无法显示，请重新上传或移除。')}</p></figure>
    <div class="image-tools"><label>${t('Size','大小')}<select data-image-field="size"><option value="small" ${a.size==='small'?'selected':''}>${t('Small','小图')}</option><option value="medium" ${a.size==='medium'?'selected':''}>${t('Medium','中图')}</option><option value="full" ${a.size==='full'?'selected':''}>${t('Full width','全宽')}</option></select></label>
    <label>${t('Align','对齐')}<select data-image-field="align">${[['left','Left','左对齐'],['center','Centre','居中'],['right','Right','右对齐']].map(([v,en,zh])=>`<option value="${v}" ${a.align===v?'selected':''}>${t(en,zh)}</option>`).join('')}</select></label>
    <div class="image-move"><button type="button" data-image-action="up" ${i<=1&&!blocks[0].text.trim()?'disabled':''}>${t('Move up','上移')}</button><button type="button" data-image-action="down" ${i>=blocks.length-2&&!blocks.at(-1).text.trim()?'disabled':''}>${t('Move down','下移')}</button><button type="button" data-image-action="remove">${t('Remove','移除')}</button></div></div>
    <label class="image-caption-label"><span class="sr-only">${t('Image caption','图片说明')}</span><input data-image-field="caption" maxlength="500" value="${esc(a.caption)}" placeholder="${t('Add a caption (optional)','添加图片说明（可选）')}"></label>
    <details class="image-alt"><summary>${t('Image description for screen readers','供屏幕阅读器使用的图片描述')}</summary><label><span class="sr-only">${t('Image description','图片描述')}</span><input data-image-field="alt" maxlength="500" value="${esc(a.alt)}"></label></details></div>`;}
  function render(){
    blocks=splitImageBlocks(source.value);let count=0;
    root.innerHTML=blocks.map((b,i)=>`<div class="image-drop-slot" data-drop-block="${i}" aria-hidden="true">${t('Drop image here','将图片拖到这里')}</div>`+(b.type==='image'?imageCard(b,i):`<textarea data-body-text="${i}" aria-label="${count++===0?textLabels()[0]:t('Body text','正文文本')}" placeholder="${textLabels()[1]}" spellcheck="true"></textarea>`)).join('')+`<div class="image-drop-slot" data-drop-block="${blocks.length}" aria-hidden="true">${t('Drop image here','将图片拖到这里')}</div>`;
    for(const el of root.querySelectorAll('[data-body-text]'))el.value=blocks[Number(el.dataset.bodyText)].text;
    for(const img of root.querySelectorAll('.editor-image img'))img.addEventListener('error',()=>{img.hidden=true;img.parentElement.querySelector('.image-load-error').hidden=false;});
    root.inert=busy;show();
  }
  function focusAt(position){
    selection={start:position,end:position};if(mode==='source'){source.focus();source.setSelectionRange(position,position);return;}
    const index=blocks.findIndex((b,i)=>b.type==='text'&&position>=offset(i)&&position<=offset(i)+b.text.length);
    const el=index>=0?root.querySelector(`[data-body-text="${index}"]`):root.querySelector('[data-body-text]');
    if(el){el.focus();const p=index>=0?Math.min(el.value.length,position-offset(index)):0;el.setSelectionRange(p,p);}
  }
  function insert(markup,start,end){
    const before=source.value.slice(0,start),after=source.value.slice(end),prefix=before&&!before.endsWith('\n\n')?'\n\n':'',suffix=after.startsWith('\n\n')?'':'\n\n';
    source.value=before+prefix+markup+suffix+after;changed();render();focusAt((before+prefix+markup+suffix).length);
  }
  async function insertFiles(files){
    if(busy||mode==='preview')return;files=Array.from(files||[]);if(!files.length)return;
    if(files.length>12){onError(t('Add up to 12 images at a time.','每次最多添加 12 张图片。'));return;}
    const place={...selection},uploaded=[],failures=[];busy=true;root.inert=true;onBusy(true);updateButtons();
    try{
      for(let i=0;i<files.length;i++){
        status.textContent=t(`Uploading image ${i+1} of ${files.length}…`,`正在上传第 ${i+1} / ${files.length} 张图片……`);
        try{const {url}=await upload(files[i]);uploaded.push(imageMarkdown({url,alt:'',caption:'',size:'full',align:'center'}));}catch(err){failures.push(err.message);}
      }
      if(uploaded.length)insert(uploaded.join('\n\n'),place.start,place.end);
      status.textContent=uploaded.length?t(`${uploaded.length} image${uploaded.length===1?'':'s'} added. Save the post to keep your changes.`,`已添加 ${uploaded.length} 张图片，请保存文章。`):t('No images added.','没有添加图片。');
      if(failures.length)onError(failures.join(' '));
    }finally{busy=false;root.inert=false;onBusy(false);updateButtons();fileInput.value='';if(uploaded.length)focusAt(selection.start);}
  }
  function syncText(e){const el=e.target;
    if(el.matches('[data-body-text]')){blocks[Number(el.dataset.bodyText)].text=el.value;source.value=blocks.map(b=>b.text).join('');remember(el);fit(el);changed(true);}
    if(el.matches('[data-image-field]')){const card=el.closest('[data-image-index]'),b=blocks[Number(card.dataset.imageIndex)];b.image[el.dataset.imageField]=el.value;b.text=imageMarkdown(b.image);source.value=blocks.map(b=>b.text).join('');card.querySelector('figure').className=`article-image image-${b.image.size} align-${b.image.align}`;card.querySelector('img').alt=b.image.alt;changed(true);}
  }
  function rearrange(e){const button=e.target.closest('[data-image-action]');if(!button||busy)return;
    const i=Number(button.closest('[data-image-index]').dataset.imageIndex),action=button.dataset.imageAction;
    if(action==='remove')blocks.splice(i,1);
    else{const direction=action==='up'?-1:1;let target=i+direction;while(target>=0&&target<blocks.length&&blocks[target].type==='text'&&!blocks[target].text.trim())target+=direction;if(target<0||target>=blocks.length)return;[blocks[i],blocks[target]]=[blocks[target],blocks[i]];}
    // Re-establish blank-line boundaries after moving a figure between text blocks.
    source.value=blocks.reduce((s,b,i)=>s+(b.type==='image'&&s&&!s.endsWith('\n\n')?'\n\n':'')+b.text+(b.type==='image'&&i<blocks.length-1&&!blocks[i+1].text.startsWith('\n\n')?'\n\n':''),'');
    changed();render();focusAt(Math.min(selection.start,source.value.length));
  }
  function undo(delta){if(busy||cursor+delta<0||cursor+delta>=history.length)return;cursor+=delta;source.value=history[cursor];lastTyping=0;render();onChange();focusAt(Math.min(selection.start,source.value.length));}
  toolbar.addEventListener('click',e=>{
    if(busy)return;const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-add-image'))fileInput.click();
    if(b.dataset.editorMode){mode=b.dataset.editorMode;render();}
    if(b.hasAttribute('data-image-undo'))undo(-1);if(b.hasAttribute('data-image-redo'))undo(1);
  });
  toolbar.addEventListener('pointerdown',()=>remember(document.activeElement));
  fileInput.addEventListener('change',()=>{remember(document.activeElement);insertFiles(fileInput.files);});
  root.addEventListener('input',syncText);root.addEventListener('click',rearrange);
  for(const target of [root,source]){
    for(const event of ['select','keyup','click','focusin','focusout'])target.addEventListener(event,e=>remember(e.target),true);
    target.addEventListener('paste',e=>{if(busy||mode==='preview'||e.target.matches('[data-image-field]'))return;const files=Array.from(e.clipboardData?.files||[]);if(files.length){e.preventDefault();remember(e.target);insertFiles(files);}});
    target.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.code==='KeyZ'&&!e.isComposing){e.preventDefault();undo(e.shiftKey?1:-1);}});
    target.addEventListener('dragover',e=>{if(busy||!Array.from(e.dataTransfer?.types||[]).includes('Files'))return;e.preventDefault();root.classList.add('is-file-drag');e.dataTransfer.dropEffect='copy';});
    target.addEventListener('dragleave',e=>{if(!target.contains(e.relatedTarget))root.classList.remove('is-file-drag');});
    target.addEventListener('drop',e=>{root.classList.remove('is-file-drag');if(!e.dataTransfer?.files.length)return;e.preventDefault();const slot=e.target.closest('[data-drop-block]');if(slot){const position=offset(Number(slot.dataset.dropBlock));selection={start:position,end:position};}else remember(e.target);insertFiles(e.dataTransfer.files);});
  }
  source.addEventListener('input',()=>{remember(source);changed(true);});
  const resize=new ResizeObserver(()=>{if(mode==='write')root.querySelectorAll('[data-body-text]').forEach(fit);});resize.observe(root);
  return {
    load(){history=[source.value];cursor=0;lastTyping=0;selection={start:source.value.length,end:source.value.length};status.textContent='';render();},
    translate(){render();},
    refresh(){render();},
    isBusy:()=>busy,
  };
}
