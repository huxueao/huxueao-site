import { t, getLanguage, languageButton, bindLanguageButton } from '../i18n.js';
import { playerNames } from './names.js';

export { t, getLanguage };

const leagues = { 英超: 'Premier League', 西甲: 'La Liga', 意甲: 'Serie A', 德甲: 'Bundesliga', 法甲: 'Ligue 1' };
const positions = { 门将: 'Goalkeeper', 后卫: 'Defender', 中场: 'Midfielder', 前锋: 'Forward' };
export const leagueName = (key, lang = getLanguage()) => lang === 'zh' ? key : leagues[key] || key;
export const clubName = (club, lang = getLanguage()) => lang === 'zh' ? club.ct : club.t || club.team;
export const playerName = (p, lang = getLanguage()) => lang === 'zh' ? p.zh || playerNames[p.nm] || p.nm : p.nm;
export const positionName = key => t(positions[key] || key, key);
export const windowName = key => t(key.replace(/^(\d{4})(夏|冬)窗$/, (_, year, season) =>
  (season === '夏' ? 'Summer ' : 'Winter ') + year), key);

// Replace only static labels. Controls, selections and open details stay mounted.
export function initReport(refresh) {
  const labels = Array.from(document.querySelectorAll('[data-zh]'), node => {
    const en = node.textContent;
    return () => { node.textContent = t(en, node.dataset.zh); };
  });
  for (const attr of ['aria-label', 'title', 'placeholder', 'content']) {
    for (const node of document.querySelectorAll('[data-zh-' + attr + ']')) {
      const en = node.getAttribute(attr);
      const zh = node.getAttribute('data-zh-' + attr);
      labels.push(() => node.setAttribute(attr, t(en, zh)));
    }
  }
  const switcher = document.querySelector('#language');
  function translate() {
    const focused = switcher.contains(document.activeElement);
    document.documentElement.lang = t('en', 'zh-CN');
    for (const apply of labels) apply();
    switcher.innerHTML = languageButton();
    if (focused) switcher.firstElementChild.focus({ preventScroll: true });
  }
  bindLanguageButton(switcher);
  window.addEventListener('janus:language', () => {
    translate();
    refresh();
  });
  translate();
}
