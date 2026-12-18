import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { cp,mkdir,readFile,readdir,writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { buildEditor } from './build-editor.mjs';
await mkdir('dist',{recursive:true});
await cp('public','dist',{recursive:true});
await buildEditor('dist/editor-toolkit.js');

// Keep relative module imports together so a cached dependency cannot mix two UI releases.
// Only static JS and CSS go here. HTML and authenticated routes still go through the Worker.
// The football report is self-contained. Its data must not be duplicated inside the Janus UI bundle.
const files = (await readdir('public',{recursive:true})).filter(name =>
  /\.(js|css)$/.test(name) && !name.startsWith(join('football-transfers','/'))
);
files.push('editor-toolkit.js');
const digest = createHash('sha256');
for (const file of files.sort()) {
  digest.update(file.replaceAll('\\','/')).update('\0').update(await readFile(join('dist',file)));
}
const ui = 'ui-' + digest.digest('hex').slice(0,16);
for (const file of files) {
  const target = join('dist',ui,file);
  await mkdir(dirname(target),{recursive:true});
  await cp(join('dist',file),target);
}
for (const file of ['dist/index.html','dist/admin.html']) {
  const html = await readFile(file,'utf8');
  await writeFile(file,html.replace(/(href|src)="\/(?!\/)([^"]+\.(?:css|js))"/g, `$1="/${ui}/$2"`));
}

await build({entryPoints:['worker/index.js'],outfile:'dist/_worker.js',bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true});
await writeFile('dist/_routes.json',JSON.stringify({version:1,include:['/*'],exclude:[]},null,2));
console.log('Cloudflare Pages output is ready in dist/. Configure the DB binding and Access variables before publishing.');
