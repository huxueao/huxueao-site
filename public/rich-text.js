import {escapeHTML as esc, markdown, safeLink} from './format.js';
import {safeImageURL} from './images.js';

export const fontSizes=[14,16,18,20,24,28,32,40,48];
export const alignments=['left','center','right','justify'];
export function fontSize(value){
  const match=String(value||'').match(/^(\d+(?:\.\d+)?)(px|pt)$/);
  if(!match)return null;
  const px=Number(match[1])*(match[2]==='pt'?4/3:1);
  return fontSizes.reduce((a,b)=>Math.abs(a-px)<=Math.abs(b-px)?a:b)+'px';
}
const blockTypes=['paragraph','heading','blockquote','bulletList','orderedList','codeBlock','horizontalRule','image','table'];
const children={doc:blockTypes,paragraph:['text','hardBreak'],heading:['text','hardBreak'],blockquote:blockTypes,bulletList:['listItem'],orderedList:['listItem'],listItem:blockTypes,codeBlock:['text'],table:['tableRow'],tableRow:['tableCell','tableHeader'],tableCell:blockTypes,tableHeader:blockTypes};
const fail=()=>{throw Error('This article has invalid formatting. Please reload the editor.');};
export function normalizeDocument(input){
  const doc=typeof input==='string'?JSON.parse(input):input;let count=0;
  function visit(n,depth=0){
    if(!n||typeof n!=='object'||++count>10000||depth>32||(!children[n.type]&&!['text','hardBreak','horizontalRule','image'].includes(n.type)))fail();
    const out={type:n.type},a=n.attrs||{},attrs={};
    if(n.type==='text'){
      if(typeof n.text!=='string'||!n.text)fail();out.text=n.text;
    }
    if(['paragraph','heading'].includes(n.type)&&a.textAlign!=null){if(!alignments.includes(a.textAlign))fail();attrs.textAlign=a.textAlign;}
    if(n.type==='heading'){if(![2,3,4].includes(a.level))fail();attrs.level=a.level;}
    if(n.type==='orderedList'){attrs.start=Number.isInteger(a.start)&&a.start>0&&a.start<=100000?a.start:1;}
    if(n.type==='image'){
      const src=safeImageURL(a.src);if(!src)fail();
      Object.assign(attrs,{src,alt:String(a.alt||'').slice(0,500),caption:String(a.caption||'').slice(0,500),size:['small','medium','full'].includes(a.size)?a.size:'full',align:['left','center','right'].includes(a.align)?a.align:'center'});
    }
    if(['tableCell','tableHeader'].includes(n.type)){
      for(const key of ['colspan','rowspan']){const v=a[key]??1;if(!Number.isInteger(v)||v<1||v>50)fail();attrs[key]=v;}
    }
    if(Object.keys(attrs).length)out.attrs=attrs;
    if(n.marks!==undefined){
      if(!Array.isArray(n.marks)||n.marks.length>8||!['text','hardBreak'].includes(n.type))fail();
      out.marks=n.marks.map(m=>{
        if(['bold','italic','underline','strike','code'].includes(m?.type))return {type:m.type};
        if(m?.type==='link'){const href=safeLink(m.attrs?.href);if(href==='#')fail();return {type:'link',attrs:{href}};}
        if(m?.type==='textStyle'){const size=fontSize(m.attrs?.fontSize);return {type:'textStyle',...(size?{attrs:{fontSize:size}}:{})};}
        fail();
      });
    }
    if(children[n.type]){
      const content=n.content||[];if(!Array.isArray(content)||content.some(c=>!children[n.type].includes(c?.type)))fail();
      if(!['paragraph','heading','codeBlock'].includes(n.type)&&!content.length)fail();
      if(n.type==='listItem'&&content[0]?.type!=='paragraph')fail();
      out.content=content.map(c=>visit(c,depth+1));
    }else if(n.content?.length)fail();
    return out;
  }
  if(doc?.type!=='doc')fail();return visit(doc);
}
export function renderRichText(source){
  const doc=normalizeDocument(source);
  function render(n){
    const a=n.attrs||{},inner=(n.content||[]).map(render).join(''),align=a.textAlign?` class="text-align-${a.textAlign}"`:'';
    if(n.type==='text'){
      let html=esc(n.text);
      for(const m of n.marks||[]){const tag={bold:'strong',italic:'em',underline:'u',strike:'s',code:'code'}[m.type];
        if(tag)html=`<${tag}>${html}</${tag}>`;
        else if(m.type==='link')html=`<a href="${esc(m.attrs.href)}" rel="noopener noreferrer">${html}</a>`;
        else if(m.attrs?.fontSize)html=`<span class="text-size-${parseInt(m.attrs.fontSize)}">${html}</span>`;
      }return html;
    }
    switch(n.type){
      case 'doc':return inner;
      case 'paragraph':return `<p${align}>${inner||'<br>'}</p>`;
      case 'heading':return `<h${a.level}${align}>${inner}</h${a.level}>`;
      case 'hardBreak':return '<br>';
      case 'horizontalRule':return '<hr>';
      case 'blockquote':return `<blockquote>${inner}</blockquote>`;
      case 'bulletList':return `<ul>${inner}</ul>`;
      case 'orderedList':return `<ol start="${a.start}">${inner}</ol>`;
      case 'listItem':return `<li>${inner}</li>`;
      case 'codeBlock':return `<pre><code>${inner}</code></pre>`;
      case 'image':return `<figure class="article-image image-${a.size} align-${a.align}"><img src="${esc(a.src)}" alt="${esc(a.alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">${a.caption?`<figcaption>${esc(a.caption)}</figcaption>`:''}</figure>`;
      case 'table':return `<div class="table-scroll" tabindex="0" role="region" aria-label="Table"><table><tbody>${inner}</tbody></table></div>`;
      case 'tableRow':return `<tr>${inner}</tr>`;
      case 'tableCell':case 'tableHeader':{const tag=n.type==='tableHeader'?'th':'td';return `<${tag} colspan="${a.colspan}" rowspan="${a.rowspan}">${inner}</${tag}>`;}
      default:return '';
    }
  }return render(doc);
}
export function renderBody(body='',format='markdown'){
  if(format!=='richtext')return markdown(body);
  try{return renderRichText(body);}catch{return '<p>This article could not be displayed.</p>';}
}
