import {build} from 'esbuild';
export async function buildEditor(outfile){
  await build({entryPoints:['editor/toolkit.js'],outfile,bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true,legalComments:'eof'});
}
