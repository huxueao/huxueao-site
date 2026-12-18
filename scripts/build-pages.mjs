import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { cp,mkdir,readFile,readdir,writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { buildEditor } from './build-editor.mjs';
await mkdir('dist',{recursive:true});
await cp('public','dist',{recursive:true});
await buildEditor('dist/editor-toolkit.js');

// Keep the directory structure so relative imports use the same release as their entry point.
// Version only JS and CSS. The Worker still handles HTML and authenticated routes.
async function versionAssets(prefix, files) {
  const digest = createHash('sha256');
  for (const file of files.sort()) {
    digest.update(file).update('\0').update(await readFile(join('dist',file)));
  }
  const version = prefix + '-' + digest.digest('hex').slice(0,16);
  for (const file of files) {
    const target = join('dist',version,file);
    await mkdir(dirname(target),{recursive:true});
    await cp(join('dist',file),target);
  }
  return version;
}
const report = 'football-transfers/';
const files = (await readdir('public',{recursive:true}))
  .filter(name => /\.(js|css)$/.test(name))
  .map(name => name.replaceAll('\\','/'));
const ui = await versionAssets('ui', [...files.filter(name => !name.startsWith(report)), 'editor-toolkit.js']);
for (const file of ['dist/index.html','dist/admin.html']) {
  const html = await readFile(file,'utf8');
  await writeFile(file,html.replace(/(href|src)="\/(?!\/)([^"]+\.(?:css|js))"/g, `$1="/${ui}/$2"`));
}

// The report also imports ../i18n.js. Include it in the report fingerprint and directory.
const reportVersion = await versionAssets('report', [...files.filter(name => name.startsWith(report)), 'i18n.js']);
for (const name of ['index.html','players.html']) {
  const file = join('dist',report,name);
  const html = await readFile(file,'utf8');
  await writeFile(file,html.replace(/(href|src)="\.\/([^"]+\.(?:css|js))"/g, `$1="/${reportVersion}/${report}$2"`));
}

await build({entryPoints:['worker/index.js'],outfile:'dist/_worker.js',bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true});
await writeFile('dist/_routes.json',JSON.stringify({version:1,include:['/*'],exclude:[]},null,2));
console.log('Cloudflare Pages output is ready in dist/. Configure the DB binding and Access variables before publishing.');
