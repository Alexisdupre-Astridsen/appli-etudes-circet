/* © 2026 Astridsen. Tous droits réservés. Logiciel confidentiel, toute copie, modification, diffusion ou rétro-ingénierie est interdite sans accord écrit d'Astridsen. */
/* Fabrique les illustrations de démonstration de JALON (assets/demo) : aucune vraie photo de site.
   Outil de développement, à lancer seulement pour changer les illustrations :
   node scripts/illustrations-demo.cjs assets/demo   (nécessite Playwright et Chromium) */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });

const W = 1200, H = 900;
const lerp = (a, b, t) => a + (b - a) * t;

/* Grain, vignette et mention : rendent l'image moins « dessin » sans prétendre être une vraie photo */
function habillage(w, h, sansMention) {
  return '<defs><filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7"/>' +
    '<feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0.10 0"/></filter>' +
    '<radialGradient id="vig" cx="50%" cy="48%" r="75%"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.38"/></radialGradient></defs>' +
    '<rect width="' + w + '" height="' + h + '" filter="url(#grain)"/><rect width="' + w + '" height="' + h + '" fill="url(#vig)"/>' +
    (sansMention ? '' : '<text x="' + (w - 18) + '" y="' + (h - 18) + '" font-family="Arial" font-size="20" fill="#fff" fill-opacity=".85" text-anchor="end">Illustration de démonstration</text>');
}
const svg = (w, h, corps, sansMention) => '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + corps + habillage(w, h, sansMention) + '</svg>';
const poly = (pts, fill, extra) => '<polygon points="' + pts.map((p) => p.join(',')).join(' ') + '" fill="' + fill + '"' + (extra || '') + '/>';
const rect = (x, y, w, h, fill, extra) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"' + (extra || '') + '/>';
const txt = (x, y, s, size, fill, extra) => '<text x="' + x + '" y="' + y + '" font-family="Arial, Helvetica, sans-serif" font-size="' + size + '" fill="' + fill + '"' + (extra || '') + '>' + s + '</text>';

/* ---------- Parking souterrain en perspective ---------- */
function parking(o) {
  const VX = 600, top = 300, bot = 450, bl = 470, br = 730;
  const sc = (s) => 1 - s * (1 - (br - bl) / W);
  const depth = (z) => z / (z + 3.2);
  let s = '<defs><linearGradient id="sol" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#8E8C86"/><stop offset="1" stop-color="#6F6E6A"/></linearGradient>' +
    '<linearGradient id="plaf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7E8081"/><stop offset="1" stop-color="#5F6162"/></linearGradient>' +
    '<linearGradient id="mg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#BEB9AE"/><stop offset="1" stop-color="#9F9A90"/></linearGradient>' +
    '<linearGradient id="md" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#D4CFC3"/><stop offset="1" stop-color="#A8A397"/></linearGradient></defs>';
  s += poly([[0, 0], [W, 0], [br, top], [bl, top]], 'url(#plaf)');
  s += poly([[0, H], [W, H], [br, bot], [bl, bot]], 'url(#sol)');
  s += poly([[0, 0], [bl, top], [bl, bot], [0, H]], 'url(#mg)');
  s += poly([[W, 0], [br, top], [br, bot], [W, H]], 'url(#md)');
  s += rect(bl, top, br - bl, bot - top, '#4A4B4C') + rect(bl + 70, top + 40, 120, 110, '#2E2F30');
  /* Bandeau de soubassement peint sur les murs */
  s += poly([[0, 760], [bl, 430], [bl, bot], [0, H]], '#5C6E86', ' opacity=".55"');
  s += poly([[W, 760], [br, 430], [br, bot], [W, H]], '#5C6E86', ' opacity=".55"');
  /* Allée : flèche et ligne médiane */
  for (let z = 0.3; z < 30; z += 2.2) {
    const a = depth(z), b = depth(z + 1.1);
    const ya = lerp(H, bot, a), yb = lerp(H, bot, b);
    const wa = 6 * sc(a), wb = 6 * sc(b);
    s += poly([[VX - wa, ya], [VX + wa, ya], [VX + wb, yb], [VX - wb, yb]], '#E9E4D2', ' opacity=".8"');
  }
  /* Places à droite : lignes perpendiculaires au mur, numéros peints */
  const nums = o.nums || [12, 13, 14, 15, 16, 17, 18, 19];
  const zs = [0, 2.6, 5.2, 7.8, 10.4, 13, 15.6, 18.2, 20.8];
  zs.forEach((z, i) => {
    const d = depth(z), k = sc(d);
    const xw = lerp(W, br, d), y = lerp(H, bot, d);
    if (o.boxes) return;
    s += '<line x1="' + xw + '" y1="' + y + '" x2="' + (xw - 430 * k) + '" y2="' + y + '" stroke="#F1EEE2" stroke-width="' + Math.max(1.5, 9 * k) + '"/>';
    if (i < 4) {
      const d2 = depth(zs[i + 1]), k2 = sc(d2), xm = lerp(xw, lerp(W, br, d2), 0.5), ym = lerp(y, lerp(H, bot, d2), 0.5), km = (k + k2) / 2;
      const yt = ym - 330 * km;
      s += txt(xm, yt, String(nums[i] || ''), Math.round(80 * km), '#2F3A4C', ' text-anchor="middle" font-weight="700"');
    }
  });
  if (o.boxes) {
    for (let i = 0; i < 6; i++) {
      const a = depth(zs[i] + 0.3), b = depth(zs[i + 1] - 0.3);
      const xa = lerp(W, br, a), xb = lerp(W, br, b), ya = lerp(H, bot, a), yb = lerp(H, bot, b);
      const ta = lerp(0, top, a) + (lerp(H, bot, a) - lerp(0, top, a)) * 0.25, tb = lerp(0, top, b) + (lerp(H, bot, b) - lerp(0, top, b)) * 0.25;
      s += poly([[xa, ta], [xb, tb], [xb, yb], [xa, ya]], i % 2 ? '#A9B3BC' : '#B7C0C8', ' stroke="#6E7882" stroke-width="2"');
      for (let r = 1; r < 8; r++) { const t = r / 8; s += '<line x1="' + xa + '" y1="' + lerp(ta, ya, t) + '" x2="' + xb + '" y2="' + lerp(tb, yb, t) + '" stroke="#8C96A0" stroke-width="' + 2 * sc(a) + '"/>'; }
      s += txt((xa + xb) / 2, lerp(ta, tb, 0.5) - 14 * sc(a), 'BOX ' + (nums[i] || ''), Math.round(34 * sc(a)), '#2F3A4C', ' text-anchor="middle" font-weight="700"');
    }
  }
  /* Poteaux côté gauche */
  [1.5, 7, 13.5, 21].forEach((z) => {
    const d = depth(z), k = sc(d), x = lerp(0, bl, d) + 140 * k, y = lerp(H, bot, d) - 30 * k, ht = (lerp(H, bot, d) - lerp(0, top, d));
    s += rect(x, y - ht + 10 * k, 70 * k, ht, '#CFCABE') + rect(x, y - ht * 0.28, 70 * k, ht * 0.06, '#E5B620') + rect(x + 70 * k, y - ht + 10 * k, 18 * k, ht, '#A29D92');
  });
  /* Néons au plafond */
  for (let z = 1; z < 26; z += 4.5) {
    const d = depth(z), k = sc(d), y = lerp(0, top, d) + 18 * k;
    s += rect(VX - 150 * k, y, 300 * k, 14 * k, '#F7F7EE') + '<rect x="' + (VX - 170 * k) + '" y="' + (y - 10 * k) + '" width="' + 340 * k + '" height="' + 34 * k + '" fill="#FFFFF2" opacity=".18"/>';
  }
  /* Chemin de câbles le long du mur droit */
  if (o.chemin) {
    const ep = o.chemin === 'gros' ? 1.6 : 1;
    s += poly([[W, 70], [br, top + 4], [br, top + 10], [W, 70 + 46 * ep]], '#A7ACAF', ' stroke="#7C8185" stroke-width="2"');
    s += poly([[W, 70 + 46 * ep], [br, top + 10], [br, top + 12], [W, 70 + 58 * ep]], '#8B9094');
    for (let c = 0; c < (o.cables || 4); c++) {
      const y0 = 74 + c * 9 * ep;
      s += '<path d="M ' + W + ' ' + y0 + ' L ' + br + ' ' + (top + 5 + c * 1.2) + '" stroke="' + (c % 3 === 2 ? '#3B3B3B' : '#1E1E1E') + '" stroke-width="' + 7 * ep + '" fill="none" stroke-linecap="round"/>';
    }
    for (let z = 0.2; z < 24; z += 2.4) {
      const d = depth(z), x = lerp(W, br, d), y = lerp(70, top + 4, d), k = sc(d);
      s += rect(x - 4 * k, lerp(0, top, d), 8 * k, y - lerp(0, top, d) + 8 * k, '#7C8185');
    }
  }
  if (o.borne) s += rect(1050, 520, 60, 170, '#E9E9E4', ' stroke="#9A9A95" stroke-width="3"') + rect(1062, 545, 36, 30, '#2C7BE5') + rect(1074, 600, 12, 50, '#555');
  return s;
}

/* ---------- Accès parking : rampe et porte basculante ---------- */
function acces() {
  let s = '<defs><linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9DBBDA"/><stop offset="1" stop-color="#DCE7F1"/></linearGradient>' +
    '<linearGradient id="rampe" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#77746D"/><stop offset="1" stop-color="#2A2A2A"/></linearGradient></defs>';
  s += rect(0, 0, W, 200, 'url(#ciel)');
  s += rect(0, 140, W, 520, '#CFC8B8') + rect(0, 140, W, 24, '#A69F90');
  for (let i = 0; i < 6; i++) s += rect(60 + i * 190, 190, 120, 80, '#6C7B8C') + rect(60 + i * 190, 270, 120, 8, '#E9E4D8');
  s += rect(300, 360, 600, 330, '#1E1F20');
  s += poly([[300, 690], [900, 690], [800, 420], [400, 420]], 'url(#rampe)');
  for (let i = 0; i < 9; i++) { const t = i / 9; s += '<line x1="' + lerp(300, 400, t) + '" y1="' + lerp(690, 420, t) + '" x2="' + lerp(900, 800, t) + '" y2="' + lerp(690, 420, t) + '" stroke="#8C8981" stroke-width="' + (6 - 5 * t) + '"/>'; }
  /* Porte basculante relevée */
  s += rect(300, 360, 600, 70, '#B9C1C8', ' stroke="#7D868E" stroke-width="3"');
  for (let i = 1; i < 6; i++) s += '<line x1="300" y1="' + (360 + i * 12) + '" x2="900" y2="' + (360 + i * 12) + '" stroke="#8E979F" stroke-width="2"/>';
  /* Poutre de gabarit jaune et noire */
  s += '<defs><pattern id="zebre" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="30" height="60" fill="#F2C318"/><rect x="30" width="30" height="60" fill="#1D1D1D"/></pattern></defs>';
  s += rect(290, 312, 620, 44, 'url(#zebre)', ' stroke="#111" stroke-width="2"');
  s += '<circle cx="600" cy="262" r="42" fill="#fff" stroke="#D2232A" stroke-width="12"/>' + txt(600, 274, '2,10 m', 28, '#111', ' text-anchor="middle" font-weight="700"');
  /* Lecteur de badge sur potelet */
  s += rect(170, 520, 22, 260, '#5D6268') + rect(150, 470, 62, 90, '#2B2F33', ' rx="6"') + rect(160, 482, 42, 30, '#3A90D8', ' rx="4"') + '<circle cx="181" cy="535" r="8" fill="#9BE36A"/>';
  s += rect(0, 690, W, 210, '#8F8C84') + rect(0, 690, W, 12, '#BDB9AE');
  s += rect(940, 470, 150, 110, '#FFFFFF', ' stroke="#2C5FA8" stroke-width="6"') + txt(1015, 512, 'PARKING', 26, '#2C5FA8', ' text-anchor="middle" font-weight="700"') + txt(1015, 552, 'Résidents', 22, '#2C5FA8', ' text-anchor="middle"');
  return s;
}

/* ---------- Mur technique : coffret ---------- */
function murTechnique(contenu, sol) {
  let s = '<defs><linearGradient id="mur" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C9C3B6"/><stop offset="1" stop-color="#ABA597"/></linearGradient></defs>';
  s += rect(0, 0, W, H, 'url(#mur)');
  for (let y = 120; y < 760; y += 150) s += '<line x1="0" y1="' + y + '" x2="' + W + '" y2="' + y + '" stroke="#9E988B" stroke-width="2" opacity=".5"/>';
  for (let x = 80; x < W; x += 300) s += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="760" stroke="#9E988B" stroke-width="2" opacity=".35"/>';
  s += rect(0, 760, W, 140, sol || '#8A8780') + rect(0, 752, W, 10, '#6E6B64');
  return s + contenu;
}
function ccpc(ext) {
  let s = '';
  s += rect(0, 40, W, 40, '#A7ACAF', ' stroke="#7C8185" stroke-width="2"');
  for (let c = 0; c < 5; c++) s += rect(0, 46 + c * 6, W, 5, '#1E1E1E');
  [500, 560, 620].forEach((x) => { s += rect(x, 80, 26, 150, '#8E949A') + rect(x + 4, 80, 6, 150, '#A6ACB2'); });
  s += rect(400, 230, 400, 500, ext ? '#D9D6CF' : '#C9CCCF', ' stroke="#7E8287" stroke-width="5" rx="8"');
  s += rect(420, 250, 360, 460, ext ? '#E4E1DA' : '#D5D8DB', ' stroke="#9BA0A5" stroke-width="3" rx="4"');
  s += rect(750, 430, 16, 70, '#5B6066', ' rx="6"');
  s += '<polygon points="600,300 640,300 610,360 640,360 585,440 600,375 570,375" fill="#F2C318" stroke="#1D1D1D" stroke-width="4"/>';
  s += rect(500, 470, 200, 58, '#F4F4F0', ' stroke="#333" stroke-width="2"') + txt(600, 509, ext ? 'CCPC EXT.' : 'CCPC', 30, '#1D1D1D', ' text-anchor="middle" font-weight="700"');
  s += rect(500, 560, 200, 26, '#E5E2D8') + txt(600, 580, 'IRVE, ne pas ouvrir', 17, '#444', ' text-anchor="middle"');
  s += rect(560, 730, 80, 30, '#6E737A');
  if (!ext) s += poly([[0, 900], [140, 760], [160, 760], [30, 900]], '#EDE9DD');
  return murTechnique(s, ext ? '#6F6F6A' : undefined);
}
function terre() {
  let s = rect(330, 300, 540, 90, '#C17B3A', ' stroke="#8A5320" stroke-width="4" rx="6"');
  s += rect(330, 300, 540, 20, '#D8995C', ' rx="6"');
  s += '<defs><pattern id="vj" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="20" height="40" fill="#3A9A3A"/><rect x="20" width="20" height="40" fill="#E8D33A"/></pattern></defs>';
  [400, 500, 600, 700, 800].forEach((x, i) => {
    s += '<circle cx="' + x + '" cy="345" r="18" fill="#B9B9B9" stroke="#777" stroke-width="3"/><circle cx="' + x + '" cy="345" r="6" fill="#777"/>';
    s += '<path d="M ' + x + ' 360 C ' + x + ' 470, ' + (x + (i - 2) * 60) + ' 520, ' + (x + (i - 2) * 90) + ' 760" stroke="url(#vj)" stroke-width="' + (i === 2 ? 26 : 16) + '" fill="none"/>';
  });
  s += rect(470, 170, 260, 70, '#2E8B3E', ' rx="6"') + txt(600, 216, 'BARRETTE DE TERRE', 24, '#fff', ' text-anchor="middle" font-weight="700"');
  s += '<g transform="translate(600 120)"><line x1="0" y1="-30" x2="0" y2="0" stroke="#2E8B3E" stroke-width="6"/><line x1="-30" y1="0" x2="30" y2="0" stroke="#2E8B3E" stroke-width="6"/><line x1="-19" y1="12" x2="19" y2="12" stroke="#2E8B3E" stroke-width="6"/><line x1="-8" y1="24" x2="8" y2="24" stroke="#2E8B3E" stroke-width="6"/></g>';
  return murTechnique(s);
}

/* ---------- Parking extérieur ---------- */
function exterieur(v) {
  const hz = 430;
  let s = '<defs><linearGradient id="ciel2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86AEDB"/><stop offset="1" stop-color="#E2ECF4"/></linearGradient>' +
    '<linearGradient id="bit" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#55585C"/><stop offset="1" stop-color="#76797C"/></linearGradient></defs>';
  s += rect(0, 0, W, hz, 'url(#ciel2)');
  s += rect(80, 150, 640, hz - 150, '#E7DFCF') + rect(720, 210, 420, hz - 210, '#D5C8B0');
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) s += rect(105 + i * 68, 175 + j * 82, 36, 52, '#5E6E80');
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) s += rect(745 + i * 66, 235 + j * 82, 34, 50, '#5E6E80');
  const arbres = v ? [[60, 380, 70], [190, 360, 85], [1010, 370, 80], [1140, 385, 70]] : [[300, 370, 80], [860, 365, 90]];
  arbres.forEach((a) => { s += rect(a[0] - 8, a[1], 16, 70, '#6B4F35') + '<circle cx="' + a[0] + '" cy="' + (a[1] - 30) + '" r="' + a[2] + '" fill="#4F7F3A"/><circle cx="' + (a[0] - 25) + '" cy="' + (a[1] - 50) + '" r="' + a[2] * 0.6 + '" fill="#5F9446"/>'; });
  if (v) s += rect(0, hz - 50, W, 50, '#43743A', ' rx="20"');
  s += rect(0, hz, W, H - hz, 'url(#bit)');
  s += poly([[0, hz], [W, hz], [W, hz + 14], [0, hz + 14]], '#B7B3A8');
  /* Places en épi, perspective */
  for (let i = -6; i <= 7; i++) {
    const xb = 600 + i * 210, xh = 600 + i * 70;
    s += '<line x1="' + xh + '" y1="' + (hz + 20) + '" x2="' + xb + '" y2="' + (H - 60) + '" stroke="#F1EFE6" stroke-width="7"/>';
  }
  s += '<line x1="0" y1="' + (H - 60) + '" x2="' + W + '" y2="' + (H - 60) + '" stroke="#F1EFE6" stroke-width="9"/>';
  /* Coffret REMBT sur socle */
  s += rect(940, 340, 110, 170, '#DAD7CF', ' stroke="#8F8C85" stroke-width="4" rx="4"') + rect(930, 510, 130, 24, '#9C988E');
  s += '<polygon points="985,370 1005,370 990,400 1005,400 980,440 988,410 975,410" fill="#F2C318" stroke="#1D1D1D" stroke-width="2"/>' + txt(995, 470, 'REMBT', 20, '#333', ' text-anchor="middle" font-weight="700"');
  if (v) s += rect(170, 230, 10, 280, '#4C5157') + rect(150, 220, 70, 18, '#4C5157', ' rx="6"');
  return s;
}

/* ---------- Immeuble : entrée avec digicode ---------- */
function entree() {
  let s = rect(0, 0, W, H, '#D9CDB5');
  for (let y = 0; y < 780; y += 60) for (let x = (y / 60) % 2 ? -90 : 0; x < W; x += 180) s += rect(x, y, 176, 56, '#DED3BC', ' stroke="#C7BA9F" stroke-width="2"');
  s += rect(380, 160, 440, 620, '#3D3A36') + rect(400, 180, 400, 600, '#24292E');
  s += rect(420, 200, 170, 560, '#7F9CB3', ' opacity=".75"') + rect(610, 200, 170, 560, '#7F9CB3', ' opacity=".75"');
  s += rect(560, 420, 12, 120, '#C9C9C9') + rect(628, 420, 12, 120, '#C9C9C9');
  s += rect(860, 330, 130, 230, '#2C2F33', ' rx="8"') + rect(875, 345, 100, 56, '#A9C8A0') + txt(925, 382, '42', 30, '#1D2B1A', ' text-anchor="middle" font-weight="700"');
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) s += rect(880 + c * 32, 415 + r * 32, 24, 24, '#8C9196', ' rx="4"') + txt(892 + c * 32, 433 + r * 32, String([1, 2, 3, 4, 5, 6, 7, 8, 9, '*', 0, '#'][r * 3 + c]), 15, '#111', ' text-anchor="middle"');
  s += '<circle cx="925" cy="545" r="0" fill="none"/>' + rect(880, 580, 90, 60, '#1F5FA8', ' rx="8"') + txt(925, 618, 'VIGIK', 18, '#fff', ' text-anchor="middle" font-weight="700"');
  s += rect(860, 170, 120, 90, '#1F3E78', ' rx="6"') + txt(920, 232, '42', 52, '#fff', ' text-anchor="middle" font-weight="700"');
  s += rect(330, 780, 540, 40, '#B1A99A') + rect(300, 820, 600, 80, '#9D9586') + rect(0, 780, W, 120, '#8E877A', ' opacity=".55"');
  return s;
}

/* ---------- Pied de colonne ---------- */
function piedColonne() {
  let s = '';
  [470, 520, 570].forEach((x, i) => { s += '<path d="M ' + x + ' 0 L ' + x + ' 230" stroke="#151515" stroke-width="30"/>' + '<path d="M ' + (x + 160) + ' 900 C ' + (x + 160) + ' 820, ' + x + ' 820, ' + x + ' 700" stroke="#151515" stroke-width="' + (i === 1 ? 40 : 30) + '" fill="none"/>'; });
  s += rect(360, 230, 480, 470, '#BFC4C8', ' stroke="#6E747A" stroke-width="6" rx="6"');
  s += rect(380, 250, 440, 430, '#CDD1D5', ' stroke="#8E949A" stroke-width="3"');
  [440, 520, 600, 680].forEach((x) => { s += rect(x, 330, 50, 150, '#F2F2EE', ' stroke="#555" stroke-width="3" rx="4"') + rect(x + 15, 360, 20, 90, '#D19A3A'); });
  s += rect(420, 520, 360, 60, '#F4F4F0', ' stroke="#333" stroke-width="2"') + txt(600, 559, 'PIED DE COLONNE', 28, '#1D1D1D', ' text-anchor="middle" font-weight="700"');
  s += rect(460, 600, 280, 36, '#1C5FA8') + txt(600, 625, 'Enedis', 22, '#fff', ' text-anchor="middle" font-weight="700"');
  s += '<polygon points="600,262 630,262 608,300 630,300 590,346 600,310 580,310" fill="#F2C318" stroke="#1D1D1D" stroke-width="3"/>';
  return murTechnique(s, '#7D7A73');
}

/* ---------- Gaine palière ouverte ---------- */
function gaine() {
  let s = rect(0, 0, W, H, '#E8E2D6') + rect(0, 760, W, 140, '#8F6E4E');
  for (let x = 0; x < W; x += 90) s += '<line x1="' + x + '" y1="760" x2="' + (x - 40) + '" y2="900" stroke="#7A5C40" stroke-width="3"/>';
  s += rect(0, 740, W, 20, '#F5F2EA');
  s += rect(420, 60, 360, 690, '#6B4A31') + rect(436, 76, 328, 664, '#3B3936');
  ['#151515', '#262626', '#151515', '#303030'].forEach((c, i) => { s += rect(500 + i * 34, 76, 24, 664, c); });
  [190, 470].forEach((y) => {
    s += rect(560, y, 150, 130, '#BFC4C8', ' stroke="#6E747A" stroke-width="4" rx="4"') + txt(635, y + 74, 'S35', 30, '#333', ' text-anchor="middle" font-weight="700"');
    for (let k = 0; k < 3; k++) s += '<path d="M 710 ' + (y + 30 + k * 34) + ' C 740 ' + (y + 30 + k * 34) + ', 750 ' + (y + 40 + k * 34) + ', 760 ' + (y + 60 + k * 34) + '" stroke="#202020" stroke-width="10" fill="none"/>';
  });
  s += '<g transform="skewY(-8) translate(0 120)">' + rect(780, 60, 70, 690, '#7A563A') + rect(788, 300, 12, 70, '#C9C9C9', ' rx="4"') + '</g>';
  s += rect(130, 300, 200, 120, '#fff', ' stroke="#555" stroke-width="3"') + txt(230, 350, 'Étage 3', 30, '#222', ' text-anchor="middle" font-weight="700"') + txt(230, 390, 'Gaine technique', 20, '#444', ' text-anchor="middle"');
  return s;
}

/* ---------- Comptage : panneau de compteurs Linky ---------- */
function comptage() {
  let s = rect(0, 0, W, H, '#E6E0D2') + rect(140, 90, 920, 720, '#B88A5A', ' stroke="#7E5A36" stroke-width="6"');
  for (let y = 120; y < 800; y += 36) s += '<line x1="140" y1="' + y + '" x2="1060" y2="' + y + '" stroke="#A97C4E" stroke-width="2" opacity=".6"/>';
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
    const x = 190 + c * 220, y = 130 + r * 340;
    s += rect(x, y, 150, 210, '#C6E35A', ' stroke="#8FA53A" stroke-width="4" rx="10"') + rect(x + 22, y + 30, 106, 48, '#2E3A1E', ' rx="4"') + txt(x + 75, y + 63, String(1400 + r * 400 + c * 137) + ' kWh', 18, '#B5F07A', ' text-anchor="middle"');
    s += rect(x + 40, y + 100, 70, 14, '#DDE9B0', ' rx="6"') + rect(x + 20, y + 140, 110, 50, '#F3F3EE', ' stroke="#999" stroke-width="2"');
    s += rect(x + 30, y + 222, 90, 70, '#F4F4F0', ' stroke="#9A9A9A" stroke-width="3" rx="4"') + rect(x + 62, y + 236, 26, 34, '#2C7BE5', ' rx="3"');
    s += '<path d="M ' + (x + 75) + ' ' + (y + 292) + ' L ' + (x + 75) + ' ' + (y + 330) + '" stroke="#222" stroke-width="10"/>';
    s += rect(x + 35, y + 10, 80, 14, '#fff') + txt(x + 75, y + 22, 'Lot ' + (r * 4 + c + 11), 12, '#333', ' text-anchor="middle"');
  }
  return s;
}

/* ---------- Raccordement : façade, hall, comptage, sous-sol ---------- */
  function svgURL(w, h, corps) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' + corps +
      '<text x="' + (w - 16) + '" y="' + (h - 16) + '" font-family="Arial" font-size="20" fill="#fff" fill-opacity=".85" text-anchor="end">Illustration de démonstration</text></svg>');
  }
  function fenetres(x0, y0, cols, rows, dx, dy, w, h, c) { let s = ''; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) s += '<rect x="' + (x0 + i * dx) + '" y="' + (y0 + j * dy) + '" width="' + w + '" height="' + h + '" fill="' + c + '"/>'; return s; }
  const ILLUS = {
    facade: () => svgURL(1000, 720, '<defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8DB6E2"/><stop offset="1" stop-color="#D9E6F2"/></linearGradient></defs><rect width="1000" height="720" fill="url(#c)"/>' +
      '<rect x="60" y="150" width="330" height="330" fill="#E4D8C2"/>' + fenetres(85, 175, 5, 4, 62, 72, 34, 48, '#5E6E80') +
      '<rect x="390" y="90" width="320" height="390" fill="#F0E9DC"/>' + fenetres(415, 115, 5, 5, 60, 70, 34, 46, '#6A7A8C') +
      '<rect x="710" y="170" width="250" height="310" fill="#D8CAB2"/>' + fenetres(735, 195, 4, 4, 58, 68, 32, 44, '#5E6E80') +
      '<rect x="60" y="480" width="900" height="80" fill="#4E5D6C"/><rect x="90" y="495" width="160" height="65" fill="#9FB4C6"/><rect x="470" y="490" width="70" height="70" fill="#6B4A2F"/><rect x="620" y="495" width="200" height="65" fill="#9FB4C6"/>' +
      '<rect y="560" width="1000" height="160" fill="#55595E"/>' + [0, 1, 2, 3, 4].map((k) => '<rect x="' + (600 + k * 70) + '" y="590" width="40" height="120" fill="#E8E8E8" transform="skewX(-20)"/>').join('')),
    hall: () => svgURL(1000, 1333, '<rect width="1000" height="1333" fill="#E8E0CF"/><rect x="0" y="0" width="150" height="1333" fill="#6E4C30"/><rect x="330" y="0" width="34" height="1333" fill="#6E4C30"/><rect x="820" y="0" width="34" height="1333" fill="#6E4C30"/>' +
      '<rect x="400" y="210" width="180" height="260" rx="10" fill="#FAFAF6" stroke="#C9C4B8" stroke-width="4"/><rect x="600" y="200" width="95" height="150" fill="#C6E35A" stroke="#8FA53A" stroke-width="3"/>' +
      '<rect x="400" y="500" width="180" height="200" rx="8" fill="#F7F6F1" stroke="#C9C4B8" stroke-width="4"/><rect x="590" y="500" width="180" height="200" rx="8" fill="#F7F6F1" stroke="#C9C4B8" stroke-width="4"/>' +
      '<rect x="480" y="740" width="160" height="230" rx="10" fill="#DADAD4" stroke="#AFAFA8" stroke-width="4"/><rect x="545" y="970" width="30" height="363" fill="#C8C8C2"/><rect y="1180" width="1000" height="153" fill="#9A948A"/>'),
    comptage: () => svgURL(1000, 1333, '<rect width="1000" height="1333" fill="#8C8071"/><rect x="80" y="0" width="840" height="1333" fill="#B6A892"/>' +
      [0, 1, 2, 3, 4, 5].map((k) => '<path d="M' + (180 + k * 40) + ' 0 C ' + (200 + k * 40) + ' 200, ' + (260 + k * 30) + ' 260, ' + (300 + k * 25) + ' 420" stroke="#2D2D2D" stroke-width="10" fill="none"/>').join('') +
      '<rect x="560" y="370" width="190" height="330" fill="#C6E35A" stroke="#8FA53A" stroke-width="4"/><rect x="600" y="420" width="110" height="60" fill="#E9F3C8"/><rect x="560" y="700" width="190" height="130" fill="#F2F2EE" stroke="#BBB" stroke-width="3"/>' +
      '<rect x="180" y="620" width="300" height="200" fill="#F4F4F0" stroke="#BBB" stroke-width="3"/><rect y="1000" width="1000" height="333" fill="#7C7468"/>'),
    soussol: () => svgURL(1000, 1333, '<rect width="1000" height="1333" fill="#D8D2C8"/><rect width="1000" height="330" fill="#9C958A"/>' +
      '<rect x="0" y="250" width="1000" height="26" fill="#B07A4C"/><rect x="0" y="300" width="1000" height="18" fill="#7A7A7A"/><rect x="560" y="420" width="90" height="120" fill="#E6E6E2" stroke="#999" stroke-width="3"/>' +
      '<rect y="1100" width="1000" height="233" fill="#A7A196"/><rect x="420" y="760" width="160" height="300" fill="#BDB6AA"/>')
  };

/* ---------- Signatures (PNG transparent) ---------- */
const SIGN = {
  'sign-be': 'M40 140 C 60 40, 90 40, 95 120 S 130 170, 150 90 S 190 40, 205 120 C 215 160, 240 160, 260 110 C 275 70, 300 70, 310 120 L 330 100 C 360 80, 380 150, 420 120 C 450 100, 470 90, 520 105 M 120 160 L 470 150',
  'sign-enedis': 'M60 120 C 90 60, 140 60, 130 120 C 120 170, 70 160, 100 110 C 140 50, 190 160, 230 100 C 250 70, 270 150, 300 110 C 320 80, 340 130, 370 100 C 400 75, 430 140, 520 90',
  'sign-syndic': 'M50 150 L 90 60 L 120 150 M 70 115 L 110 115 M 150 140 C 170 80, 210 80, 200 130 C 195 160, 240 150, 260 100 C 280 60, 300 160, 340 110 C 360 90, 380 100, 400 120 C 420 140, 470 120, 540 80'
};

(async () => {
  const images = {
    'parking-acces': [W, H, acces()],
    'parking-ccpc': [W, H, ccpc(false)],
    'parking-ccpc-ext': [W, H, ccpc(true)],
    'parking-chemin': [W, H, parking({ chemin: 'gros', cables: 5, nums: [3, 4, 5, 6, 7, 8, 9, 10] })],
    'parking-travee': [W, H, parking({ chemin: true, cables: 3, nums: [21, 22, 23, 24, 25, 26, 27, 28] })],
    'parking-travee-2': [W, H, parking({ chemin: true, cables: 2, nums: [41, 42, 43, 44, 45, 46, 47, 48], borne: true })],
    'parking-box': [W, H, parking({ boxes: true, chemin: true, cables: 2, nums: [31, 32, 33, 34, 35, 36] })],
    'parking-ext': [W, H, exterieur(false)],
    'parking-ext-2': [W, H, exterieur(true)],
    'point-terre': [W, H, terre()],
    'immeuble-entree': [W, H, entree()],
    'pied-colonne': [W, H, piedColonne()],
    'gaine-paliere': [W, H, gaine()],
    'comptage-palier': [W, H, comptage()]
  };
  {
    const corps = (u) => decodeURIComponent(u.split(',')[1]).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').replace(/<text[^>]*>Illustration de démonstration<\/text>/, '');
    images['rac-facade'] = [1000, 720, corps(ILLUS.facade())];
    images['rac-hall'] = [1000, 1333, corps(ILLUS.hall())];
    images['rac-comptage'] = [1000, 1333, corps(ILLUS.comptage())];
    images['rac-soussol'] = [1000, 1333, corps(ILLUS.soussol())];
  }
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  let total = 0;
  for (const [nom, [w, h, corps]] of Object.entries(images)) {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent('<html><body style="margin:0">' + svg(w, h, corps) + '</body></html>');
    const f = path.join(OUT, nom + '.jpg');
    await page.screenshot({ path: f, type: 'jpeg', quality: 72, clip: { x: 0, y: 0, width: w, height: h } });
    const n = fs.statSync(f).size; total += n;
    console.log(nom.padEnd(18), w + 'x' + h, Math.round(n / 1024) + ' Ko');
  }
  for (const [nom, d] of Object.entries(SIGN)) {
    await page.setViewportSize({ width: 600, height: 200 });
    await page.setContent('<html><body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" width="600" height="200"><path d="' + d + '" stroke="#1B2A6B" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></body></html>');
    const f = path.join(OUT, nom + '.png');
    await page.screenshot({ path: f, type: 'png', omitBackground: true, clip: { x: 0, y: 0, width: 600, height: 200 } });
    const n = fs.statSync(f).size; total += n;
    console.log(nom.padEnd(18), '600x200', Math.round(n / 1024) + ' Ko');
  }
  console.log('Total', Math.round(total / 1024) + ' Ko');
  await browser.close();
})();
