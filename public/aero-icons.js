// Small interface symbols, kept inline so they stay sharp at every display size.
export function aeroIcon(kind) {
  const shapes = {
    writing: '<path class="icon-paper" d="M10 4h17l7 8v31H10z"/><path class="icon-fold" d="M27 4v9h7"/><path class="icon-lines" d="M16 21h12M16 27h12M16 33h8"/>',
    projects: '<path class="icon-folder-back" d="M4 12h16l4 5h19v25H4z"/><path class="icon-folder-front" d="M4 20h40l-4 22H4z"/><path class="icon-shine" d="M7 23h32"/>',
    home: '<path class="icon-home" d="M5 23 24 6l19 17h-6v20H11V23z"/><path class="icon-door" d="M20 29h9v14h-9z"/><path class="icon-shine" d="m13 21 11-10 10 9"/>',
    play: '<path class="icon-play" d="m17 11 22 13-22 13z"/>',
    document: '<path class="icon-paper" d="M10 4h17l7 8v31H10z"/><path class="icon-fold" d="M27 4v9h7"/><path class="icon-lines" d="M16 21h12M16 27h12M16 33h8"/>',
  };
  return `<svg class="aero-icon icon-${kind}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${shapes[kind] || shapes.document}</svg>`;
}
