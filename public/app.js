import { escapeHTML as esc, date, safeLink } from './format.js';
import { t, getLanguage, bindLanguageButton } from './i18n.js';
import { renderBody } from './rich-text.js';
import { renderReferences } from './references.js';
import { mountMascot } from './mascot.js';
import { xpIcon } from './xp-icons.js';
import { desktop, updateCount, openWindow } from './desktop.js';

const main = document.querySelector('#main');
let entries = [], loading = true, loadError = false, gameCleanup = null, renderId = 0;
const entryLink = entry => `/entry/${encodeURIComponent(entry.slug)}`;
const writing = () => entries.filter(e => ['article', 'fragment'].includes(e.kind));
const errorNote = () => loadError ? `<p class="notice" role="status">${t('Posts could not load. The game is still available.', '文章暂时无法加载，你仍然可以玩游戏。')} <button class="text-button" data-retry>${t('Try again', '重试')}</button></p>` : '';
const loadingNote = () => `<p role="status">${t('Loading…','正在加载…')}</p>`;
const emptyWriting = () => loading ? loadingNote() : `<div class="empty-state"><h3>${t('No posts yet.', '还没有文章。')}</h3><p>${t('New posts will appear here.', '发布后的文章会显示在这里。')}</p></div>`;
const games = () => [
  {glyph:'flight', title:'Candle Flight', url:'/play/candle-flight', excerpt:t('Fly through a year of real market prices.', '飞过一整年的真实行情 K 线。')},
  {glyph:'strata', title:'Strata', url:'/play/strata', excerpt:t('Dig for treasure in a card game against the AI.', '和 AI 对战，出牌挖宝。')},
];
const projects = () => [
  {
    title:t('Big Five Transfers','五大联赛转会观察'), url:'/football-transfers/', standalone:true, glyph:'football',
    keywords:'big five football transfers soccer 五大联赛转会观察 球员 引援 身价 工资 球队',
    excerpt:t("Transfer fees, wages and market values across Europe’s top five leagues.",
      '五大联赛的转会费、年薪和球员身价。')
  },
  ...games(), ...entries.filter(e => e.kind === 'project')
];
const rows = list => list.map(e => `<a class="file-row" href="${entryLink(e)}" data-nav>
  ${xpIcon('document')}<div><h3>${esc(e.title)}</h3>${e.excerpt && e.excerpt !== e.title ? `<p>${esc(e.excerpt)}</p>` : ''}</div>
  <time datetime="${esc(e.published_at || '')}">${esc(date(e.published_at,getLanguage()))}</time></a>`).join('');
function projectTile(e) {
  const link = e.url || entryLink(e);
  const nav = e.standalone ? '' : 'data-nav';
  return `<article class="game-tile${e.standalone ? ' report-tile' : ''}">
    <a ${nav} href="${link}" tabindex="-1" aria-hidden="true">${e.cover_url ? `<img alt="" src="${esc(safeLink(e.cover_url))}" loading="lazy">` : xpIcon(e.glyph || 'projects')}</a>
    <div class="project-copy"><h2><a ${nav} href="${link}">${esc(e.title)}</a></h2>
      <p>${esc(e.excerpt || '')}</p>
      <a class="button" ${nav} href="${link}">${e.url && !e.standalone ? t('Play','开始游戏') : t('Open','打开')}</a>
    </div></article>`;
}
function section(kind, content) {
  const home = location.pathname === '/';
  const tag = home ? 'h2' : 'h1';
  const label = kind === 'writing' ? t('Writing','文章') : t('Projects','项目');
  return `<section>${home ? '' : xpIcon(kind,'folder-mark')}<div class="section-title">
    <${tag}>${xpIcon(kind)}${label}</${tag}>
    ${home ? `<a href="/${kind}" data-nav>${t('View all','查看全部')}</a>` : ''}
    </div>${content}</section>`;
}
function directory(query = '') {
  const path = location.pathname;
  const filter = query.trim().toLowerCase();
  const match = e => !filter || [e.title,e.excerpt,e.keywords].some(s => s?.toLowerCase().includes(filter));
  let posts = path === '/projects' ? [] : writing().filter(match);
  let work = path === '/writing' ? [] : projects().filter(match);
  if (path === '/' && !filter) {
    posts = posts.slice(0, 4);
    work = work.slice(0, 3);
  }
  const count = posts.length + work.length;
  updateCount(count);
  const writingSection = posts.length ? rows(posts) : emptyWriting();
  const showPosts = posts.length || (!filter && path !== '/projects' && !loadError);
  return `${errorNote()}<div class="${path === '/' ? 'home-grid' : 'folder-view'}">
    ${showPosts ? section('writing',writingSection) : ''}
    ${work.length ? section('projects',`<div class="game-tiles">${work.map(projectTile).join('')}</div>`) : ''}
    ${filter && !count ? `<p class="empty-search">${t('No results found.', '没有找到匹配的内容。')}</p>` : ''}
  </div>`;
}
document.addEventListener('input', e => {
  if (e.target.id === 'filter') main.innerHTML = directory(e.target.value);
});
function article(slug) {
  const e = entries.find(e => e.slug === slug);
  if (!e) return loading ? loadingNote() : errorNote() || notFound();
  document.title = `${e.title} — Janus`;
  return `<article class="article"><a class="back-link" href="/${e.kind === 'project' ? 'projects' : 'writing'}" data-nav>${e.kind === 'project' ? t('All projects', '所有项目') : t('All writing', '所有文章')}</a><header><h1>${esc(e.title)}</h1>${e.excerpt ? `<p class="standfirst">${esc(e.excerpt)}</p>` : ''}<time>${esc(date(e.published_at, getLanguage()))}</time></header>${e.cover_url ? `<img class="cover" src="${esc(safeLink(e.cover_url))}" alt="">` : ''}<div class="prose">${renderBody(e.body,e.body_format)}</div>${renderReferences(e.references_text,t('References','参考资料'))}${e.demo_url ? `<p class="article-action"><a class="button primary" href="${esc(safeLink(e.demo_url))}" rel="noopener noreferrer">${t('Open project', '打开项目')}</a></p>` : ''}${e.source_url ? `<p class="article-action"><a href="${esc(safeLink(e.source_url))}" rel="noopener noreferrer">${t('View code', '查看代码')}</a></p>` : ''}</article>`;
}
function notFound() { return `<section class="empty-state"><h1>${t('Page not found.', '页面不存在。')}</h1><p><a href="/" data-nav>${t('Go home', '返回首页')}</a></p></section>`; }
async function render({focus = false, keepSearch = false} = {}) {
  const search = keepSearch && document.querySelector('#filter');
  const query = search?.value || '';
  const searching = search === document.activeElement;
  const id = ++renderId;
  gameCleanup?.(); gameCleanup = null;
  let path = location.pathname;
  const oldRoutes = {'/experiments': '/projects', '/index': '/', '/about': '/'};
  if (oldRoutes[path]) { path = oldRoutes[path]; history.replaceState({}, '', path); }
  document.body.classList.toggle('game-page', path.startsWith('/play/'));
  document.body.classList.toggle('home-page', path === '/');
  document.body.classList.toggle('reading-page', path.startsWith('/entry/'));
  document.body.classList.toggle('flight-page', path === '/play/candle-flight');
  const slug = path.startsWith('/entry/') ? decodeURIComponent(path.slice(7)) : null;
  const entry = entries.find(e => e.slug === slug);
  desktop({current:entry?.title, onProject:entry?.kind === 'project'});
  if (path === '/play/strata') {
    main.innerHTML = `<p class="loading">${t('Loading game…', '正在加载游戏…')}</p>`;
    const { mountGame } = await import('./game/ui.js');
    if (id !== renderId) return;
    gameCleanup = mountGame(main);
  } else if(path === '/play/candle-flight') {
    main.innerHTML = `<p class="loading">${t('Loading game.','正在载入游戏。')}</p>`;
    const {mountFlight}=await import('./flight/ui.js');
    if(id!==renderId)return;
    gameCleanup=mountFlight(main);
  } else main.innerHTML = ['/', '/writing', '/projects'].includes(path) ? directory(query) : slug ? article(slug) : notFound();
  const filter = document.querySelector('#filter');
  if (filter) {
    filter.value = query;
    if (searching) filter.focus({preventScroll:true});
  }
  if (focus) main.focus({preventScroll: true});
}
async function load() {
  try { const r = await fetch('/api/content', {cache: 'no-store'}); if (!r.ok) throw new Error(); entries = (await r.json()).entries; loadError = false; }
  catch { loadError = true; }
  loading = false;
  if (!location.pathname.startsWith('/play/')) await render({keepSearch:true});
}
document.addEventListener('click', event => {
  const a = event.target.closest('a[data-nav]');
  if (a && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) {
    event.preventDefault();
    openWindow();
    if (a.pathname !== location.pathname) history.pushState({}, '', a.getAttribute('href'));
    window.scrollTo({top:0,behavior:'instant'});
    render({focus:true});
  }
  if (event.target.closest('[data-retry]')) load();
});
window.addEventListener('popstate', () => { openWindow(); render({focus: true}); });
window.addEventListener('janus:language', () => { if (location.pathname.startsWith('/play/')) desktop({}); else render({keepSearch:true}); });
bindLanguageButton(); mountMascot(document.querySelector('#floating-mascot')); render(); load();
