import { t, getLanguage, languageButton } from './i18n.js';
import { escapeHTML as esc } from './format.js';
import { xpIcon as icon } from './xp-icons.js';

const frame = document.querySelector('#explorer');
const footer = document.querySelector('#site-footer');
const titlebar = document.querySelector('#site-header');
const shortcuts = document.querySelector('#shortcuts');
const places = document.querySelector('#places');
const logo = '/assets/aero/janus-bowl.webp';
let drag, hiddenScroll = 0;

const launcher = (path, glyph, label) => `<a data-nav href="${path}">${icon(glyph)}<span>${label}</span></a>`;
const control = (action, label) => `<button class="win-${action}" data-window="${action}" aria-label="${label}" title="${label}"></button>`;
function clock() {
  const time = footer.querySelector('time');
  if (time) time.textContent = new Date().toTimeString().slice(0, 5);
}
setInterval(clock, 15000);
const compact = matchMedia('(max-width:759px)');
compact.addEventListener('change', () => {
  const pane = places.querySelector('details');
  if (pane && compact.matches) pane.open = true;
});

export function desktop({current, onProject, count}) {
  const path = location.pathname;
  const game = path.startsWith('/play/');
  const reading = path.startsWith('/entry/');
  const inProjects = game || path === '/projects' || onProject;
  const label = t('Writing', '文章'), projects = t('Projects', '项目');
  const folder = inProjects ? projects : label;
  const folderPath = inProjects ? '/projects' : '/writing';
  const title = game ? (path === '/play/strata' ? 'Strata' : 'Candle Flight') :
    reading ? esc(current || 'Janus') : path === '/' ? 'Janus' : folder;
  const glyph = game ? (path === '/play/strata' ? 'strata' : 'flight') :
    reading ? 'document' : path === '/' ? 'home' : inProjects ? 'projects' : 'writing';
  const home = launcher('/', 'home', 'Janus');
  const folders = launcher('/writing', 'writing', label) + launcher('/projects', 'projects', projects);
  const games = launcher('/play/candle-flight', 'flight', 'Candle Flight') + launcher('/play/strata', 'strata', 'Strata');
  const brand = `<a class="brand" href="/" data-nav aria-label="${t('Janus home', 'Janus 首页')}">
    <img class="brand-coin" src="${logo}" alt="" width="112" height="112" fetchpriority="high">
    <span class="brand-name">Janus</span></a>`;
  const nav = `<nav class="site-nav" aria-label="${t('Main navigation','主导航')}">${folders}</nav>`;

  document.documentElement.lang = getLanguage() === 'zh' ? 'zh-CN' : 'en';
  document.querySelector('.skip-link').textContent = t('Skip to content', '跳至正文');
  document.title = current ? current + ' — Janus' : path === '/' ? 'Janus - Hu Xueao' :
    (game ? title : folder) + ' - Janus';
  if (game) {
    frame.classList.remove('maximized');
    resetPosition();
    titlebar.innerHTML = brand + nav + languageButton();
    places.replaceChildren();
    shortcuts.replaceChildren();
    footer.replaceChildren();
    document.querySelector('#status-bar').replaceChildren();
  } else {
    shortcuts.setAttribute('aria-label', t('Desktop shortcuts', '桌面快捷方式'));
    shortcuts.innerHTML = home + games;
    titlebar.innerHTML = `<div class="xp-title">
      ${icon(glyph)}<span>${title}${path === '/' ? '' : ' – Janus'}</span>
      <div class="win-buttons">${control('min',t('Minimize','最小化'))}${control('max',t('Maximize','最大化'))}${control('close',t('Close','关闭'))}</div>
    </div>
    <div class="xp-tools">
      <a class="up-folder" ${path === '/' ? 'aria-disabled="true"' : `data-nav href="${reading ? folderPath : '/'}"`} aria-label="${t('Back','返回')}">${icon('back')}<span>${t('Back','返回')}</span></a>
      <div class="xp-address">${icon('globe')}<a data-nav href="/">huxueao.com</a>${path !== '/' ? `<b>/</b><a data-nav href="${folderPath}">${folder}</a>` : ''}
      ${reading ? `<b>/</b><span>${title}</span>` : ''}</div>
      ${reading ? nav : `<label class="xp-search"><input type="search" id="filter" placeholder="${t('Search', '搜索')}" aria-label="${t('Search this folder','搜索当前文件夹')}"></label>`}
    </div>`;
    updateMaxLabel();
    places.innerHTML = reading ? '' : `${brand}<details class="folder-pane" open><summary>${t('Folders','文件夹')}</summary>${nav}</details>`;
    document.querySelector('#status-bar').innerHTML = `<span role="status" id="item-count"></span><span>${icon('globe')}huxueao.com</span>`;
    updateCount(count);
    footer.innerHTML = `<button id="start" aria-expanded="false" aria-controls="start-menu"><img src="${logo}" alt="">${t('start','开始')}</button>
      <nav id="start-menu" aria-label="${t('Start menu','开始菜单')}" hidden>
        <div><img src="${logo}" alt="">Janus</div>
        <section>${home}${folders}<hr>${games}</section>
        <a class="admin-link" href="/admin">${t('Sign in','后台登录')}</a>
      </nav>
      <button id="task" aria-controls="explorer" aria-expanded="${!frame.hidden}" ${document.body.classList.contains('closed') ? 'hidden' : ''}>${icon(glyph)}<span>${title}</span></button>
      <div class="xp-tray">${languageButton()}<time></time></div>`;
    clock();
  }
  document.querySelectorAll('.site-nav a').forEach(a => {
    if (path !== '/' && a.pathname === folderPath) a.setAttribute('aria-current', 'page');
  });
}

export function updateCount(count) {
  const node = document.querySelector('#item-count');
  if (node) node.textContent = count == null ? 'Janus' : t(`${count} item${count === 1 ? '' : 's'}`, `${count} 个项目`);
}
function updateMaxLabel() {
  const button = titlebar.querySelector('.win-max');
  if (!button) return;
  button.title = frame.classList.contains('maximized') ? t('Restore down', '还原') : t('Maximize','最大化');
  button.setAttribute('aria-label',button.title);
}
function resetPosition() {
  frame.style.removeProperty('left');
  frame.style.removeProperty('top');
  drag = null;
}
function maximize() {
  resetPosition();
  frame.classList.toggle('maximized');
  updateMaxLabel();
}
function menu(open) {
  const start = footer.querySelector('#start');
  if (!start || start.getAttribute('aria-expanded') === String(open)) return;
  start.setAttribute('aria-expanded',String(open));
  footer.querySelector('#start-menu').hidden = !open;
}
function visibility(state) {
  if (!frame.hidden) hiddenScroll = window.scrollY;
  frame.hidden = state !== 'open';
  document.body.classList.toggle('collapsed',frame.hidden);
  document.body.classList.toggle('closed',state === 'close');
  const task = footer.querySelector('#task');
  if (task) {
    task.hidden = state === 'close';
    task.setAttribute('aria-expanded',String(!frame.hidden));
  }
  if (frame.hidden) (state === 'close' ? footer.querySelector('#start') : task)?.focus();
  else {
    window.scrollTo({top:hiddenScroll,behavior:'instant'});
    frame.querySelector('main').focus({preventScroll:true});
  }
}
export function openWindow() {
  menu(false);
  if (frame.hidden) visibility('open');
  resetPosition();
}
document.addEventListener('click', e => {
  const start = e.target.closest('#start');
  if (start) return menu(start.getAttribute('aria-expanded') !== 'true');
  menu(false);
  const action = e.target.closest('[data-window]')?.dataset.window;
  if (action === 'max') maximize();
  if (action === 'min' || action === 'close') visibility(action);
  if (e.target.closest('#task')) visibility(frame.hidden ? 'open' : 'min');
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && footer.querySelector('#start-menu:not([hidden])')) {
    menu(false);
    footer.querySelector('#start').focus();
  }
});
footer.addEventListener('focusout', e => {
  if (e.relatedTarget && !e.relatedTarget.closest('#start, #start-menu')) menu(false);
});
titlebar.addEventListener('dblclick', e => {
  if (e.target.closest('.xp-title') && !e.target.closest('button')) maximize();
});
titlebar.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !e.target.closest('.xp-title') || e.target.closest('button') ||
      frame.classList.contains('maximized') || window.innerWidth < 760) return;
  const rect = frame.getBoundingClientRect();
  drag = {id:e.pointerId,x:e.clientX,y:e.clientY,left:rect.left,top:rect.top,
    dx:parseFloat(frame.style.left)||0,dy:parseFloat(frame.style.top)||0,width:rect.width,height:rect.height};
  titlebar.setPointerCapture(e.pointerId);
});
titlebar.addEventListener('pointermove', e => {
  if (drag?.id !== e.pointerId) return;
  const {x,y,left,top,dx,dy,width,height} = drag;
  const clamp = (n,max) => Math.max(0,Math.min(max,n));
  frame.style.left = `${dx-left+clamp(left+e.clientX-x,innerWidth-width-2)}px`;
  if (height <= innerHeight-footer.offsetHeight) frame.style.top = `${dy-top+clamp(top+e.clientY-y,innerHeight-height-footer.offsetHeight-2)}px`;
});
titlebar.addEventListener('lostpointercapture', () => { drag = null; });
window.addEventListener('resize', resetPosition);
