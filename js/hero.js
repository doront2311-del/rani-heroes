// Layered SVG hero ("paper doll"): base body + face + accessory/power layers.
const FACES = {
  happy: { mouth: '<path d="M175 178 Q200 205 225 178" fill="#7a1f2b" stroke="#10183a" stroke-width="4" stroke-linejoin="round"/>', brows: '' },
  think: { mouth: '<path d="M182 182 Q200 194 218 182" fill="none" stroke="#10183a" stroke-width="5" stroke-linecap="round"/>',
           brows: '<path d="M160 112 Q172 104 186 110 M214 110 Q228 104 240 112" fill="none" stroke="#10183a" stroke-width="5" stroke-linecap="round"/>' },
  win:   { mouth: '<path d="M168 172 Q200 225 232 172 Z" fill="#7a1f2b" stroke="#10183a" stroke-width="4" stroke-linejoin="round"/><path d="M178 176 H222" stroke="#fff" stroke-width="7"/>',
           brows: '<path d="M158 118 L184 112 M216 112 L242 118" stroke="#10183a" stroke-width="5" stroke-linecap="round"/>' },
};

const BOLT = (x, y, k = 1) => `<path transform="translate(${x} ${y}) scale(${k})" d="M13 -22 L-8 4 H4 L-4 24 L16 -6 H4 Z" fill="#ffd23f" stroke="#10183a" stroke-width="3" stroke-linejoin="round"/>`;
// Gear layers: back (behind the body), head (over the face), top (over everything).
export const GEAR_SVG = {
  cape:    { back: '<path d="M156 214 Q118 330 92 432 Q200 448 308 432 Q282 330 244 214 Z" fill="#ffd23f" stroke="#10183a" stroke-width="5" stroke-linejoin="round"/>' },
  wings:   { back: '<path d="M155 236 L58 168 L92 220 L34 226 L98 262 L56 300 L152 276 Z" fill="#7df9ff" stroke="#10183a" stroke-width="5" stroke-linejoin="round"/><path d="M245 236 L342 168 L308 220 L366 226 L302 262 L344 300 L248 276 Z" fill="#7df9ff" stroke="#10183a" stroke-width="5" stroke-linejoin="round"/>' },
  shoes:   { back: '<path d="M150 400 L104 392 L124 408 L96 414 L124 422 L108 436 L150 430 Z M202 400 L170 392 L184 408 L164 416 L186 424 L176 436 L202 430 Z" fill="#ff9f1c" stroke="#10183a" stroke-width="4" stroke-linejoin="round"/>' },
  mask:    { head: '<path d="M134 124 Q200 106 266 124 L264 160 Q232 150 200 162 Q168 150 136 160 Z" fill="#10183a"/>' },
  goggles: { top: '<rect x="124" y="88" width="152" height="12" rx="6" fill="#10183a"/><circle cx="172" cy="94" r="19" fill="#7df9ff" stroke="#10183a" stroke-width="6"/><circle cx="228" cy="94" r="19" fill="#7df9ff" stroke="#10183a" stroke-width="6"/><circle cx="166" cy="88" r="5" fill="#fff"/><circle cx="222" cy="88" r="5" fill="#fff"/>' },
  crown:   { top: '<path d="M156 72 L162 28 L184 54 L200 18 L216 54 L238 28 L244 72 Z" fill="#ffd23f" stroke="#10183a" stroke-width="5" stroke-linejoin="round"/><circle cx="200" cy="58" r="7" fill="#e8243c" stroke="#10183a" stroke-width="3"/>' },
  sparks:  { top: `<g class="sparks">${BOLT(62, 110)}${BOLT(338, 110)}${BOLT(52, 330, .8)}${BOLT(348, 330, .8)}${BOLT(200, 0, .7)}</g>` },
};

export function heroSVG(h, { face = 'happy', aura = false, arm = 'up', gear = [] } = {}) {
  const f = FACES[face] || FACES.happy;
  const layer = slot => gear.map(g => (GEAR_SVG[g] && GEAR_SVG[g][slot]) || '').join('');
  const raised = arm === 'up'
    ? '<path d="M248 225 Q295 200 300 150" fill="none" stroke="var(--suit)" stroke-width="30" stroke-linecap="round"/><circle cx="300" cy="140" r="20" fill="#ffd9b8" stroke="#10183a" stroke-width="5"/>'
    : '<path d="M248 225 Q288 250 282 300" fill="none" stroke="var(--suit)" stroke-width="30" stroke-linecap="round"/><circle cx="282" cy="305" r="18" fill="#ffd9b8" stroke="#10183a" stroke-width="5"/>';
  return `<svg viewBox="0 0 400 460" class="hero" style="--suit:${h.suit};--boot:${h.boot};--belt:${h.belt};--emblem:${h.emblem};--hair:${h.hair}" aria-hidden="true">
  ${aura ? '<circle class="aura" cx="200" cy="250" r="175" fill="#7df9ff" opacity=".35"/>' : ''}
  <g class="bob">
    ${layer('back')}
    <rect x="160" y="330" width="34" height="80" rx="16" fill="var(--suit)" stroke="#10183a" stroke-width="5"/>
    <rect x="206" y="330" width="34" height="80" rx="16" fill="var(--suit)" stroke="#10183a" stroke-width="5"/>
    <path d="M150 395 h48 v26 q0 10 -10 10 h-46 q-8 0 -6 -10 z" fill="var(--boot)" stroke="#10183a" stroke-width="5"/>
    <path d="M202 395 h48 v26 q0 10 -10 10 h-46 q-8 0 -6 -10 z" fill="var(--boot)" stroke="#10183a" stroke-width="5"/>
    <path d="M150 215 Q200 195 250 215 L258 340 Q200 355 142 340 Z" fill="var(--suit)" stroke="#10183a" stroke-width="5"/>
    <rect x="146" y="318" width="108" height="18" rx="6" fill="var(--belt)" stroke="#10183a" stroke-width="4"/>
    <circle cx="200" cy="268" r="30" fill="#fff" stroke="#10183a" stroke-width="5"/>
    <path d="M206 244 L186 272 H200 L193 292 L215 262 H201 Z" fill="var(--emblem)" stroke="#10183a" stroke-width="3" stroke-linejoin="round"/>
    <path d="M152 225 Q112 250 118 300" fill="none" stroke="var(--suit)" stroke-width="30" stroke-linecap="round"/>
    <circle cx="118" cy="305" r="18" fill="#ffd9b8" stroke="#10183a" stroke-width="5"/>
    ${raised}
    <circle cx="200" cy="140" r="78" fill="#ffd9b8" stroke="#10183a" stroke-width="5"/>
    <path d="M122 135 Q120 60 200 58 Q282 60 278 135 Q262 100 240 104 L250 70 L222 98 L214 62 L196 96 L180 64 L170 100 Q140 98 122 135Z" fill="var(--hair)" stroke="#10183a" stroke-width="5" stroke-linejoin="round"/>
    ${layer('head')}
    <ellipse cx="172" cy="140" rx="13" ry="17" fill="#fff" stroke="#10183a" stroke-width="3"/><ellipse cx="228" cy="140" rx="13" ry="17" fill="#fff" stroke="#10183a" stroke-width="3"/>
    <circle cx="175" cy="143" r="7" fill="#10183a"/><circle cx="231" cy="143" r="7" fill="#10183a"/>
    <circle cx="177" cy="139" r="2.5" fill="#fff"/><circle cx="233" cy="139" r="2.5" fill="#fff"/>
    ${f.brows}
    <circle cx="155" cy="172" r="10" fill="#ff8fa3" opacity=".6"/><circle cx="245" cy="172" r="10" fill="#ff8fa3" opacity=".6"/>
    ${f.mouth}
    ${layer('top')}
  </g>
</svg>`;
}

export const BOLT_SVG = '<svg viewBox="0 0 40 60" class="bolt-ico" aria-hidden="true"><path d="M26 2 L6 34 H20 L12 58 L36 22 H22 L30 2 Z" fill="#ffd23f" stroke="#10183a" stroke-width="3" stroke-linejoin="round"/></svg>';
