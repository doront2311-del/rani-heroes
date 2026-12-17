// Layered SVG hero ("paper doll"): base body + face + accessory/power layers.
const FACES = {
  happy: { mouth: '<path d="M175 178 Q200 205 225 178" fill="#7a1f2b" stroke="#10183a" stroke-width="4" stroke-linejoin="round"/>', brows: '' },
  think: { mouth: '<path d="M182 182 Q200 194 218 182" fill="none" stroke="#10183a" stroke-width="5" stroke-linecap="round"/>',
           brows: '<path d="M160 112 Q172 104 186 110 M214 110 Q228 104 240 112" fill="none" stroke="#10183a" stroke-width="5" stroke-linecap="round"/>' },
  win:   { mouth: '<path d="M168 172 Q200 225 232 172 Z" fill="#7a1f2b" stroke="#10183a" stroke-width="4" stroke-linejoin="round"/><path d="M178 176 H222" stroke="#fff" stroke-width="7"/>',
           brows: '<path d="M158 118 L184 112 M216 112 L242 118" stroke="#10183a" stroke-width="5" stroke-linecap="round"/>' },
};

export function heroSVG(h, { face = 'happy', aura = false, arm = 'up' } = {}) {
  const f = FACES[face] || FACES.happy;
  const raised = arm === 'up'
    ? '<path d="M248 225 Q295 200 300 150" fill="none" stroke="var(--suit)" stroke-width="30" stroke-linecap="round"/><circle cx="300" cy="140" r="20" fill="#ffd9b8" stroke="#10183a" stroke-width="5"/>'
    : '<path d="M248 225 Q288 250 282 300" fill="none" stroke="var(--suit)" stroke-width="30" stroke-linecap="round"/><circle cx="282" cy="305" r="18" fill="#ffd9b8" stroke="#10183a" stroke-width="5"/>';
  return `<svg viewBox="0 0 400 460" class="hero" style="--suit:${h.suit};--boot:${h.boot};--belt:${h.belt};--emblem:${h.emblem};--hair:${h.hair}" aria-hidden="true">
  ${aura ? '<circle class="aura" cx="200" cy="250" r="175" fill="#7df9ff" opacity=".35"/>' : ''}
  <g class="bob">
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
    <ellipse cx="172" cy="140" rx="13" ry="17" fill="#fff" stroke="#10183a" stroke-width="3"/><ellipse cx="228" cy="140" rx="13" ry="17" fill="#fff" stroke="#10183a" stroke-width="3"/>
    <circle cx="175" cy="143" r="7" fill="#10183a"/><circle cx="231" cy="143" r="7" fill="#10183a"/>
    <circle cx="177" cy="139" r="2.5" fill="#fff"/><circle cx="233" cy="139" r="2.5" fill="#fff"/>
    ${f.brows}
    <circle cx="155" cy="172" r="10" fill="#ff8fa3" opacity=".6"/><circle cx="245" cy="172" r="10" fill="#ff8fa3" opacity=".6"/>
    ${f.mouth}
  </g>
</svg>`;
}

export const BOLT_SVG = '<svg viewBox="0 0 40 60" class="bolt-ico" aria-hidden="true"><path d="M26 2 L6 34 H20 L12 58 L36 22 H22 L30 2 Z" fill="#ffd23f" stroke="#10183a" stroke-width="3" stroke-linejoin="round"/></svg>';
