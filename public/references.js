import {escapeHTML as esc, safeLink} from './format.js';

const listPrefix = /^(?:[-*•]\s+|\[\d{1,3}\]\s*|\d{1,3}[.)]\s+)/;

export function splitReferences(source = '') {
  const text = source.replace(/\r\n?/g, '\n').trim();
  if (!text) return [];
  const paragraphs = text.split(/\n\s*\n/);
  return paragraphs.flatMap(paragraph => {
    const lines = paragraph.split('\n').map(line => line.trim()).filter(Boolean);
    if (listPrefix.test(lines[0])) {
      const items = [];
      for (const line of lines) {
        if (listPrefix.test(line)) items.push(line.replace(listPrefix, ''));
        else items[items.length - 1] += ' ' + line;
      }
      return items;
    }
    return paragraphs.length > 1 ? [lines.join(' ')] : lines;
  }).filter(Boolean);
}

function trimURL(value) {
  let url = value;
  while (url) {
    if (/[.,;:!?。，；：！？]$/.test(url)) { url = url.slice(0, -1); continue; }
    const close = url.at(-1), open = {')':'(', ']':'[', '}':'{'}[close];
    if (open && [...url].filter(c => c === close).length > [...url].filter(c => c === open).length) {
      url = url.slice(0, -1); continue;
    }
    break;
  }
  return url;
}

function referenceText(text) {
  const tokens = /\[([^\]\n]+)\]\((https?:\/\/[^\s<>]+)\)|(https?:\/\/[^\s<>"']+)/gi;
  let html = '', end = 0;
  for (const match of text.matchAll(tokens)) {
    html += esc(text.slice(end, match.index));
    const url = match[3] ? trimURL(match[3]) : match[2];
    const href = safeLink(url);
    html += href === '#' ? esc(match[0]) : `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(match[1] || url)}</a>${match[3] ? esc(match[3].slice(url.length)) : ''}`;
    end = match.index + match[0].length;
  }
  return html + esc(text.slice(end));
}

export function renderReferences(source = '', label = 'References') {
  const references = splitReferences(source);
  if (!references.length) return '';
  return `<details class="article-references"><summary><span>${esc(label)}</span><span class="reference-count">${references.length}</span></summary><ol class="reference-list">${references.map(item => `<li>${referenceText(item)}</li>`).join('')}</ol></details>`;
}
