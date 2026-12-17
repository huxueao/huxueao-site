import { t } from './i18n.js';

const plasticFace = () => `<svg class="mascot plastic-mascot" viewBox="0 0 140 80" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="janus-toy-edge" x1="0" y1="0" x2="0.25" y2="1">
      <stop stop-color="#d4fff7"/><stop offset=".48" stop-color="#58cbb7"/><stop offset="1" stop-color="#259789"/>
    </linearGradient>
    <linearGradient id="janus-toy-front" x1="0" y1="0" x2="0.2" y2="1">
      <stop stop-color="#f8ffed"/><stop offset=".44" stop-color="#dcf9d8"/><stop offset=".46" stop-color="#bfedc3"/><stop offset="1" stop-color="#96d7bb"/>
    </linearGradient>
    <linearGradient id="janus-toy-gloss" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="#ffffff" stop-opacity=".93"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="janus-toy-shine" x1="0" y1="0" x2="1" y2="0">
      <stop stop-color="#ffffff" stop-opacity="0"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".45"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="janus-toy-clip"><rect x="7" y="7" width="125" height="61" rx="11"/></clipPath>
  </defs>
  <rect class="toy-edge" x="8" y="11" width="126" height="61" rx="12"/>
  <rect class="face-outline" x="6" y="6" width="126" height="62" rx="12"/>
  <path class="toy-rim" d="M18 8 H119 Q130 8 130 20 V54 M8 52 V20 Q8 8 20 8"/>
  <path class="toy-gloss" d="M18 9 H118 Q129 9 129 20 V30 Q76 39 10 29 V20 Q10 9 18 9 Z"/>
  <path class="toy-bottom-light" d="M19 65 H116 Q127 65 129 56"/>
  <g clip-path="url(#janus-toy-clip)"><path class="toy-shine" d="M-42 0 H-17 L17 80 H-8 Z"/></g>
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
