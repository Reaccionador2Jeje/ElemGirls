import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const catalogPath = resolve('src/catalog.json');
const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function hexToRgb(hex) {
  const clean = (hex || '#b8d8ff').replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}

function mixHex(hex1, hex2, t) {
  const a = hexToRgb(hex1);
  const b = hexToRgb(hex2);
  return rgbToHex(
    a.r + (b.r - a.r) * t,
    a.g + (b.g - a.g) * t,
    a.b + (b.b - a.b) * t
  );
}

const SKINS = [
  { start: '#f9ded0', end: '#f8d9c8', neckStroke: '#bfa79f', neckShade: '#d4b9ae', faceStroke: '#c1a9a1' },
  { start: '#f5d2c6', end: '#f3cbbd', neckStroke: '#bb9c97', neckShade: '#cfada5', faceStroke: '#bd9e98' },
  { start: '#f6e3d1', end: '#f5dfc9', neckStroke: '#bdaba0', neckShade: '#d1beaf', faceStroke: '#bfada1' },
  { start: '#f0c9b4', end: '#edc0a8', neckStroke: '#b79487', neckShade: '#caa493', faceStroke: '#b99688' },
  { start: '#eac2aa', end: '#e7b89c', neckStroke: '#b28e7e', neckShade: '#c59d89', faceStroke: '#b48f7f' },
  { start: '#e1b59d', end: '#dca98d', neckStroke: '#aa8373', neckShade: '#bc907c', faceStroke: '#ac8474' },
  { start: '#d19f8b', end: '#c98f78', neckStroke: '#9c6f63', neckShade: '#ac7b6b', faceStroke: '#9e7064' },
  { start: '#c38c7d', end: '#b97968', neckStroke: '#905f57', neckShade: '#9f685d', faceStroke: '#916058' }
];

const HAIRS = [
  { top: '#645469', mid: '#38243f', dark: '#2c1d36', sheen: '#a59ca9' },
  { top: '#9789c8', mid: '#7a68b8', dark: '#594c89', sheen: '#c3bbdf' },
  { top: '#74958f', mid: '#4d7770', dark: '#3b5658', sheen: '#afc2bf' },
  { top: '#7e6273', mid: '#59364b', dark: '#432a3f', sheen: '#b4a5ae' },
  { top: '#e196bc', mid: '#d879a9', dark: '#99577e', sheen: '#edc3d8' },
  { top: '#c7b58c', mid: '#b7a06b', dark: '#837254', sheen: '#dfd4bc' },
  { top: '#a4766c', mid: '#8a4f43', dark: '#643b39', sheen: '#cab0aa' },
  { top: '#515a70', mid: '#202b48', dark: '#1c223c', sheen: '#9ba0ad' },
  { top: '#d37f64', mid: '#c65b38', dark: '#8d4332', sheen: '#e5b5a5' },
  { top: '#8db2bd', mid: '#6d9caa', dark: '#516f7f', sheen: '#bdd2d9' },
  { top: '#bb8091', mid: '#a85c72', dark: '#794359', sheen: '#d8b6c0' },
  { top: '#ecb9b5', mid: '#e6a5a0', dark: '#a37578', sheen: '#f4d7d4' },
  { top: '#c8e0f1', mid: '#b9d7ed', dark: '#8497ad', sheen: '#e0edf7' },
  { top: '#6ec4a8', mid: '#449e83', dark: '#2d6e5d', sheen: '#b5e8d8' },
  { top: '#f0b86e', mid: '#d99341', dark: '#946229', sheen: '#fae0b6' },
  { top: '#9f82db', mid: '#7857bd', dark: '#513987', sheen: '#d5c6f5' }
];

const OUTFITS = [
  { top: '#a794d4', bot: '#8b72c7', stroke: '#635090', seam: '#a895d5', accent: '#b9d7ed' },
  { top: '#dfb979', bot: '#d5a34f', stroke: '#937140', seam: '#e0ba7b', accent: '#f1e0c8' },
  { top: '#98a5d5', bot: '#7788c8', stroke: '#555f90', seam: '#99a6d6', accent: '#9586c6' },
  { top: '#e4cda0', bot: '#dcbd82', stroke: '#988262', seam: '#e5cea1', accent: '#b8b0a2' },
  { top: '#88bbc8', bot: '#62a6b6', stroke: '#477384', seam: '#89bcc8', accent: '#202b48' },
  { top: '#cb988b', bot: '#bb7766', stroke: '#825450', seam: '#cc998c', accent: '#38243f' },
  { top: '#79899d', bot: '#4f647e', stroke: '#3b475f', seam: '#7b8b9e', accent: '#e6a5a0' },
  { top: '#eba9c1', bot: '#e58eae', stroke: '#9e637f', seam: '#ecaac2', accent: '#a17269' },
  { top: '#8fd1ae', bot: '#5fb68a', stroke: '#3c7a5b', seam: '#a4dec0', accent: '#244736' },
  { top: '#7ec7eb', bot: '#4ea7d9', stroke: '#357399', seam: '#a0daf5', accent: '#1d2d4f' }
];

const EYES = [
  { main: '#49315f', light: '#9b8ea7', pupil: '#312244' },
  { main: '#b07c35', light: '#d4b790', pupil: '#6a4b2d' },
  { main: '#327d69', light: '#8eb8ad', pupil: '#254c4a' },
  { main: '#8a6bba', light: '#bfaed9', pupil: '#554277' },
  { main: '#3c3b48', light: '#94939a', pupil: '#2a2738' },
  { main: '#a34d70', light: '#cc9db0', pupil: '#63314e' },
  { main: '#4771a8', light: '#9ab1cf', pupil: '#30456d' },
  { main: '#986044', light: '#c6a898', pupil: '#5d3c36' },
  { main: '#5c7d45', light: '#a5b899', pupil: '#3c4c36' },
  { main: '#386b78', light: '#92aeb5', pupil: '#284252' }
];

const HAIR_PINS = ['✦', '★', '❀', '♡', '♢', '♧', '✧'];

function buildAnimePortraitSVG(c) {
  const num = parseInt(String(c.id).replace(/\D+/g, ''), 10) || 101;
  const seed = hashStr(`${c.id}-${c.name}-${c.species}`);
  const baseCol = c.color || '#b8d8ff';
  const auraCore = mixHex(baseCol, '#ffffff', 0.42);
  const rimCol = mixHex(baseCol, '#ffffff', 0.28);

  const bgTop = mixHex('#23203d', baseCol, 0.22);
  const bgBot = mixHex('#18142b', baseCol, 0.12);

  const skin = SKINS[(seed + num * 3) % SKINS.length];
  const hair = HAIRS[(seed + num * 5) % HAIRS.length];
  const outfit = OUTFITS[(seed + num * 7) % OUTFITS.length];
  const eye = EYES[(seed + num * 11) % EYES.length];

  const streakColor = outfit.accent;
  const pinSymbol = HAIR_PINS[(seed + num) % HAIR_PINS.length];
  const pinFill = mixHex(outfit.stroke, '#ffffff', 0.15);

  const sp = `${c.group || ''} ${c.species || ''}`.toLowerCase();
  const isTech = sp.includes('tecnolog') || c.emoji === '🤖' || c.emoji === '👾' || c.emoji === '⚡';
  const isCosmos = sp.includes('cosmos') || sp.includes('estrell') || sp.includes('dimens') || c.emoji === '🪐' || c.emoji === '🌙' || c.emoji === '🌟';
  const isWinged = sp.includes('cielos') || sp.includes('santuar') || c.emoji === '🪽' || (seed % 7 === 0);
  const isAnimalEars = (sp.includes('pradera') || sp.includes('jard') || sp.includes('cráter') || c.emoji === '💖') && (seed % 3 === 1);
  const hasHalo = (sp.includes('santuar') || sp.includes('magia') || sp.includes('abismo')) && (seed % 2 === 0);

  // Background Pattern
  const bgStyle = isTech ? 1 : isCosmos ? 0 : (seed % 3);
  let bgDecor = '';
  const rot1 = 6 + (num % 9);
  const rot2 = -(rot1 * 0.8).toFixed(1);
  if (bgStyle === 0) {
    bgDecor = `
      <circle cx="120" cy="130" r="96" fill="url(#auraGrad)" opacity="0.55"/>
      <ellipse cx="120" cy="136" rx="102" ry="34" transform="rotate(${rot1} 120 136)" fill="none" stroke="${rimCol}" stroke-width="1.6" stroke-dasharray="6 5" opacity="0.65"/>
      <ellipse cx="120" cy="136" rx="82" ry="26" transform="rotate(${rot2} 120 136)" fill="none" stroke="${outfit.accent}" stroke-width="1.2" opacity="0.55"/>
      <g fill="#ffffff" opacity="0.85">
        <circle cx="34" cy="46" r="2.2"/><circle cx="204" cy="54" r="2.5"/><circle cx="46" cy="212" r="1.8"/><circle cx="196" cy="198" r="2"/><circle cx="164" cy="34" r="1.6"/><circle cx="68" cy="30" r="1.4"/>
      </g>`;
  } else if (bgStyle === 1) {
    bgDecor = `
      <polygon points="120,22 206,72 206,188 120,238 34,188 34,72" fill="url(#auraGrad)" opacity="0.35" stroke="${rimCol}" stroke-width="1.5"/>
      <polygon points="120,36 192,78 192,182 120,224 48,182 48,78" fill="none" stroke="${outfit.accent}" stroke-width="1.2" stroke-dasharray="10 6" opacity="0.65"/>
      <path d="M24 92 H52 L64 80 M216 164 H188 L176 176 M28 178 H58 M212 86 H182" fill="none" stroke="${auraCore}" stroke-width="1.8" stroke-linecap="round" opacity="0.6"/>
      <circle cx="64" cy="80" r="3" fill="${baseCol}"/><circle cx="176" cy="176" r="3" fill="${outfit.accent}"/>`;
  } else {
    bgDecor = `
      <circle cx="120" cy="132" r="96" fill="url(#auraGrad)" opacity="0.55"/>
      <path d="M18 175 C56 125, 184 215, 222 145" fill="none" stroke="${auraCore}" stroke-width="3" stroke-linecap="round" opacity="0.45"/>
      <path d="M24 85 C74 40, 166 110, 216 58" fill="none" stroke="${outfit.accent}" stroke-width="2.2" stroke-linecap="round" opacity="0.45"/>
      <circle cx="44" cy="60" r="8" fill="${baseCol}" opacity="0.24"/>
      <circle cx="194" cy="196" r="10" fill="${outfit.accent}" opacity="0.22"/>`;
  }

  // Optional Back Wings / Halo / Headphones
  let backAcc = '';
  if (isWinged) {
    const wingFill = mixHex(baseCol, '#ffffff', 0.55);
    backAcc += `
      <path d="M76 164 C28 134, 16 170, 42 190 C28 202, 44 222, 68 214 L84 202 Z" fill="${wingFill}" stroke="#8ea3ae" stroke-width="2" opacity="0.9"/>
      <path d="M164 164 C212 134, 224 170, 198 190 C212 202, 196 222, 172 214 L156 202 Z" fill="${wingFill}" stroke="#8ea3ae" stroke-width="2" opacity="0.9"/>`;
  }
  if (hasHalo) {
    backAcc += `
      <ellipse cx="120" cy="40" rx="34" ry="8" fill="none" stroke="#ffe799" stroke-width="3" opacity="0.9"/>
      <ellipse cx="120" cy="40" rx="34" ry="8" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.7"/>`;
  }
  if (isTech) {
    backAcc += `
      <path d="M52 104 C52 54, 188 54, 188 104" fill="none" stroke="${outfit.stroke}" stroke-width="5" stroke-linecap="round"/>
      <rect x="44" y="96" width="12" height="28" rx="6" fill="${baseCol}" stroke="#ffffff" stroke-width="1.5"/>
      <rect x="184" y="96" width="12" height="28" rx="6" fill="${baseCol}" stroke="#ffffff" stroke-width="1.5"/>`;
  }
  if (isAnimalEars) {
    backAcc += `
      <path d="M68 78 L54 38 L92 60 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M70 72 L60 46 L86 62 Z" fill="#f7b2c4" opacity="0.75"/>
      <path d="M172 78 L186 38 L148 60 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M170 72 L180 46 L154 62 Z" fill="#f7b2c4" opacity="0.75"/>`;
  }

  // Back Hair Styles (8 variations matching EG-001..EG-100)
  const hairStyle = (seed + num) % 8;
  let backHair = '';
  if (hairStyle === 0) {
    backHair = `<path d="M62 74 C44 114, 58 150, 46 184 C38 206, 50 226, 68 236 L172 236 C190 226, 202 206, 194 184 C182 150, 196 114, 178 74 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2.2" stroke-linejoin="round"/>`;
  } else if (hairStyle === 1) {
    backHair = `
      <path d="M68 82 C30 92, 20 170, 42 230 C56 224, 68 184, 72 132 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M172 82 C210 92, 220 170, 198 230 C184 224, 172 184, 168 132 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="66" cy="84" r="7" fill="${outfit.accent}" stroke="#fff" stroke-width="1.5"/>
      <circle cx="174" cy="84" r="7" fill="${outfit.accent}" stroke="#fff" stroke-width="1.5"/>
      <path d="M66 64 C56 105, 58 145, 72 162 L168 162 C182 145, 184 105, 174 64 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2.2" stroke-linejoin="round"/>`;
  } else if (hairStyle === 2) {
    backHair = `<path d="M62 72 C46 112, 50 156, 74 166 L166 166 C190 156, 194 112, 178 72 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2.2" stroke-linejoin="round"/>`;
  } else if (hairStyle === 3) {
    backHair = `
      <path d="M152 48 C196 42, 214 114, 194 218 C178 194, 174 136, 152 96 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2.2" stroke-linejoin="round"/>
      <rect x="145" y="44" width="14" height="10" rx="5" transform="rotate(24 152 49)" fill="${outfit.accent}" stroke="#fff" stroke-width="1.4"/>
      <path d="M66 66 C56 108, 60 146, 74 158 L166 158 C180 146, 184 108, 174 66 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2.2" stroke-linejoin="round"/>`;
  } else if (hairStyle === 4) {
    backHair = `
      <path d="M66 68 C54 114, 58 164, 72 184 L168 184 C180 164, 184 114, 174 68 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2.2" stroke-linejoin="round"/>
      <g stroke="${hair.dark}" stroke-width="2.2" stroke-linejoin="round">
        <ellipse cx="166" cy="134" rx="12" ry="11" fill="url(#hairGrad)"/>
        <ellipse cx="168" cy="152" rx="11" ry="10" fill="url(#hairGrad)"/>
        <ellipse cx="169" cy="170" rx="10" ry="10" fill="url(#hairGrad)"/>
        <ellipse cx="170" cy="188" rx="9" ry="9" fill="url(#hairGrad)"/>
        <path d="M164 198 L170 220 L178 198 Z" fill="url(#hairGrad)"/>
        <rect x="163" y="194" width="14" height="6" rx="3" fill="${outfit.accent}"/>
      </g>`;
  } else if (hairStyle === 5) {
    backHair = `<path d="M68 68 C58 98, 62 126, 74 140 L166 140 C178 126, 182 98, 172 68 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2.2" stroke-linejoin="round"/>`;
  } else if (hairStyle === 6) {
    backHair = `<path d="M56 84 C36 96, 36 130, 52 146 C38 164, 48 192, 72 196 L168 196 C192 192, 202 164, 188 146 C204 130, 204 96, 184 84 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2.2" stroke-linejoin="round"/>`;
  } else {
    backHair = `<path d="M62 72 C52 126, 52 184, 62 238 L178 238 C188 184, 188 126, 178 72 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2.2" stroke-linejoin="round"/>`;
  }

  // Collar / Outfit Detail (5 variations)
  const collarStyle = (seed + num * 2) % 5;
  let collarSvg = '';
  if (collarStyle === 0) {
    collarSvg = `
      <path d="M90 182 L120 202 L150 182 L144 198 L120 212 L96 198 Z" fill="#ffffff" opacity="0.92" stroke="${outfit.stroke}" stroke-width="1.6"/>
      <path d="M104 202 L120 210 L104 218 Z M136 202 L120 210 L136 218 Z" fill="${outfit.accent}" stroke="${outfit.stroke}" stroke-width="1.4"/>
      <circle cx="120" cy="210" r="5" fill="${baseCol}" stroke="#fff" stroke-width="1.2"/>`;
  } else if (collarStyle === 1) {
    collarSvg = `
      <path d="M82 184 L120 224 L158 184 L146 180 L120 206 L94 180 Z" fill="${outfit.seam}" stroke="${outfit.stroke}" stroke-width="1.8"/>
      <path d="M112 208 L120 232 L128 208 Z" fill="${outfit.accent}" stroke="${outfit.stroke}" stroke-width="1.2"/>`;
  } else if (collarStyle === 2) {
    collarSvg = `<path d="M78 192 C92 178, 106 180, 114 204 L126 204 C134 180, 148 178, 162 192 L152 222 L120 212 L88 222 Z" fill="${outfit.accent}" stroke="${outfit.stroke}" stroke-width="1.8"/>`;
  } else if (collarStyle === 3) {
    collarSvg = `
      <path d="M88 184 Q100 198 110 188 Q120 200 130 188 Q140 198 152 184" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.9"/>
      <circle cx="120" cy="206" r="6" fill="${baseCol}" stroke="#fff" stroke-width="1.5"/>`;
  } else {
    collarSvg = `
      <path d="M84 180 C100 196, 140 196, 156 180 C162 194, 154 210, 120 210 C86 210, 78 194, 84 180 Z" fill="${outfit.accent}" stroke="${outfit.stroke}" stroke-width="1.8"/>
      <path d="M126 204 L142 238 L124 238 L116 208 Z" fill="${outfit.accent}" stroke="${outfit.stroke}" stroke-width="1.6"/>`;
  }

  // Eyes & Expressions
  const eyeStyle = (seed + num * 3) % 4; // 0: tall bright, 1: medium, 2: soft sweet, 3: cheerful wink
  const eyeScale = eyeStyle === 2 ? 0.78 : eyeStyle === 1 ? 0.9 : 1.02;
  const rx = 11, ry = +(12 * eyeScale).toFixed(2);
  const irisRy = +(11 * eyeScale).toFixed(2);
  const lightRy = +(7 * eyeScale).toFixed(2);

  const renderOpenEye = (tx) => `
    <g transform="translate(${tx},124)">
      <ellipse cx="0" cy="1" rx="${rx}" ry="${ry}" fill="#ffffff"/>
      <ellipse cx="0" cy="1.5" rx="8.5" ry="${irisRy}" fill="${eye.main}"/>
      <ellipse cx="0" cy="3.5" rx="6.5" ry="${lightRy}" fill="${eye.light}" opacity="0.65"/>
      <circle cx="0" cy="0.5" r="4.2" fill="${eye.pupil}"/>
      <circle cx="-3.6" cy="-3.8" r="3" fill="#ffffff"/>
      <circle cx="3.2" cy="4.2" r="1.6" fill="#ffffff" opacity="0.9"/>
      ${eyeStyle === 2
        ? `<path d="M-12,-2 Q0,-9 12,-2" fill="none" stroke="#321e38" stroke-width="3.2" stroke-linecap="round"/>`
        : `<path d="M-13,-4 Q0,-15 13,-4" fill="none" stroke="#321e38" stroke-width="3.2" stroke-linecap="round"/>`}
      <path d="M-11,-3 L-14,-6 M11,-3 L14,-6" fill="none" stroke="#321e38" stroke-width="1.8" stroke-linecap="round"/>
    </g>`;

  const rightEye = eyeStyle === 3
    ? `<g transform="translate(142,124)">
        <path d="M-11,2 Q0,-9 11,2" fill="none" stroke="#3c2640" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M9,-1 L14,-4" fill="none" stroke="#3c2640" stroke-width="2" stroke-linecap="round"/>
       </g>`
    : renderOpenEye(142);

  const browY = eyeStyle === 2 ? 103.5 : eyeStyle === 3 ? 99 : 102;
  const mouthStyle = (seed + num) % 3;
  const mouthSvg = mouthStyle === 0
    ? `<path d="M113 151 Q120 157 127 151" fill="none" stroke="#b35c75" stroke-width="2.2" stroke-linecap="round"/>`
    : mouthStyle === 1
      ? `<path d="M113 150 Q120 159 127 150 Z" fill="#e67e96" stroke="#a64d68" stroke-width="1.6" stroke-linejoin="round"/>`
      : `<path d="M114 152 Q120 155 126 152" fill="none" stroke="#b35c75" stroke-width="2" stroke-linecap="round"/>`;

  // Front Bangs (4 styles)
  const bangStyle = (seed + num * 4) % 4;
  let bangsPath = '';
  if (bangStyle === 0) {
    bangsPath = `<path d="M68 86 C74 44, 166 44, 172 86 C164 98, 152 104, 144 88 C134 108, 126 112, 120 92 C112 112, 102 108, 94 88 C84 102, 74 96, 68 86 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2.1" stroke-linejoin="round"/>`;
  } else if (bangStyle === 1) {
    bangsPath = `<path d="M68 86 C76 42, 164 42, 172 86 C154 96, 134 104, 114 96 C94 104, 78 96, 68 86 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2.1" stroke-linejoin="round"/>`;
  } else if (bangStyle === 2) {
    bangsPath = `<path d="M68 88 C74 42, 166 42, 172 88 C162 104, 142 100, 130 84 C118 106, 98 112, 82 96 C74 98, 70 94, 68 88 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2.1" stroke-linejoin="round"/>`;
  } else {
    bangsPath = `<path d="M68 88 C76 44, 164 44, 172 88 C158 106, 140 104, 126 86 C114 104, 92 102, 78 86 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2.1" stroke-linejoin="round"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 280" width="240" height="280" role="img" aria-label="${c.name} (${c.id})">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stop-color="${bgTop}"/>
      <stop offset="100%" stop-color="${bgBot}"/>
    </linearGradient>
    <radialGradient id="auraGrad" cx="50%" cy="46%" r="54%">
      <stop offset="0%" stop-color="${auraCore}" stop-opacity="0.75"/>
      <stop offset="65%" stop-color="${baseCol}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${baseCol}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="hairGrad" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0%" stop-color="${hair.top}"/>
      <stop offset="55%" stop-color="${hair.mid}"/>
      <stop offset="100%" stop-color="${hair.dark}"/>
    </linearGradient>
    <linearGradient id="outfitGrad" x1="0" y1="0" x2="0.8" y2="1">
      <stop offset="0%" stop-color="${outfit.top}"/>
      <stop offset="100%" stop-color="${outfit.bot}"/>
    </linearGradient>
    <linearGradient id="skinGrad" x1="0.2" y1="0" x2="0.8" y2="1">
      <stop offset="0%" stop-color="${skin.start}"/>
      <stop offset="100%" stop-color="${skin.end}"/>
    </linearGradient>
    <clipPath id="frameClip">
      <rect x="0" y="0" width="240" height="280" rx="22"/>
    </clipPath>
  </defs>
  <g clip-path="url(#frameClip)">
    <rect width="240" height="280" fill="url(#bgGrad)"/>
    ${bgDecor}
    ${backAcc}
    ${backHair}
    <!-- Neck & Shoulders -->
    <path d="M106 160 L106 188 Q120 196 134 188 L134 160 Z" fill="${skin.end}" stroke="${skin.neckStroke}" stroke-width="1.8"/>
    <path d="M107 166 Q120 176 133 166 L133 175 Q120 184 107 175 Z" fill="${skin.neckShade}" opacity="0.55"/>
    <!-- Torso Outfit -->
    <path d="M62 278 C64 214, 78 186, 104 182 L136 182 C162 186, 176 214, 178 278 Z" fill="url(#outfitGrad)" stroke="${outfit.stroke}" stroke-width="2.4"/>
    <path d="M88 184 L82 278 M152 184 L158 278" fill="none" stroke="${outfit.seam}" stroke-width="2" opacity="0.5"/>
    ${collarSvg}
    <!-- Ears -->
    <ellipse cx="70" cy="126" rx="7" ry="11" fill="${skin.end}" stroke="${skin.faceStroke}" stroke-width="1.8"/>
    <ellipse cx="170" cy="126" rx="7" ry="11" fill="${skin.end}" stroke="${skin.faceStroke}" stroke-width="1.8"/>
    <!-- Face -->
    <path d="M72 106 C72 68, 168 68, 168 106 C168 144, 146 168, 120 168 C94 168, 72 144, 72 106 Z" fill="url(#skinGrad)" stroke="${skin.faceStroke}" stroke-width="2"/>
    <!-- Eyebrows -->
    <path d="M88 106 Q98 ${browY} 108 106" fill="none" stroke="#4d324e" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>
    <path d="M132 106 Q142 ${browY} 152 106" fill="none" stroke="#4d324e" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>
    ${renderOpenEye(98)}
    ${rightEye}
    <!-- Nose & Blush -->
    <circle cx="120" cy="139" r="1.2" fill="#c9898b" opacity="0.7"/>
    <ellipse cx="83" cy="139" rx="10" ry="5.5" fill="#f28fa2" opacity="0.42"/>
    <ellipse cx="157" cy="139" rx="10" ry="5.5" fill="#f28fa2" opacity="0.42"/>
    ${mouthSvg}
    <!-- Side Locks & Front Bangs -->
    <path d="M69 78 C62 108, 64 140, 76 158 C78 134, 78 108, 78 88 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2.1" stroke-linejoin="round"/>
    <path d="M171 78 C178 108, 176 140, 164 158 C162 134, 162 108, 162 88 Z" fill="url(#hairGrad)" stroke="${hair.dark}" stroke-width="2.1" stroke-linejoin="round"/>
    ${bangsPath}
    <path d="M84 74 Q102 64 114 70" fill="none" stroke="${hair.sheen}" stroke-width="3.2" stroke-linecap="round" opacity="0.6"/>
    <path d="M132 68 Q148 64 158 75" fill="none" stroke="${hair.sheen}" stroke-width="2.6" stroke-linecap="round" opacity="0.5"/>
    <path d="M134 62 Q144 82 140 102" fill="none" stroke="${streakColor}" stroke-width="3" stroke-linecap="round" opacity="0.85"/>
    <!-- Hair Accessory -->
    <g transform="translate(158, 72)">
      <circle cx="0" cy="0" r="13" fill="${pinFill}" stroke="#ffffff" stroke-width="1.6" opacity="0.92"/>
      <text x="0" y="5" text-anchor="middle" font-size="15" fill="${auraCore}" font-family="system-ui, sans-serif">${pinSymbol}</text>
    </g>
    <!-- Elemental Badge -->
    <g transform="translate(206, 246)">
      <circle cx="0" cy="0" r="18" fill="#17132b" fill-opacity="0.72" stroke="${rimCol}" stroke-width="1.5"/>
      <text x="0" y="6" text-anchor="middle" font-size="18">${c.emoji || '✨'}</text>
    </g>
    <!-- ID Tag -->
    <rect x="14" y="14" width="60" height="22" rx="11" fill="#131026" fill-opacity="0.72" stroke="${rimCol}" stroke-width="1"/>
    <text x="44" y="29" text-anchor="middle" font-size="10.5" font-weight="700" fill="#efe7ff" font-family="system-ui, sans-serif" letter-spacing="0.6">${c.id}</text>
  </g>
</svg>
`;
}

let updated = 0;
for (const c of catalog) {
  const num = parseInt(String(c.id).replace(/\D+/g, ''), 10) || 0;
  if (num >= 101) {
    const svg = buildAnimePortraitSVG(c);
    writeFileSync(resolve(`public/characters/${c.id}.svg`), svg, 'utf8');
    updated++;
  }
}

console.log(`Generados ${updated} retratos anime detallados (EG-101 a EG-250).`);
