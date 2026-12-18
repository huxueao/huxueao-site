// The glyphs share a 48-unit canvas. Each inline instance owns its paint servers.
let instance = 0;

function gradient(id, colors, vector = 'x2="0" y2="1"') {
  const stops = colors.split(' ');
  const radial = vector.startsWith('cx');
  const tag = radial ? 'radialGradient' : 'linearGradient';
  return `<${tag} id="@${id}" ${vector}>${stops.map((color, i) =>
    `<stop offset="${i / (stops.length - 1)}" stop-color="#${color}"/>`).join('')}</${tag}>`;
}
const diagonal = 'x2=".78" y2="1"';
const across = 'x2="1" y2="0"';
const round = 'cx=".32" cy=".23" r=".83"';
const shadow = '<ellipse cx="24" cy="43.6" rx="19" ry="2.4" fill="#192d51" opacity=".2"/>';

const projects = `
  ${gradient('tab', 'fff5a2 ffb648 c47b14', diagonal)}
  ${gradient('lip', 'fffed4 ffef90 ffd058 f4a82b', diagonal)}
  ${gradient('leaf', 'ffffff e6f4ff 8bb9dc')}
  ${shadow}
  <path d="M3.3 39 1.8 10q-.1-2.5 2.3-2.8l11.6-1.5q1.6-.2 2.7 1l3.1 3.1L38 8q3-.3 3.1 2.4l1.1 25.1q0 2.2-2.4 2.6L6 42.4q-2.6.3-2.7-3.4Z" fill="url(#@tab)" stroke="#aa6814" stroke-width="1.2"/>
  <path d="M3.3 18.5 3 10q0-1.3 1.6-1.5L16 7l4.6 4.4L38.5 9" fill="none" stroke="#ffffd4" stroke-width="1.5"/>
  <path d="m5.2 15.4 31.4-4 1.9 23-31 3.5Z" fill="#72afe5" stroke="#407db3"/>
  <path d="m6.8 17 32.6-4.6.4 20.4-31.7 5Z" fill="url(#@leaf)" stroke="#9cabb3"/>
  <path d="m9.8 19.7 31.5-4.2v17.2l-33 6Z" fill="#f7fbff" stroke="#c7d5db"/>
  <path d="m4.1 41.4 4.4-16.8q.6-2 2.6-2.3L44.4 18q2-.2 1.5 2.3l-5.1 17q-.5 1.5-2.7 1.8L6.2 43Z" fill="#ab650c" opacity=".7"/>
  <path d="M4.1 41.3 8.7 24q.5-1.9 2.4-2.2L44 17.5q2.8-.4 2 2.3l-5 16.9q-.5 1.6-2.6 1.9L6.2 42.7Q3.8 43 4.1 41.3Z" fill="url(#@lip)" stroke="#bd781d" stroke-width="1.2"/>
  <path d="m5.6 40.2 4.3-15.8q.3-1.1 1.8-1.4l32.8-4.2" stroke="#ffffdc" stroke-width="1.9" fill="none"/>
  <path d="m7.4 40.7 31.1-3.9 2-4" fill="none" stroke="#e9a123" stroke-width="1.3"/> `;

function sheet(pencil) {
  return `
  ${gradient('page', 'ffffff fffefa d2e1f2', diagonal)}
  ${gradient('fold', 'c1d2e7 ffffff 90a6c7', diagonal)}
  <path d="M8 4h23l10 10v32H8Z" fill="#193564" opacity=".25"/>
  <path d="M6.5 2.5h23l9.7 9.7v32.3H6.5Z" fill="url(#@page)" stroke="#476192" stroke-width="1.5"/>
  <path d="M8 43V4h20" fill="none" stroke="white" stroke-width="1.7"/>
  <path d="M28.5 3v11.2h10" fill="#7485a4" opacity=".34"/>
  <path d="M29.5 2.6v9.8h9.7Z" fill="url(#@fold)" stroke="#6884aa" stroke-width="1.2"/>
  <path d="M12 17h21M12 22h21M12 27h21M12 32h14M12 37h10" stroke="#4c87bf" stroke-width="1.7"/>
  ${pencil ? `
  ${gradient('barrel', 'c56a0f ffcb26 fff79c ffc12b ca670c', across)}
  ${gradient('cap', '95352d ffa49b f66b58 bc2c24', across)}
  ${gradient('steel', '455581 d3ebff ffffff 8095a7', across)}
  <g transform="translate(40 10) rotate(37)">
    <path d="M-3 3h9v33l-4.5 9-4.5-9Z" fill="#2e3444" opacity=".25"/>
    <path d="M-4.4 1h8.8v31.7L0 42l-4.4-9.3Z" fill="url(#@barrel)" stroke="#864511" stroke-width="1.1"/>
    <path d="M-4.4 2.2v-4q0-2 2-2h4.8q2 0 2 2v4Z" fill="url(#@cap)" stroke="#873c31"/>
    <path d="M-4.6 1.4h9.2V7h-9.2Z" fill="url(#@steel)" stroke="#687182"/>
    <path d="M-3.6 5.4h7.3M-3.6 3.2h7.3" stroke="#455584" opacity=".55"/>
    <path d="M-4.1 32.2 0 41.6l4.1-9.4L1.8 31l-2 1.5-2.1-1.5Z" fill="#fedfa6" stroke="#995f26" stroke-width=".8"/>
    <path d="m-1.8 38 1.8 4.2L1.8 38Z" fill="#303b52"/>
  </g>` : ''}`;
}

function monitor(chart) {
  return `
  ${gradient('bezel', 'ffffff d0e1ef 8b9fb9 b3cadc', diagonal)}
  ${gradient('foot', 'f3faff 9eaac5 53678f')}
  ${gradient('screen', chart ? '2466a0 144371 0c2746' : '1553af 419fef bce8ff')}
  ${gradient('side', 'bdcedf 7396b5 3f5b85', across)}
  ${shadow}
  <path d="M17 34h13l1.5 5.4L38 42v2.5l-25.7 1-2.6-3 6.4-3.3Z" fill="url(#@foot)" stroke="#465376" stroke-width="1.3"/>
  <path d="m11 42.8 23.2-.8 3.1 1" stroke="#e9f8ff" stroke-width="1.2" fill="none"/>
  <path d="M4 6 36 3.6q2.3 0 4 1.4l5 4v23l-6 5-6 1-28-4Z" stroke="#344d75" stroke-width="1.5" fill="url(#@side)"/>
  <path d="M41.1 14.3 44 13m-2.9 4.3L44 16m-2.9 4.3L44 19" stroke="#435b7f" stroke-width="1.5"/>
  <path d="M2.2 8.6Q2.2 6 5 5.8l30-1.7q4-.2 4 3.6v27q0 3.8-3.9 3.6L5.2 36Q2 35.8 2 32.8Z" fill="url(#@bezel)" stroke="#385681" stroke-width="1.25"/>
  <path d="M4 31V9q0-1.2 2-1.4l29.8-1.8" stroke="#fff" fill="none" stroke-width="1.6"/>
  <path d="M6 10.4 35 9v21.8L6 29.4Z" fill="url(#@screen)" stroke="#364976" stroke-width="2"/>
  ${chart ? `
    <path d="M8 16h25M8 23h25M14 11v17m8-17v17m8-17v17" stroke="#88c9fb" opacity=".24"/>
    <g transform="rotate(-8 24 18)" stroke-width="1.4" stroke-linejoin="miter">
      <path d="M13 14v15m11-12v12M35 6v17" stroke="#0f344b" stroke-width="3.5"/>
      <path d="M13 14v15M35 5v18" stroke="#abff94"/>
      <path d="M24 16v14" stroke="#ffbfb5"/>
      <path d="M10 17h6v9h-6Zm22-9h6v12h-6Z" fill="#57db52" stroke="#d7ff9d"/>
      <path d="M21 19h6v8h-6Z" fill="#f24435" stroke="#ffbf96"/>
      <path d="M11 18h1v6h-1ZM33 9h1v9h-1Z" fill="#efffc8"/>
    </g>` : `
    <path d="M7 17q1-3 4-2 1-3 4-2 2 0 3 2 4 0 5 2Zm17 3q1-2 3-2 2-4 5-1l2 2Z" fill="white" opacity=".95"/>
    <path d="M7 23q7-4 13-1t14-1v9L7 28.6Z" fill="#86cf2a"/>
    <path d="M7 26q8 0 12-2t15-2v7.7L7 28.4Z" fill="#418d24"/>
    <path d="M7 26.5q7 1 15-2" fill="none" stroke="#a7e94b" stroke-width="1.4"/>
  `}
  <path d="M7 11.1 34 10q-8 0-27 12Z" fill="white" opacity=".12"/>
  <path d="M7 31.6 34 33" stroke="#dae5f3" stroke-width="1.2"/>
  <path d="M27 35h3" stroke="#485f79" stroke-width="1.5"/>
  <circle cx="34" cy="35" r="1.6" fill="#b7ff55" stroke="#487745" stroke-width=".8"/>`;
}

const strata = `
  ${gradient('grip', 'fff098 d69a45 8b430d', across)}
  ${gradient('pick', 'f7ffff afc7da 566787 243e5c')}
  ${gradient('stone', 'c4fcff 46d9ff 0568d9', diagonal)}
  ${gradient('gold', 'fffbc2 ffd042 d87806', diagonal)}
  ${shadow}
  <g transform="rotate(35 19 16)">
    <path d="M15 5h6v42q0 2-3 2t-3-2Z" fill="url(#@grip)" stroke="#75380e" stroke-width="1.25"/>
    <path d="M17 20v25" stroke="#ffce65" stroke-width="1.1"/>
    <path d="M-.5 20Q7 8 17 8.5q11-1 20 11-10-6-20-5Q7 14 .1 21Z" fill="url(#@pick)" stroke="#40516b" stroke-width="1.3"/>
    <path d="M3.5 16Q16 4 32 15" fill="none" stroke="#f5ffff" stroke-width="1.25"/>
    <path d="M13 8h10v8H13Z" fill="url(#@pick)" stroke="#36455d"/>
    <path d="M14 9h7" stroke="white"/>
  </g>
  <path d="m17 32 3-13 11 7-1 15-8-.7Z" fill="#38bbe7" stroke="#225989" stroke-width="1.4"/>
  <path d="m19 22 4.8 7 3 10-9-7Z" fill="#aeebf6"/>
  <path d="M22.5 35 30 18l10.5-5 5 10-6.8 18-13 1Z" fill="url(#@stone)" stroke="#164474" stroke-width="1.4"/>
  <path d="m30 18 10.5-5-5 12-8-1Z" fill="#d7fcff"/>
  <path d="m40.5 13-5 12 10-2Z" fill="#63d3ff"/>
  <path d="m35.5 25 10-2-6.8 18-7 .5Z" fill="#1167be"/>
  <path d="M27.5 24 23 35l8.7 6.5 3.8-16.5Z" fill="#48ddff"/>
  <path d="m40 15-4.5 10-3 14m3-14-7-1" fill="none" stroke="#f2ffff" stroke-width="1.15"/>
  <path d="m5 42 1-5 6-4 7 3 2 6-6 3Z" fill="url(#@gold)" stroke="#a85a09" stroke-width="1.4"/>
  <path d="m6 37 6-4 5 2-5 3Z" fill="#fff69a"/>
  <path d="m12 38 3 7 5-3-2-6Z" fill="#eca220"/>
  <path d="m16 41 3-6 7-2 6 4 1 5-7 3-8-1Z" fill="url(#@gold)" stroke="#a85a09" stroke-width="1.3"/>
  <path d="m19 36 7-2 4 3-7 1Z" fill="#fffbd3"/>
  <path d="m24 39 7-2 1 5-6 2Z" fill="#df8e16"/>
  <path d="m4 41 3-1 4 2-2 3-6-1Z" fill="#ffe265" stroke="#9b5a1d"/> `;

function direction(back) {
  return `
    ${gradient('button','d5ffac 7fd54d 409e1c 1c7515',round)}
    <circle cx="24" cy="25" r="21.8" fill="#304869" opacity=".33"/>
    <circle cx="24" cy="23.2" r="21.2" fill="url(#@button)" stroke="#2d711a" stroke-width="1.6"/>
    <path d="M5 22A19 19 0 0 1 41 15" stroke="#e5ffb9" stroke-width="1.8" fill="none"/>
    <path d="M7 17Q12 3 29 6q6 1 8 6-5 6-12 5-11-1-18 0Z" fill="white" opacity=".26"/>
    <path d="${back ? 'M8.5 23.5 23 9v9h15v11H23v9Z' : 'M17 10.5 38 23.5 17 36Z'}" fill="white" stroke="#37871f" stroke-width=".85"/>
  `;
}

const globe = `
  ${gradient('ocean', 'c1f6ff 4ca8ed 1553b2 142e77', round)}
  ${gradient('land', 'fcffc5 a8df6c 4b9f35', diagonal)}
  <circle cx="24" cy="24" r="21.5" fill="url(#@ocean)" stroke="#1c4a87" stroke-width="1.5"/>
  <path d="M4 18q19 8 40-2M5 31q18 6 38-2M24 3q-18 22 0 42M24 3q17 21 0 42" fill="none" stroke="#c5eaff" stroke-width="1" opacity=".62"/>
  <path d="m5 16 6-8 11-4 6 2-4 5-5 1-1 4-5 1-1 4 6 4-2 3-5-2-4-6Zm13 9 5 1 3 3 6 1-2 5-5 3-3 5-2-3v-6l-4-4Zm14-17 6 2 6 9-3 2-4-3-6-1-2-4Zm4 15 5-1 3 3-1 5-4 2-5-4Z" fill="url(#@land)" stroke="#40773b" stroke-width=".6"/>
  <ellipse cx="17" cy="11.5" rx="11" ry="4.6" transform="rotate(-23 17 12)" fill="white" opacity=".28"/> `;

const speaker = `
  ${gradient('bell', 'ffffea ffd55c b67013', diagonal)}
  ${gradient('speaker', 'f4fbff c3d1e1 798aaf')}
  <path d="M3 17h10L27 5v37L13 31H3Z" fill="url(#@bell)" stroke="#76410b" stroke-width="1.75"/>
  <path d="M3 17h11v14H3Z" fill="url(#@speaker)" stroke="#3c5073" stroke-width="1.7"/>
  <path d="M16 17 25 9v3l-9 8Z" fill="white" opacity=".8"/>
  <path d="M31 16q7 8 0 16m5-21q12 13 0 26m4-31q15 18 0 36" fill="none" stroke="#14416f" stroke-width="2.4" stroke-linecap="round"/> `;

const football = `
  ${shadow}
  ${gradient('leather','ffffff f2f7fe b4c9e0 718ca6',round)}
  ${gradient('pentagon','425777 162337 081124',diagonal)}
  <circle cx="24" cy="23" r="20" fill="url(#@leather)" stroke="#273f60" stroke-width="1.6"/>
  <path d="m22 22 2-13m-1 12L9 16m14 7L12 34m12-12 10 12M24 22l14-6M9 16l-3 9m6 9 12 5 10-5m4-18 4 9" stroke="#60748e" stroke-width="1.2"/>
  <path fill="url(#@pentagon)" d="m24 13 9 6-4 10H19l-4-10Zm-7-8q7-3 14 0l-7 5Zm-9 7-3 9 5 1 4-8Zm32 0 3 9-5 1-4-8ZM8 33l6-3 4 7-2 4q-5-3-8-8Zm32 0-6-3-4 7 2 4q5-3 8-8Zm-21 9 5-4 5 4Z"/>
  <ellipse cx="17" cy="12" rx="10" ry="5" fill="white" opacity=".33" transform="rotate(-34 17 12)"/>`;

const glyphs = {
  football,
  projects, writing: sheet(true), document: sheet(false), home: monitor(false),
  flight: monitor(true), strata, back: direction(true), play: direction(false), globe, speaker,
};

export function xpIcon(kind, className = '') {
  const name = Object.hasOwn(glyphs, kind) ? kind : 'document';
  const classes = className.replace(/[^a-zA-Z0-9 _-]/g, '');
  const content = glyphs[name].replaceAll('@', `xp${++instance}-`);
  return `<svg class="xp-icon xp-icon-${name} ${classes}" width="48" height="48" viewBox="0 0 48 48" fill="none" stroke-linejoin="round" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
}
