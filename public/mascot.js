import { t } from './i18n.js';

const plasticFace = () => `<svg class="mascot plastic-mascot" viewBox="0 0 140 80" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="janus-toy-edge" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="#fff"/><stop offset=".72" stop-color="#dedede"/><stop offset=".95" stop-color="#b6b6b6"/><stop offset="1" stop-color="#d2d2d2"/>
    </linearGradient>
    <linearGradient id="janus-toy-front" x1="0" y1="0" x2="0.1" y2="1">
      <stop stop-color="#fff"/><stop offset=".4" stop-color="#fff"/><stop offset=".88" stop-color="#f4f4f4"/><stop offset="1" stop-color="#e8e8e8"/>
    </linearGradient>
    <linearGradient id="janus-toy-gloss" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="#fff" stop-opacity=".93"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect class="toy-edge" x="7" y="9" width="126" height="63" rx="6"/>
  <rect class="face-outline" x="6" y="6" width="126" height="62" rx="6"/>
  <path class="toy-rim" d="M8 58 V13 Q8 8 13 8 H125 Q130 8 130 13 V54"/>
  <path class="toy-gloss" d="M12 8 H124 Q130 8 130 14 V24 Q89 38 8 29 V13 Q8 8 12 8Z"/>
  <path class="toy-bottom-light" d="M11 65 H124 Q129 65 129 60"/>
  <g class="eyes-normal"><circle cx="48" cy="27" r="2.5"/><circle cx="99" cy="27" r="2.5"/></g>
  <g class="eyes-hover"><path d="M39 28 L57 25 M90 25 L108 28"/><path class="brows" d="M38 19 L57 16 M90 16 L109 19"/></g>
  <g class="eyes-drag"><path d="M39 24 L57 30 M39 30 L57 24 M90 24 L108 30 M90 30 L108 24"/><path class="brows" d="M38 17 L58 15 M90 15 L110 17"/></g>
  <path class="toy-nose" d="M77 35 L59 52 H80"/>
</svg>`;

export function mountMascot(button) {
  button.innerHTML = plasticFace();
  let drag = null, position = null;
  try { position = JSON.parse(localStorage.getItem('janus-mascot-position') || 'null'); } catch {}
  function place(x, y) {
    const bottomInset = Number.parseFloat(getComputedStyle(button).getPropertyValue('--mascot-bottom-inset')) || 12;
    position = {x: Math.max(10, Math.min(innerWidth - button.offsetWidth - 10, x)), y: Math.max(10, Math.min(innerHeight - button.offsetHeight - bottomInset, y))};
    button.style.left = `${position.x}px`; button.style.top = `${position.y}px`;
    button.style.right = 'auto'; button.style.bottom = 'auto';
  }
  function remember() { try { localStorage.setItem('janus-mascot-position', JSON.stringify(position)); } catch {} }
  function label() { button.setAttribute('aria-label', t('Drag to move. You can also use the arrow keys.', '拖动可以移动，也可以使用方向键。')); }
  if (position && Number.isFinite(position.x) && Number.isFinite(position.y)) place(position.x, position.y);
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    const box = button.getBoundingClientRect(); drag = {id: event.pointerId, dx: event.clientX - box.left, dy: event.clientY - box.top};
    button.setPointerCapture(event.pointerId); button.classList.add('is-dragging'); event.preventDefault();
  });
  button.addEventListener('pointermove', event => { if (drag?.id === event.pointerId) place(event.clientX - drag.dx, event.clientY - drag.dy); });
  function release() {
    if (!drag) return;
    const pointerId = drag.id;
    drag = null;
    if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
    button.classList.remove('is-dragging'); remember();
  }
  button.addEventListener('pointerup', release); button.addEventListener('pointercancel', release); button.addEventListener('lostpointercapture', release);
  button.addEventListener('keydown', event => {
    const moves = {ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16]};
    if (!moves[event.key]) return;
    event.preventDefault(); const box = button.getBoundingClientRect(), [dx, dy] = moves[event.key]; place(box.left + dx, box.top + dy); remember();
  });
  window.addEventListener('resize', () => { if (position) place(position.x, position.y); });
  window.addEventListener('blur', release);
  window.addEventListener('janus:language', label); label();
}
