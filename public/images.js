// Images remain readable Markdown. The optional suffix stores presentation only.
export const imagePattern=()=>/!\[((?:\\.|[^\]\\\n])*)\]\((<[^>\n]+>|[^\s)]+)(?:\s+"((?:\\.|[^"\\\n])*)")?\)(?:\{size=(small|medium|full) align=(left|center|right)\})?/g;
const unescape=s=>(s||'').replace(/\\([\\\[\]"])/g,'$1');
const escape=s=>String(s||'').replace(/[\r\n]+/g,' ').replace(/[\\\[\]"]/g,'\\$&');
export function safeImageURL(value){
  if(typeof value!=='string'||value.length>2048||/[\s<>"'\\]/.test(value))return '';
  if(/^\/(?!\/)[a-zA-Z0-9_./%?=&+#-]+$/.test(value))return value;
  try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}
}
export function imageFromMatch(m){return {alt:unescape(m[1]),url:safeImageURL(m[2].replace(/^<|>$/g,'')),caption:unescape(m[3]),size:m[4]||'full',align:m[5]||'center'};}
export function parseImage(line){const m=imagePattern().exec(line.trim());return m&&m.index===0&&m[0].length===line.trim().length?imageFromMatch(m):null;}
export function imageMarkdown(image){
  const url=safeImageURL(image.url);if(!url)throw Error('Use a local image or an HTTPS image URL.');
  const size=['small','medium','full'].includes(image.size)?image.size:'full',align=['left','center','right'].includes(image.align)?image.align:'center';
  return `![${escape(image.alt)}](<${url}>${image.caption?` "${escape(image.caption)}"`:''}){size=${size} align=${align}}`;
}
export function splitImageBlocks(source){
  const blocks=[];let offset=0,last=0,fence=false;
  for(const line of source.split('\n')){
    if(line.startsWith('```'))fence=!fence;
    const image=!fence?parseImage(line):null;
    if(image?.url){blocks.push({type:'text',text:source.slice(last,offset)});blocks.push({type:'image',text:line,image});last=offset+line.length;}
    offset+=line.length+1;
  }
  blocks.push({type:'text',text:source.slice(last)});return blocks;
}
