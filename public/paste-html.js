import {fontSize,alignments} from './rich-text.js';
import {safeLink} from './format.js';
import {safeImageURL} from './images.js';
import {parseFragment,serialize} from './editor-toolkit.js';

// Translate common clipboard formatting into our small, style-free schema.
// The inert template never mounts copied scripts, styles or remote page elements.
export function cleanPastedHTML(html){
  // Parse as data first so copied inline styles never enter the live CSP context.
  const fragment=parseFragment(html);
  function inert(node){
    node.childNodes=(node.childNodes||[]).filter(child=>!['script','style','iframe','object','embed','link','meta','form','input','button','svg','math'].includes(child.tagName));
    for(const attr of node.attrs||[])if(attr.name==='style')attr.name='data-pasted-style';
    node.attrs=node.attrs?.filter(attr=>!/^on/i.test(attr.name));
    for(const child of node.childNodes)inert(child);
  }inert(fragment);
  const template=document.createElement('template');template.innerHTML=serialize(fragment);
  template.content.querySelectorAll('script,style,iframe,object,embed,link,meta,form,input,button,svg,math').forEach(el=>el.remove());
  for(const el of template.content.querySelectorAll('*')){
    const styles=Object.fromEntries((el.getAttribute('data-pasted-style')||'').split(';').map(s=>{const i=s.indexOf(':');return [s.slice(0,i).trim().toLowerCase(),s.slice(i+1).trim()];}));
    const size=fontSize(el.dataset.fontSize||styles['font-size']),align=el.dataset.align||styles['text-align'];
    const kept={};
    if(el.tagName==='A'){const href=safeLink(el.getAttribute('href'));if(href!=='#')kept.href=href;}
    if(el.tagName==='IMG'){const src=safeImageURL(el.getAttribute('src'));if(!src){el.remove();continue;}kept.src=src;kept.alt=(el.getAttribute('alt')||'').slice(0,500);}
    if(['TD','TH'].includes(el.tagName))for(const key of ['colspan','rowspan']){const n=Number(el.getAttribute(key));if(Number.isInteger(n)&&n>=1&&n<=50)kept[key]=String(n);}
    if(el.tagName==='OL'){const start=Number(el.getAttribute('start'));if(Number.isInteger(start)&&start>0&&start<=100000)kept.start=String(start);}
    if(el.tagName==='FIGURE'&&el.classList.contains('article-image'))kept.class=['article-image',...Array.from(el.classList).filter(c=>/^(?:image-(small|medium|full)|align-(left|center|right))$/.test(c))].join(' ');
    for(const attr of Array.from(el.attributes))el.removeAttribute(attr.name);
    for(const [key,value] of Object.entries(kept))el.setAttribute(key,value);
    if(alignments.includes(align)&&/^(P|H[1-6])$/.test(el.tagName))el.dataset.align=align;
    if(size){if(el.tagName==='SPAN')el.dataset.fontSize=size;else{const span=document.createElement('span');span.dataset.fontSize=size;span.append(...el.childNodes);el.append(span);}}
    const tags=[];
    if(styles['font-weight']==='bold'||Number(styles['font-weight'])>=600)tags.push('strong');
    if(styles['font-style']==='italic')tags.push('em');
    const decoration=(styles['text-decoration']||'')+' '+(styles['text-decoration-line']||'');
    if(decoration.includes('underline'))tags.push('u');if(decoration.includes('line-through'))tags.push('s');
    for(const tag of tags){const wrapper=document.createElement(tag);wrapper.append(...el.childNodes);el.append(wrapper);}
  }
  for(const el of template.content.querySelectorAll('h1,h5,h6')){const heading=document.createElement(el.tagName==='H1'?'h2':'h4');if(el.dataset.align)heading.dataset.align=el.dataset.align;heading.append(...el.childNodes);el.replaceWith(heading);}
  return template.innerHTML;
}
