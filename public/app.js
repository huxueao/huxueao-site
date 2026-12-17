import { escapeHTML as esc, date, safeLink } from './format.js';
import { t, getLanguage, languageButton, bindLanguageButton } from './i18n.js';
import { renderBody } from './rich-text.js';
import { renderReferences } from './references.js';
import { mountMascot } from './mascot.js';
import { aeroIcon } from './aero-icons.js';
import { icon as pixelIcon } from './game/icons.js';

const main = document.querySelector('#main');
let entries = [], loadError = false, gameCleanup = null, renderId = 0;
const entryLink = entry => `/entry/${encodeURIComponent(entry.slug)}`;
const writing = () => entries.filter(e => ['article', 'fragment'].includes(e.kind));
function shell() {
  document.documentElement.lang = getLanguage() === 'zh' ? 'zh-CN' : 'en';
  document.querySelector('.skip-link').textContent = t('Skip to content', '跳至正文');
  document.querySelector('#site-header').innerHTML = `<a class="brand" href="/" data-nav aria-label="${t('Janus home', 'Janus 首页')}"><span class="brand-aquarium"><img class="brand-coin" src="/assets/aero/janus-aquarium.webp" alt="${t('A silver Janus coin in a glass aquarium', '玻璃鱼缸中的 Janus 银币')}" width="112" height="112" fetchpriority="high"></span><span class="brand-name">Janus<span class="brand-address">huxueao.com</span></span></a><div class="header-right"><nav class="site-nav" aria-label="${t('Main navigation', '主导航')}"><a href="/writing" data-nav>${aeroIcon('writing')}<span>${t('Writing', '文章')}</span></a><a href="/projects" data-nav>${aeroIcon('projects')}<span>${t('Projects', '项目')}</span></a></nav>${languageButton()}</div>`;
  document.querySelector('#site-footer').innerHTML = `<a class="start-button" href="/" data-nav>${aeroIcon('home')}<span>Janus</span></a><div class="taskbar-links"><a href="/writing" data-nav>${aeroIcon('writing')}<span>${t('Writing', '文章')}</span></a><a href="/projects" data-nav>${aeroIcon('projects')}<span>${t('Projects', '项目')}</span></a></div><span class="taskbar-owner">Hu Xueao</span><a class="taskbar-login" href="/admin">${t('Sign in', '后台登录')}</a>`;
  activeNav();
}
function activeNav() {
  document.querySelectorAll('.site-nav a, .taskbar-links a').forEach(a => {
    const active = a.pathname === location.pathname || (a.pathname === '/projects' && location.pathname.startsWith('/play/'));
    if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}
const errorNote = () => loadError ? `<p class="notice" role="status">${t('Posts could not load. The game is still available.', '文章暂时无法加载，你仍然可以玩游戏。')} <button class="text-button" data-retry>${t('Try again', '重试')}</button></p>` : '';
const emptyWriting = () => `<div class="empty-state"><h3>${t('No posts yet.', '还没有文章。')}</h3><p>${t('New posts will appear here.', '发布后的文章会显示在这里。')}</p></div>`;
const rows = list => list.map(e => `<a class="entry-row" href="${entryLink(e)}" data-nav><h3>${esc(e.title)}</h3>${e.excerpt ? `<p>${esc(e.excerpt)}</p>` : ''}<time datetime="${esc(e.published_at || '')}">${esc(date(e.published_at, getLanguage()))}</time></a>`).join('');
function strataCard() {
  return `<article class="project-feature strata-project"><a class="project-art strata-card-art" href="/play/strata" data-nav aria-label="${t('Play Strata', '开始 Strata')}"><span class="strata-deck" aria-hidden="true"><span class="mini-card gold">${pixelIcon('ore')}</span><span class="mini-card fossil">${pixelIcon('fossil')}</span><span class="mini-card gem">${pixelIcon('gem')}</span></span><span class="art-label">STRATA</span></a><div class="project-copy"><span class="eyebrow">${t('Card game', '卡牌游戏')}</span><h2><a href="/play/strata" data-nav>Strata</a></h2><p>${t('Dig for treasure. Build your crew. Play against the AI.', '挖掘宝藏，组建队伍，与 AI 对战。')}</p><a class="button primary" href="/play/strata" data-nav>${aeroIcon('play')}${t('Play', '开始游戏')}</a></div></article>`;
}
function flightCard() {
  return `<article class="project-feature flight-project"><a class="project-art flight-card-art" href="/play/candle-flight" data-nav aria-label="${t('Play Candle Flight','玩 K 线飞行')}"><span class="flight-card-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span><span class="pilot-window pilot-NVDA"><img src="/assets/aero/flight-pilots.webp" alt="" width="400" height="400"></span><span class="flight-card-title">CANDLE<br>FLIGHT</span></a><div class="project-copy"><span class="eyebrow">${t('Arcade game','街机游戏')}</span><h2><a href="/play/candle-flight" data-nav>Candle Flight</a></h2><p>${t('Pick your pilot. Fly through real market candles.','选择角色，飞过真实行情的 K 线。')}</p><a class="button primary" href="/play/candle-flight" data-nav>${aeroIcon('play')}${t('Play','开始游戏')}</a></div></article>`;
}
function home() {
  return `${errorNote()}<div class="home-grid"><section class="desktop-window projects-window"><div class="section-title window-title"><h2>${aeroIcon('projects')}${t('Projects', '项目')}</h2><a href="/projects" data-nav>${t('View all', '查看全部')}</a></div><div class="window-toolbar">${t('Games and things I build.', '我制作的游戏与小作品。')}</div><div class="window-content">${flightCard()}<div class="home-flight">${strataCard()}</div></div><div class="window-status">${t('2 games · Play in your browser', '2 款游戏 · 在浏览器中游玩')}</div></section><section class="desktop-window home-writing"><div class="section-title window-title"><h2>${aeroIcon('writing')}${t('Writing', '文章')}</h2><a href="/writing" data-nav>${t('View all', '查看全部')}</a></div><div class="window-toolbar">${t('Articles and notes.', '文章与笔记。')}</div><div class="writing-content">${writing().length ? rows(writing().slice(0, 4)) : `<div class="empty-state">${aeroIcon('writing')}<h3>${t('No posts yet.', '暂时还没有文章。')}</h3><p>${t('New posts will appear here.', '新文章会出现在这里。')}</p></div>`}</div><a class="window-status window-status-link" href="/writing" data-nav>${t('Open Writing', '打开文章列表')}</a></section></div>`;
}
function listing() {
  return `<header class="page-heading"><h1>${t('Writing', '文章')}</h1><p>${t('Articles and notes.', '文章与随笔。')}</p></header>${errorNote()}<section class="listing desktop-window">${writing().length ? rows(writing()) : emptyWriting()}</section>`;
}
function projects() {
  return `<header class="page-heading"><h1>${t('Projects', '项目')}</h1><p>${t('Games and things I build.', '我做的游戏和小工具。')}</p></header>${errorNote()}<div class="project-grid">${flightCard()}${strataCard()}${entries.filter(e => e.kind === 'project').map(e => `<article class="project-feature">${e.cover_url ? `<a class="project-art" href="${entryLink(e)}" data-nav><img src="${esc(safeLink(e.cover_url))}" alt="${esc(e.title)}" loading="lazy"></a>` : ''}<div class="project-copy"><h2>${esc(e.title)}</h2><p>${esc(e.excerpt)}</p><a class="button" href="${entryLink(e)}" data-nav>${t('Open project', '打开项目')}</a></div></article>`).join('')}</div>`;
}
function article(slug) {
  const e = entries.find(e => e.slug === slug);
  if (!e) return notFound();
  document.title = `${e.title} — Janus`;
  return `<article class="article"><a class="back-link" href="/${e.kind === 'project' ? 'projects' : 'writing'}" data-nav>${e.kind === 'project' ? t('All projects', '所有项目') : t('All writing', '所有文章')}</a><header><h1>${esc(e.title)}</h1>${e.excerpt ? `<p class="standfirst">${esc(e.excerpt)}</p>` : ''}<time>${esc(date(e.published_at, getLanguage()))}</time></header>${e.cover_url ? `<img class="cover" src="${esc(safeLink(e.cover_url))}" alt="">` : ''}<div class="prose">${renderBody(e.body,e.body_format)}</div>${renderReferences(e.references_text,t('References','参考资料'))}${e.demo_url ? `<p class="article-action"><a class="button primary" href="${esc(safeLink(e.demo_url))}" rel="noopener noreferrer">${t('Open project', '打开项目')}</a></p>` : ''}${e.source_url ? `<p class="article-action"><a href="${esc(safeLink(e.source_url))}" rel="noopener noreferrer">${t('View code', '查看代码')}</a></p>` : ''}</article>`;
}
function notFound() { return `<section class="empty-state"><h1>${t('Page not found.', '页面不存在。')}</h1><p><a href="/" data-nav>${t('Go home', '返回首页')}</a></p></section>`; }
async function render({focus = false} = {}) {
  const id = ++renderId;
  gameCleanup?.(); gameCleanup = null;
  let path = location.pathname;
  const oldRoutes = {'/experiments': '/projects', '/index': '/', '/about': '/'};
  if (oldRoutes[path]) { path = oldRoutes[path]; history.replaceState({}, '', path); }
  document.body.classList.toggle('game-page', path.startsWith('/play/'));
  document.body.classList.toggle('home-page', path === '/');
  document.body.classList.toggle('reading-page', path.startsWith('/entry/'));
  document.body.classList.toggle('flight-page', path === '/play/candle-flight');
  document.title = path === '/play/strata' ? 'Strata - Janus' : path === '/play/candle-flight' ? 'Candle Flight - Janus' : 'Janus - Hu Xueao';
  activeNav();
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
  } else main.innerHTML = path === '/' ? home() : path === '/writing' ? listing() : path === '/projects' ? projects() : path.startsWith('/entry/') ? article(decodeURIComponent(path.slice(7))) : notFound();
  if (focus) main.focus({preventScroll: true});
}
async function load() {
  try { const r = await fetch('/api/content', {cache: 'no-store'}); if (!r.ok) throw new Error(); entries = (await r.json()).entries; loadError = false; }
  catch { loadError = true; }
  if (!location.pathname.startsWith('/play/')) await render();
}
document.addEventListener('click', event => {
  const a = event.target.closest('a[data-nav]');
  if (a && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) {
    event.preventDefault(); history.pushState({}, '', a.getAttribute('href')); window.scrollTo(0, 0); render({focus: true});
  }
  if (event.target.closest('[data-retry]')) load();
});
window.addEventListener('popstate', () => render({focus: true}));
window.addEventListener('janus:language', () => { shell(); if (!location.pathname.startsWith('/play/')) render(); });
bindLanguageButton(); shell(); mountMascot(document.querySelector('#floating-mascot')); render(); load();
