/* © 2026 Astridsen. Tous droits réservés. Logiciel confidentiel, toute copie, modification, diffusion ou rétro-ingénierie est interdite sans accord écrit d'Astridsen. */
/* JALON by Astridsen : annotation des photos, dessin des synoptiques, signature.
   Les annotations sont des objets vectoriels (coordonnées sur une largeur de 1000) :
   elles restent modifiables sur téléphone comme sur ordinateur et s'impriment nettes.
   Trois modes : « existant » (légendes), « projete » (câbles, coffrets, légendes), « schema » (synoptique). */
(function () {
  'use strict';
  const SONDE = window.SONDE, U = SONDE.util, esc = U.esc;
  const W = 1000, FS = 24, PAD = 10;
  const ROUGE = '#E3262B', BLEU = '#1E88E5', MAGENTA = '#E0229B';
  const COULEURS = [[ROUGE, 'Rouge'], [BLEU, 'Bleu'], [MAGENTA, 'Magenta'], ['#F5C400', 'Jaune'], ['#1B9E4B', 'Vert'], ['#FFFFFF', 'Blanc'], ['#111111', 'Noir']];
  const EPAIS = [[4, 'Fin'], [7, 'Moyen'], [12, 'Épais']];
  const OUTILS = {
    select: ['Sélection', '<path d="M5 3l13 8-6 1.5L9 19z"/>'],
    legende: ['Écrire', '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'],
    texte: ['Texte', '<rect x="3" y="5" width="18" height="12" rx="1"/><path d="M7 9h10M7 13h6"/>'],
    fleche: ['Flèche', '<path d="M4 20L19 5M10 5h9v9"/>'],
    trait: ['Trait libre', '<path d="M3 17c3-6 6 2 9-4s5-6 9-3"/>'],
    ligne: ['Ligne', '<path d="M4 20L20 4"/>'],
    cable: ['Câble', '<path d="M3 6h9v12h9"/><circle cx="3" cy="6" r="1.5"/><circle cx="21" cy="18" r="1.5"/>'],
    repere: ['Repère', '<circle cx="7" cy="17" r="3"/><path d="M9 15l4-4"/><rect x="13" y="4" width="8" height="7"/>'],
    croix: ['Croix', '<path d="M5 5l14 14M19 5L5 19"/>'],
    rond: ['Rond', '<circle cx="12" cy="12" r="8"/>'],
    cadre: ['Carré', '<rect x="4" y="5" width="16" height="14"/>']
  };
  const MODES = {
    existant: { outils: ['select', 'legende', 'trait', 'ligne', 'rond', 'cadre', 'fleche', 'repere'], defaut: 'legende', couleur: BLEU, palette: false },
    projete: { outils: ['select', 'legende', 'trait', 'ligne', 'rond', 'cadre', 'croix', 'repere', 'fleche'], defaut: 'trait', couleur: ROUGE, palette: 'Coffrets' },
    schema: { outils: ['select', 'cable', 'legende', 'trait', 'ligne', 'rond', 'cadre'], defaut: 'cable', couleur: BLEU, palette: 'Symboles' }
  };
  const ico = (p) => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  const SYMB = () => SONDE.SYMBOLES_RAC || [];
  const symb = (k) => SYMB().find((s) => s.k === k) || { k: k, lib: k, forme: 'coffret', art: [] };

  /* ---------- Rendu ---------- */
  const f1 = (n) => Math.round(n * 10) / 10;
  function lignes(t) { return String(t || '').split('\n'); }
  function largeurEstimee(t, fs, gras) { return Math.max(...lignes(t).map((l) => l.length)) * fs * (gras ? 0.58 : 0.54); }
  function tspans(t, x, fs) { return lignes(t).map((l, k) => '<tspan x="' + f1(x) + '" dy="' + esc((k === 0 ? 0 : f1(fs * 1.22))) + '">' + (esc(l) || ' ') + '</tspan>').join(''); }
  function pointeFleche(x1, y1, x2, y2, w) {
    const a = Math.atan2(y2 - y1, x2 - x1), L = Math.max(20, w * 3.4);
    const p = (da) => f1(x2 - L * Math.cos(a + da)) + ',' + f1(y2 - L * Math.sin(a + da));
    return { pts: f1(x2) + ',' + f1(y2) + ' ' + p(0.42) + ' ' + p(-0.42), bx: x2 - L * 0.8 * Math.cos(a), by: y2 - L * 0.8 * Math.sin(a) };
  }
  function boiteTexte(o) { const fs = o.fs || (o.t === 'legende' ? 28 : FS); return { fs: fs, w: largeurEstimee(o.txt, fs, o.g) + 2 * PAD + 6, h: lignes(o.txt).length * fs * 1.22 + 2 * PAD - fs * 0.22 }; }
  function bbox(o) {
    if (o.t === 'trait' || o.t === 'cable') { const xs = o.pts.map((p) => p[0]), ys = o.pts.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
    if (o.t === 'texte') { const b = boiteTexte(o); return [o.x, o.y, o.x + (o.lw || b.w), o.y + b.h]; }
    if (o.t === 'legende') { const b = boiteTexte(o); return [Math.min(o.x, o.ax), Math.min(o.y, o.ay), Math.max(o.x + b.w, o.ax), Math.max(o.y + b.h, o.ay)]; }
    if (o.t === 'repere') return [o.x - 14, o.y - 64, o.x + 70, o.y + 14];
    return [Math.min(o.x1, o.x2), Math.min(o.y1, o.y2), Math.max(o.x1, o.x2), Math.max(o.y1, o.y2)];
  }
  const aBoite = (o) => ['equip', 'boite', 'cadre', 'rond'].indexOf(o.t) >= 0;
  function libCable(o) { return o.type ? o.type.replace(/^AR2V/, 'Ar2v') + (o.long ? '/' + String(o.long).replace('.', ',') + 'm' : '') : (o.lib || ''); }

  /* Pictogrammes d'équipement (coffrets, distributeurs, comptages) */
  function picto(o, di) {
    const r = bbox(o), x = r[0], y = r[1], w = Math.max(20, r[2] - r[0]), h = Math.max(20, r[3] - r[1]);
    const s = symb(o.k), forme = s.forme, sc = o.pose ? ROUGE : '#4A4A4A';
    const lib = o.lib != null ? o.lib : s.lib;
    const fs = Math.max(13, Math.min(30, Math.min(w / 5.2, h / 3.2)));
    const rect = (xx, yy, ww, hh, f, st, sw, rx) => '<rect x="' + f1(xx) + '" y="' + f1(yy) + '" width="' + f1(ww) + '" height="' + f1(hh) + '"' + (rx ? ' rx="' + esc(rx) + '"' : '') + ' fill="' + esc(f) + '"' + (st ? ' stroke="' + esc(st) + '" stroke-width="' + esc((sw || 2)) + '"' : '') + '/>';
    const texte = (cx, cy, t, taille, coul, gras) => { const L = lignes(t); const y0 = cy - (L.length - 1) * taille * 0.61 + taille * 0.35;
      return '<text x="' + f1(cx) + '" y="' + f1(y0) + '" font-size="' + f1(taille) + '" text-anchor="middle" fill="' + (coul || '#111') + '"' + (gras ? ' font-weight="700"' : '') + ' font-family="Barlow, Arial, sans-serif">' + tspans(t, cx, taille) + '</text>'; };
    let g = '';
    switch (forme) {
      case 'distrib':
        g = rect(x, y, w, h, '#F7F7F4', sc, 3, 6) + rect(x + w * 0.08, y + h * 0.04, w * 0.84, h * 0.07, '#D6D6D0') + rect(x + w * 0.08, y + h * 0.89, w * 0.84, h * 0.07, '#D6D6D0') + texte(x + w / 2, y + h / 2, lib, fs);
        break;
      case 'spcm': {
        g = rect(x, y, w, h, '#F7F7F4', sc, 3, 5) + rect(x, y, w, h * 0.08, '#A6A6A0') + rect(x, y + h * 0.92, w, h * 0.08, '#A6A6A0');
        [0.25, 0.5, 0.75].forEach((k) => { g += '<ellipse cx="' + f1(x + w * k) + '" cy="' + f1(y + h * 0.62) + '" rx="' + f1(w * 0.07) + '" ry="' + f1(h * 0.16) + '" fill="none" stroke="#9A9A94" stroke-width="2"/>'; });
        g += texte(x + w / 2, y + h * 0.27, lib, fs * 0.9);
        break;
      }
      case 'ccpc':
        g = rect(x, y, w, h * 0.72, '#E4E4DF', sc, 3, 4) + '<polygon points="' + esc([[x + w * 0.12, y + h * 0.72], [x + w * 0.88, y + h * 0.72], [x + w * 0.72, y + h], [x + w * 0.28, y + h]].map((p) => f1(p[0])) + ',' + f1(p[1])).join(' ') + '" fill="#EFEFEA" stroke="' + esc(sc) + '" stroke-width="2"/>' + texte(x + w / 2, y + h * 0.36, lib, fs * 0.85);
        break;
      case 'linky':
        g = rect(x, y, w, h, '#FFFFFF', o.pose ? ROUGE : '#D05050', 2.5) + rect(x + w * 0.1, y + h * 0.1, w * 0.52, h * 0.62, '#9BCB3C', '#6E9A22', 1.5) + texte(x + w * 0.36, y + h * 0.41, lib.split('\n')[0], Math.min(fs, w * 0.14)) +
          rect(x + w * 0.7, y + h * 0.12, w * 0.2, h * 0.7, '#FFFFFF', '#D05050', 1.5);
        break;
      case 'c4':
        g = rect(x, y, w, h, '#F6D58E', sc, 3) + texte(x + w / 2, y + h / 2, lib, fs);
        break;
      case 'ecp':
        g = rect(x, y, w, h, '#FFFFFF', o.pose ? ROUGE : '#333333', 3) + rect(x + w * 0.1, y + h * 0.08, w * 0.8, h * 0.22, '#E7EEF7', '#9FB3C8', 1.5);
        [0.25, 0.45, 0.65].forEach((k) => { g += rect(x + w * k, y + h * 0.11, w * 0.1, h * 0.16, '#F5C400'); });
        g += texte(x + w / 2, y + h * 0.62, lib, fs * 0.85);
        break;
      case 'fus':
        g = rect(x, y, w, h, '#FFFFFF', sc, 2, 4);
        [0.22, 0.42, 0.62].forEach((k) => { g += '<ellipse cx="' + f1(x + w * k) + '" cy="' + f1(y + h * 0.38) + '" rx="' + f1(w * 0.07) + '" ry="' + f1(h * 0.22) + '" fill="#F2F2EE" stroke="#777" stroke-width="1.5"/>'; });
        g += rect(x + w * 0.76, y + h * 0.18, w * 0.1, h * 0.4, '#333') + texte(x + w / 2, y + h * 0.82, lib.replace('\n', ' '), Math.max(11, Math.min(fs * 0.6, w / 9)));
        break;
      case 'masque':
        g = rect(x, y, w, h, '#F4F3EF', o.pose ? ROUGE : '#BBBBB5', 2);
        break;
      default:
        g = rect(x, y, w, h, '#F4F4F0', sc, 3, 4) + '<line x1="' + f1(x + w * 0.82) + '" y1="' + f1(y + h * 0.1) + '" x2="' + f1(x + w * 0.82) + '" y2="' + f1(y + h * 0.9) + '" stroke="#BBB" stroke-width="2"/>' + texte(x + w * 0.42, y + h / 2, lib, fs * 0.9);
    }
    return '<g' + di + ' class="a-equip">' + g + '</g>';
  }

  function elt(o, i) {
    const c = o.c || ROUGE, w = o.w || 7, di = i == null ? '' : ' data-i="' + esc(i) + '"';
    const hit = (geom) => i == null ? '' : geom.replace('/>', ' class="hit" stroke="transparent" stroke-width="' + esc(Math.max(w, 34)) + '" fill="none"/>');
    const trait = ' stroke="' + esc(c) + '" stroke-width="' + esc(w) + '" stroke-linecap="round" stroke-linejoin="round" fill="none"';
    switch (o.t) {
      case 'trait': {
        const d = 'M' + o.pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L');
        return '<g' + di + '>' + hit('<path d="' + esc(d) + '"/>') + '<path d="' + esc(d) + '"' + trait + '/></g>';
      }
      case 'cable': {
        const cc = o.c || (o.pose ? ROUGE : BLEU);
        const d = 'M' + o.pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L');
        const lab = libCable(o);
        let t = '';
        if (lab) {
          let best = 0, k = 0;
          for (let j = 1; j < o.pts.length; j++) { const L = Math.hypot(o.pts[j][0] - o.pts[j - 1][0], o.pts[j][1] - o.pts[j - 1][1]); if (L > best) { best = L; k = j; } }
          const a = o.pts[k - 1] || o.pts[0], b = o.pts[k] || o.pts[0], horiz = Math.abs(b[1] - a[1]) < Math.abs(b[0] - a[0]);
          const lw = lab.length * 22 * 0.52;
          let tx = horiz ? Math.min(a[0], b[0]) + 20 : a[0] + 14, ty = horiz ? a[1] - 12 : (a[1] + b[1]) / 2, ancre = 'start';
          if (horiz && ty < 26) ty = a[1] + 30;
          if (tx + lw > W - 4) { if (horiz) tx = Math.max(4, W - 4 - lw); else { tx = a[0] - 14; ancre = 'end'; } }
          t = '<text x="' + f1(tx) + '" y="' + f1(Math.max(22, ty)) + '" font-size="22" text-anchor="' + esc(ancre) + '" fill="#111" font-family="Barlow, Arial, sans-serif" paint-order="stroke" stroke="#fff" stroke-width="6">' + esc(lab) + '</text>';
        }
        return '<g' + di + '>' + hit('<path d="' + esc(d) + '"/>') + '<path d="' + esc(d) + '" stroke="' + esc(cc) + '" stroke-width="' + esc(w) + '" stroke-linecap="square" stroke-linejoin="miter" fill="none"/>' + t + '</g>';
      }
      case 'ligne': { const g = '<line x1="' + f1(o.x1) + '" y1="' + f1(o.y1) + '" x2="' + f1(o.x2) + '" y2="' + f1(o.y2) + '"'; return '<g' + di + '>' + hit(g + '/>') + g + trait + '/></g>'; }
      case 'fleche': {
        const pf = pointeFleche(o.x1, o.y1, o.x2, o.y2, w);
        const g = '<line x1="' + f1(o.x1) + '" y1="' + f1(o.y1) + '" x2="' + f1(pf.bx) + '" y2="' + f1(pf.by) + '"';
        return '<g' + di + '>' + hit('<line x1="' + f1(o.x1) + '" y1="' + f1(o.y1) + '" x2="' + f1(o.x2) + '" y2="' + f1(o.y2) + '"/>') + g + trait + '/><polygon points="' + esc(pf.pts) + '" fill="' + esc(c) + '"/></g>';
      }
      case 'croix': {
        const a = '<line x1="' + f1(o.x1) + '" y1="' + f1(o.y1) + '" x2="' + f1(o.x2) + '" y2="' + f1(o.y2) + '"', b = '<line x1="' + f1(o.x2) + '" y1="' + f1(o.y1) + '" x2="' + f1(o.x1) + '" y2="' + f1(o.y2) + '"';
        return '<g' + di + '>' + hit(a + '/>') + hit(b + '/>') + a + trait + '/>' + b + trait + '/></g>';
      }
      case 'rond': {
        const r = bbox(o), g = '<ellipse cx="' + f1((r[0] + r[2]) / 2) + '" cy="' + f1((r[1] + r[3]) / 2) + '" rx="' + f1((r[2] - r[0]) / 2) + '" ry="' + f1((r[3] - r[1]) / 2) + '"';
        return '<g' + di + '>' + hit(g + '/>') + g + trait + '/></g>';
      }
      case 'cadre': { const r = bbox(o); const g = '<rect x="' + f1(r[0]) + '" y="' + f1(r[1]) + '" width="' + f1(r[2] - r[0]) + '" height="' + f1(r[3] - r[1]) + '"'; return '<g' + di + '>' + hit(g + '/>') + g + trait + '/></g>'; }
      case 'texte': {
        const b = boiteTexte(o);
        return '<g class="a-texte"' + di + ' transform="translate(' + f1(o.x) + ' ' + f1(o.y) + ')"><rect class="a-fond" width="' + f1(o.lw || b.w) + '" height="' + f1(b.h) + '" fill="#fff" stroke="' + esc(c) + '" stroke-width="3"/>' +
          '<text x="' + esc(PAD) + '" y="' + f1(PAD + b.fs * 0.82) + '" font-size="' + esc(b.fs) + '" fill="#111" font-family="Barlow, Arial, sans-serif"' + (o.g ? ' font-weight="700"' : '') + '>' + tspans(o.txt, PAD, b.fs) + '</text></g>';
      }
      case 'legende': {
        /* Bulle de texte reliée par une flèche à l'élément commenté */
        const b = boiteTexte(o), cx = o.x + b.w / 2;
        const sx = Math.max(o.x, Math.min(o.ax, o.x + b.w)), sy = Math.max(o.y, Math.min(o.ay, o.y + b.h));
        const dedans = sx === o.ax && sy === o.ay;
        let fl = '';
        if (!dedans && Math.hypot(o.ax - sx, o.ay - sy) > 8) {
          const pf = pointeFleche(sx, sy, o.ax, o.ay, 4);
          fl = (i == null ? '' : '<line x1="' + f1(sx) + '" y1="' + f1(sy) + '" x2="' + f1(o.ax) + '" y2="' + f1(o.ay) + '" class="hit" stroke="transparent" stroke-width="30"/>') +
            '<line x1="' + f1(sx) + '" y1="' + f1(sy) + '" x2="' + f1(pf.bx) + '" y2="' + f1(pf.by) + '" stroke="' + esc(c) + '" stroke-width="4"/><polygon points="' + esc(pf.pts) + '" fill="' + esc(c) + '"/>';
        }
        return '<g' + di + '>' + fl + '<rect x="' + f1(o.x) + '" y="' + f1(o.y) + '" width="' + f1(b.w) + '" height="' + f1(b.h) + '" fill="#fff" stroke="' + esc(c) + '" stroke-width="3"/>' +
          '<text x="' + f1(cx) + '" y="' + f1(o.y + PAD + b.fs * 0.82) + '" font-size="' + esc(b.fs) + '" text-anchor="middle" fill="#111" font-family="Barlow, Arial, sans-serif"' + (o.g ? ' font-weight="700"' : '') + '>' + tspans(o.txt, cx, b.fs) + '</text></g>';
      }
      case 'repere': {
        const bx = o.x + 34, by = o.y - 62;
        return '<g' + di + '><line x1="' + f1(o.x) + '" y1="' + f1(o.y) + '" x2="' + f1(bx + 6) + '" y2="' + f1(by + 40) + '" stroke="#333" stroke-width="2"/>' +
          '<circle cx="' + f1(o.x) + '" cy="' + f1(o.y) + '" r="12" fill="' + esc((o.c || MAGENTA)) + '" stroke="#fff" stroke-width="2"/>' +
          '<rect x="' + f1(bx) + '" y="' + f1(by) + '" width="40" height="40" fill="#fff" stroke="#333" stroke-width="2"/>' +
          '<text x="' + f1(bx + 20) + '" y="' + f1(by + 29) + '" font-size="26" text-anchor="middle" fill="#111" font-family="Barlow, Arial, sans-serif">' + esc(o.n) + '</text></g>';
      }
      case 'equip': return picto(o, di);
      case 'cap': {
        const fs = o.fs || 28, n = lignes(o.txt).length, lw = largeurEstimee(o.txt, fs) + 2 * PAD, lh = n * fs * 1.22 + 2 * PAD - fs * 0.22;
        return '<g class="a-cap" data-cx="' + f1(o.x) + '"><rect class="a-fond" x="' + f1(o.x - lw / 2) + '" y="' + f1(o.y) + '" width="' + f1(lw) + '" height="' + f1(lh) + '" fill="url(#vert-cap)" stroke="#333" stroke-width="2"/>' +
          '<text x="' + f1(o.x) + '" y="' + f1(o.y + PAD + fs * 0.82) + '" font-size="' + esc(fs) + '" text-anchor="middle" fill="#111" font-family="Calibri, Carlito, Barlow, Arial, sans-serif">' + tspans(o.txt, o.x, fs) + '</text></g>';
      }
      case 'boite': {
        const r = bbox(o), fs = o.fs || 22, L = lignes(o.txt), cy = (r[1] + r[3]) / 2 - (L.length - 1) * fs * 0.61 + fs * 0.35;
        return '<g' + di + '><rect x="' + f1(r[0]) + '" y="' + f1(r[1]) + '" width="' + f1(r[2] - r[0]) + '" height="' + f1(r[3] - r[1]) + '" fill="' + (o.f || '#fff') + '" stroke="' + (o.c || '#333') + '" stroke-width="' + esc((o.w || 3)) + '"/>' +
          '<text x="' + f1((r[0] + r[2]) / 2) + '" y="' + f1(cy) + '" font-size="' + esc(fs) + '" text-anchor="middle" fill="#111" font-family="Barlow, Arial, sans-serif">' + tspans(o.txt, (r[0] + r[2]) / 2, fs) + '</text></g>';
      }
    }
    return '';
  }
  const DEFS = '<defs><linearGradient id="vert-cap" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C5E0B4"/><stop offset=".5" stop-color="#A9D18E"/><stop offset="1" stop-color="#70AD47"/></linearGradient></defs>';
  function hauteur(ratio) { return Math.round(W * (ratio || 0.75)); }
  function svg(annots, ratio, src, cls, extras) {
    const H = hauteur(ratio);
    return '<svg class="annot-svg' + (cls ? ' ' + cls : '') + '" viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Photo annotée">' + DEFS +
      (src ? '<image href="' + esc(src) + '" x="0" y="0" width="' + W + '" height="' + H + '" preserveAspectRatio="xMidYMid slice"/>' : '<rect width="' + W + '" height="' + H + '" fill="#fff"/>') +
      '<g class="calque">' + (annots || []).map((o) => elt(o)).join('') + '</g>' + (extras || []).map((o) => elt(o)).join('') + '</svg>';
  }
  /* Ajuste les cadres de texte à la largeur réelle du texte (une fois le SVG affiché) */
  function ajuster(root) {
    (root || document).querySelectorAll('g.a-texte').forEach((g) => {
      const t = g.querySelector('text'), r = g.querySelector('rect.a-fond');
      try { const bb = t.getBBox(); if (bb.width > 0) r.setAttribute('width', f1(bb.width + 2 * PAD)); } catch (e) { /* SVG masqué */ }
    });
    (root || document).querySelectorAll('g.a-cap').forEach((g) => {
      const t = g.querySelector('text'), r = g.querySelector('rect.a-fond'), cx = Number(g.dataset.cx);
      try { const bb = t.getBBox(); if (bb.width > 0) { const w = bb.width + 2 * PAD * 1.6; r.setAttribute('width', f1(w)); r.setAttribute('x', f1(cx - w / 2)); } } catch (e) { /* SVG masqué */ }
    });
  }

  /* ---------- Éditeur ---------- */
  let E = null, el = null;

  function ouvrir(opts) {
    const mode = MODES[opts.mode] ? opts.mode : (opts.schema ? 'schema' : 'projete');
    const M = MODES[mode];
    E = {
      titre: opts.titre || 'Annoter la photo', src: opts.src || null, ratio: opts.ratio || 0.75, mode: mode, M: M, etat: opts.etat || 'projete',
      annots: U.clone(opts.annots || []), onSave: opts.onSave, outil: M.defaut,
      c: mode === 'schema' ? (opts.etat === 'existant' ? BLEU : ROUGE) : M.couleur, w: 7, sel: -1, pile: [], modifie: false, enCours: null, drag: null, saisie: null, palette: false, geste: false
    };
    el = document.createElement('div');
    el.className = 'annot'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', E.titre);
    document.body.appendChild(el);
    document.body.classList.add('annot-ouvert');
    el.addEventListener('click', clic);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    document.addEventListener('keydown', clavier);
    try { history.pushState({ sondeAnnot: true }, ''); } catch (e) { /* ignoré */ }
    dessiner();
  }
  function fermer(parRetour) {
    document.removeEventListener('keydown', clavier);
    if (el) el.remove();
    el = null; E = null;
    document.body.classList.remove('annot-ouvert');
    if (!parRetour && history.state && history.state.sondeAnnot) history.back();
  }
  /* Bouton retour du téléphone : ferme l'éditeur en gardant les dessins (s'il y en a de nouveaux) */
  let apresRetour = null;
  window.addEventListener('popstate', () => {
    if (E) { const res = E.annots, cb = E.onSave, mod = E.modifie; fermer(true); if (cb && mod) cb(res); return; }
    if (apresRetour) apresRetour();
  });
  /* Fermeture commandée (visites guidées) : sans question, et la promesse attend le retour dans l'historique */
  function fermerAuto(enregistrer) {
    return new Promise((ok) => {
      if (!E) { ok(false); return; }
      const res = E.annots, cb = E.onSave, mod = E.modifie, retour = history.state && history.state.sondeAnnot;
      fermer(true);
      if (enregistrer && cb && mod) cb(res);
      if (!retour) { ok(true); return; }
      let fini = false;
      const fin = () => { if (fini) return; fini = true; apresRetour = null; setTimeout(() => ok(true), 30); };
      apresRetour = fin; setTimeout(fin, 900);
      history.back();
    });
  }
  function memo() { E.pile.push(JSON.stringify(E.annots)); if (E.pile.length > 60) E.pile.shift(); E.modifie = true; }
  const posePar = () => E.mode === 'projete' || (E.mode === 'schema' && E.etat === 'projete');

  function dessiner() {
    const H = hauteur(E.ratio);
    const sel = E.sel >= 0 ? E.annots[E.sel] : null;
    const listeSymb = E.mode === 'projete' ? SYMB().filter((s) => ['ECP3D', 'ECP2D', 'C4', 'C400', 'COFFRET', 'CCPIT', 'CCPIM', 'SPCM400', 'SPCM200', 'LINKYT', 'LINKYM', 'MASQUE'].indexOf(s.k) >= 0) : SYMB().filter((s) => s.k !== 'MASQUE');
    let selAct = '';
    if (sel) {
      if (['texte', 'boite', 'repere', 'legende'].indexOf(sel.t) >= 0) selAct += '<button type="button" class="annot-b" data-a="modifier">Modifier le texte</button>';
      if (sel.t === 'equip') selAct += '<button type="button" class="annot-b" data-a="renommer">Renommer</button>';
      if (sel.t === 'cable') selAct += '<button type="button" class="annot-b" data-a="cable">Type et longueur</button>';
      if (sel.t === 'equip' || sel.t === 'cable') selAct += '<button type="button" class="annot-b' + (sel.pose ? ' pose' : '') + '" data-a="pose">' + (sel.pose ? 'À poser' : 'Existant') + '</button>';
      selAct += '<button type="button" class="annot-b danger" data-a="suppr">Supprimer</button>';
    }
    el.innerHTML =
      '<div class="annot-tete"><button type="button" class="annot-b" data-a="annuler">Annuler</button><b>' + esc(E.titre) + '</b><button type="button" class="annot-b ok" data-a="terminer">Terminer</button></div>' +
      '<div class="annot-scene"><svg id="annot-svg" viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" class="outil-' + E.outil + '">' + DEFS +
      (E.src ? '<image href="' + esc(E.src) + '" x="0" y="0" width="' + W + '" height="' + H + '" preserveAspectRatio="xMidYMid slice"/>' : '<rect width="' + W + '" height="' + H + '" fill="#fff"/>' + grille(H)) +
      '<g class="calque">' + calque() + '</g></svg></div>' +
      '<div class="annot-outils">' +
      '<div class="annot-rang" role="toolbar" aria-label="Outils">' + E.M.outils.map((k) => '<button type="button" class="annot-outil" data-outil="' + esc(k) + '" aria-pressed="' + esc((E.outil === k)) + '">' + ico(OUTILS[k][1]) + '<span>' + OUTILS[k][0] + '</span></button>').join('') +
      (E.M.palette ? '<button type="button" class="annot-outil" data-a="palette" aria-expanded="' + esc(E.palette) + '">' + ico('<rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8"/><rect x="3" y="13" width="8" height="8"/><rect x="13" y="13" width="8" height="8"/>') + '<span>' + E.M.palette + '</span></button>' : '') + '</div>' +
      (E.palette ? '<div class="annot-rang annot-symb">' + listeSymb.map((s) => '<button type="button" class="annot-puce" data-symb="' + esc(s.k) + '">' + esc(s.k === 'MASQUE' ? 'Masque blanc' : s.lib.replace('\n', ' ')) + '</button>').join('') + '</div>' : '') +
      '<div class="annot-rang">' + COULEURS.map((c) => '<button type="button" class="annot-coul" data-coul="' + esc(c[0]) + '" style="--c:' + c[0] + '" aria-label="' + esc(c[1]) + '" aria-pressed="' + esc((E.c === c[0])) + '"></button>').join('') +
      '<span class="annot-sep"></span>' + EPAIS.map((p) => '<button type="button" class="annot-ep" data-ep="' + esc(p[0]) + '" aria-pressed="' + esc((E.w === p[0])) + '" aria-label="Trait ' + p[1].toLowerCase() + '"><i style="height:' + Math.round(p[0] / 2 + 1) + 'px"></i></button>').join('') +
      '<span class="annot-sep"></span><button type="button" class="annot-b" data-a="retour"' + (E.pile.length ? '' : ' disabled') + '>' + ico('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>') + '<span class="vh">Annuler la dernière action</span></button></div>' +
      (sel ? '<div class="annot-rang annot-selact"><span>Élément sélectionné</span>' + selAct + '</div>' : '<p class="annot-aide">' + aide() + '</p>') + '</div>' +
      (E.saisie ? '<div class="annot-saisie"><form><h3>' + esc(E.saisie.titre) + '</h3>' + E.saisie.html +
        '<div class="annot-saisie-b"><button type="button" class="annot-b" data-a="saisieNon">Annuler</button><button type="submit" class="annot-b ok">Valider</button></div></form></div>' : '');
    ajuster(el);
    if (E.saisie) {
      const f = el.querySelector('.annot-saisie form'), champ = f.querySelector('textarea, input, select');
      setTimeout(() => { if (champ) { champ.focus(); if (champ.setSelectionRange && champ.value) champ.setSelectionRange(champ.value.length, champ.value.length); } }, 30);
      f.addEventListener('submit', (ev) => { ev.preventDefault(); const s = E.saisie; const ok = s.ok(f); if (ok === false) return; E.saisie = null; dessiner(); });
    }
  }
  function grille(H) {
    let g = '<g stroke="#E6EBF1" stroke-width="1">';
    for (let x = 50; x < W; x += 50) g += '<line x1="' + esc(x) + '" y1="0" x2="' + esc(x) + '" y2="' + H + '"/>';
    for (let y = 50; y < H; y += 50) g += '<line x1="0" y1="' + esc(y) + '" x2="' + W + '" y2="' + esc(y) + '"/>';
    return g + '</g>';
  }
  function calque() {
    let h = E.annots.map((o, i) => elt(o, i)).join('');
    if (E.enCours) h += elt(E.enCours);
    const o = E.sel >= 0 ? E.annots[E.sel] : null;
    if (o) {
      const r = bbox(o);
      h += '<rect class="annot-sel" x="' + f1(r[0] - 10) + '" y="' + f1(r[1] - 10) + '" width="' + f1(r[2] - r[0] + 20) + '" height="' + f1(r[3] - r[1] + 20) + '"/>';
      if (aBoite(o)) h += '<rect class="annot-poignee" data-h="taille" x="' + f1(r[2] - 16) + '" y="' + f1(r[3] - 16) + '" width="32" height="32" rx="6"/>';
      if (o.t === 'legende') h += '<circle class="annot-poignee" data-h="cible" cx="' + f1(o.ax) + '" cy="' + f1(o.ay) + '" r="16"/>';
    }
    return h;
  }
  function majCalque() { const g = el.querySelector('#annot-svg .calque'); if (g) { g.innerHTML = calque(); ajuster(g); } }
  function aide() {
    return {
      select: 'Touchez un élément pour le sélectionner, faites-le glisser pour le déplacer ; la poignée carrée l’agrandit.',
      legende: 'Touchez pour écrire (ex. SPCM 400A). Pour ajouter une flèche, partez de l’équipement et glissez jusqu’à l’endroit du texte.',
      trait: 'Dessinez au doigt le cheminement du câble.',
      ligne: 'Faites glisser pour tracer une ligne droite.',
      cable: 'Faites glisser d’un équipement à l’autre : le câble se trace en équerre, puis choisissez son type et sa longueur.',
      fleche: 'Faites glisser pour tracer une flèche.',
      texte: 'Touchez l’endroit où placer un texte.',
      repere: 'Touchez pour poser un repère numéroté (1, 2, 3…).',
      croix: 'Faites glisser sur l’équipement à déposer.',
      cadre: 'Faites glisser pour dessiner un carré ou un rectangle.',
      rond: 'Faites glisser pour dessiner un rond autour d’un élément.'
    }[E.outil] + (E.M.palette ? ' Le bouton « ' + E.M.palette + ' » ajoute ' + (E.mode === 'schema' ? 'les équipements, reliés à la sortie matériel.' : 'un coffret sur la photo.') : '');
  }
  function pt(e) {
    const s = el.querySelector('#annot-svg'); const p = s.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(s.getScreenCTM().inverse());
    return [Math.max(0, Math.min(W, q.x)), Math.max(0, Math.min(hauteur(E.ratio), q.y))];
  }
  function deplacer(o, dx, dy) {
    if (o.pts) o.pts = o.pts.map((p) => [p[0] + dx, p[1] + dy]);
    if (o.x != null) { o.x += dx; o.y += dy; }
    if (o.x1 != null) { o.x1 += dx; o.x2 += dx; o.y1 += dy; o.y2 += dy; }
  }
  function prochainNum() { return 1 + Math.max(0, ...E.annots.filter((o) => o.t === 'repere').map((o) => Number(o.n) || 0)); }
  function formulaire(titre, html, ok) { E.saisie = { titre: titre, html: html, ok: ok }; dessiner(); }
  function demander(label, val, ok) {
    formulaire(label, '<textarea rows="3" name="v" aria-label="' + esc(label) + '">' + esc(val || '') + '</textarea>', (f) => { const v = f.elements.namedItem('v').value.trim(); if (v) ok(v); });
  }
  function formCable(o, ok) {
    const types = SONDE.CABLES_RAC || [];
    const connu = types.some((t) => t[0] === o.type);
    formulaire('Câble', '<label><span>Type de câble</span><select name="type">' + types.map((t) => '<option' + (t[0] === o.type ? ' selected' : '') + '>' + esc(t[0]) + '</option>').join('') +
      '<option value="__autre"' + (o.type && !connu ? ' selected' : '') + '>Autre…</option></select></label>' +
      '<label><span>Autre type (si « Autre »)</span><input name="autre" value="' + esc(o.type && !connu ? o.type : '') + '"></label>' +
      '<label><span>Longueur (m)</span><input name="long" type="number" inputmode="decimal" min="0" step="0.5" value="' + esc(o.long || '') + '"></label>' +
      '<label class="annot-case"><input type="checkbox" name="pose"' + (o.pose ? ' checked' : '') + '> À poser : compté dans la sortie matériel</label>', (f) => {
      const t = f.elements.namedItem('type').value, autre = f.elements.namedItem('autre').value.trim();
      o.type = t === '__autre' ? autre : t;
      o.long = parseFloat(String(f.elements.namedItem('long').value).replace(',', '.')) || 0;
      o.pose = f.elements.namedItem('pose').checked;
      o.c = o.pose ? ROUGE : BLEU;
      ok(o);
    });
  }

  function down(e) {
    if (!E || E.saisie || !e.target.closest('#annot-svg')) return;
    e.preventDefault();
    E.geste = true;
    const s = el.querySelector('#annot-svg'); s.setPointerCapture(e.pointerId);
    const p = pt(e);
    const h = e.target.closest('[data-h]');
    if (h && E.sel >= 0) {
      const o = E.annots[E.sel];
      E.drag = { mode: h.dataset.h, p: p, moved: false, avant: JSON.stringify(E.annots) };
      if (h.dataset.h === 'taille') { const r = bbox(o); o.x1 = r[0]; o.y1 = r[1]; o.x2 = r[2]; o.y2 = r[3]; }
      return;
    }
    if (E.outil === 'select') {
      const g = e.target.closest('[data-i]');
      E.sel = g ? Number(g.dataset.i) : -1;
      E.drag = g ? { mode: 'deplacer', p: p, moved: false, avant: JSON.stringify(E.annots) } : null;
      majCalque();
      return;
    }
    E.sel = -1;
    if (E.outil === 'texte') { demander('Texte', '', (v) => { memo(); E.annots.push({ t: 'texte', x: p[0], y: p[1], txt: v, c: E.c === '#FFFFFF' ? ROUGE : E.c }); E.sel = E.annots.length - 1; }); E.geste = false; return; }
    if (E.outil === 'repere') { memo(); E.annots.push({ t: 'repere', x: p[0], y: p[1], n: prochainNum(), c: MAGENTA }); E.geste = false; dessiner(); return; }
    if (E.outil === 'trait') E.enCours = { t: 'trait', c: E.c, w: E.w, pts: [p] };
    else if (E.outil === 'cable') E.enCours = { t: 'cable', c: posePar() ? ROUGE : BLEU, w: 7, pts: [p, p.slice(), p.slice()], p0: p, type: '', long: 0, pose: posePar() };
    else if (E.outil === 'legende') E.enCours = { t: 'legende', ax: p[0], ay: p[1], x: p[0], y: p[1], txt: '…', c: E.c === '#FFFFFF' ? ROUGE : E.c };
    else E.enCours = { t: E.outil, c: E.c, w: E.w, x1: p[0], y1: p[1], x2: p[0], y2: p[1] };
    majCalque();
  }
  function move(e) {
    if (!E) return;
    if (E.drag && E.sel >= 0) {
      const p = pt(e), o = E.annots[E.sel];
      if (E.drag.mode === 'taille') { o.x2 = Math.max(o.x1 + 30, p[0]); o.y2 = Math.max(o.y1 + 30, p[1]); }
      else if (E.drag.mode === 'cible') { o.ax = p[0]; o.ay = p[1]; }
      else deplacer(o, p[0] - E.drag.p[0], p[1] - E.drag.p[1]);
      E.drag.p = p; E.drag.moved = true; majCalque(); return;
    }
    if (!E.enCours) return;
    const p = pt(e), o = E.enCours;
    if (o.t === 'trait') { const l = o.pts[o.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 3) o.pts.push(p); }
    else if (o.t === 'cable') { const a = o.p0; o.pts = Math.abs(p[0] - a[0]) >= Math.abs(p[1] - a[1]) ? [a, [p[0], a[1]], p] : [a, [a[0], p[1]], p]; }
    else if (o.t === 'legende') { o.x = p[0]; o.y = p[1]; }
    else { o.x2 = p[0]; o.y2 = p[1]; }
    majCalque();
  }
  function up() {
    if (!E || !E.geste) return;
    E.geste = false;
    if (E.drag) { if (E.drag.moved) { E.pile.push(E.drag.avant); E.modifie = true; } E.drag = null; dessiner(); return; }
    const o = E.enCours; E.enCours = null;
    if (!o) { if (E.outil === 'select') dessiner(); return; }
    if (o.t === 'legende') {
      /* Simple toucher : un texte ; glisser depuis l'équipement : une bulle avec sa flèche */
      const simple = Math.hypot(o.x - o.ax, o.y - o.ay) < 20;
      demander('Texte à écrire', '', (v) => {
        memo();
        E.annots.push(simple ? { t: 'texte', x: o.ax, y: o.ay, txt: v, c: o.c, fs: 30 } : Object.assign(o, { txt: v }));
        E.sel = E.annots.length - 1;
      });
      return;
    }
    if (o.t === 'cable') {
      delete o.p0;
      if (Math.hypot(o.pts[2][0] - o.pts[0][0], o.pts[2][1] - o.pts[0][1]) < 12) { majCalque(); return; }
      o.pts = o.pts.filter((q, k) => k === 0 || Math.hypot(q[0] - o.pts[k - 1][0], q[1] - o.pts[k - 1][1]) > 1);
      formCable(o, (c) => { memo(); E.annots.push(c); E.sel = E.annots.length - 1; });
      return;
    }
    const petit = o.t === 'trait' ? o.pts.length < 2 : Math.hypot(o.x2 - o.x1, o.y2 - o.y1) < 10;
    if (petit) { majCalque(); return; }
    memo(); E.annots.push(o); dessiner();
  }

  function clic(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.outil) { E.outil = b.dataset.outil; E.sel = -1; dessiner(); return; }
    if (b.dataset.coul) {
      E.c = b.dataset.coul;
      if (E.sel >= 0) { memo(); const o = E.annots[E.sel]; if (o.t === 'boite') o.f = b.dataset.coul === '#FFFFFF' ? '#fff' : b.dataset.coul + '55'; else if (o.t !== 'equip') o.c = b.dataset.coul; }
      dessiner(); return;
    }
    if (b.dataset.ep) { E.w = Number(b.dataset.ep); if (E.sel >= 0 && E.annots[E.sel].w && ['boite', 'equip'].indexOf(E.annots[E.sel].t) < 0) { memo(); E.annots[E.sel].w = E.w; } dessiner(); return; }
    if (b.dataset.symb) {
      const s = symb(b.dataset.symb), H = hauteur(E.ratio);
      const w = E.mode === 'schema' ? (s.forme === 'fus' ? 70 : 120) : 180, h = E.mode === 'schema' ? (s.forme === 'fus' ? 50 : s.forme === 'linky' ? 100 : 140) : (s.forme === 'masque' ? 260 : 230);
      memo(); E.annots.push({ t: 'equip', k: s.k, x1: W / 2 - w / 2, y1: H / 2 - h / 2, x2: W / 2 + w / 2, y2: H / 2 + h / 2, pose: posePar() });
      E.sel = E.annots.length - 1; E.outil = 'select'; E.palette = false; dessiner(); return;
    }
    const a = b.dataset.a;
    if (a === 'palette') { E.palette = !E.palette; dessiner(); return; }
    if (a === 'retour') { const s = E.pile.pop(); if (s) { E.annots = JSON.parse(s); E.sel = -1; } dessiner(); return; }
    if (a === 'suppr') { if (E.sel >= 0) { memo(); E.annots.splice(E.sel, 1); E.sel = -1; } dessiner(); return; }
    if (a === 'pose') { const o = E.annots[E.sel]; memo(); o.pose = !o.pose; if (o.t === 'cable') o.c = o.pose ? ROUGE : BLEU; dessiner(); return; }
    if (a === 'cable') { const o = E.annots[E.sel]; const avant = JSON.stringify(E.annots); formCable(o, () => { E.pile.push(avant); E.modifie = true; }); return; }
    if (a === 'renommer') { const o = E.annots[E.sel]; demander('Nom de l’équipement', o.lib != null ? o.lib : symb(o.k).lib, (v) => { memo(); o.lib = v; }); return; }
    if (a === 'modifier') {
      const o = E.annots[E.sel];
      demander(o.t === 'repere' ? 'Numéro du repère' : 'Texte', String(o.t === 'repere' ? o.n : o.txt), (v) => { memo(); if (o.t === 'repere') o.n = v; else { o.txt = v; delete o.lw; } });
      return;
    }
    if (a === 'saisieNon') { E.saisie = null; dessiner(); return; }
    if (a === 'terminer') { const res = E.annots, cb = E.onSave, mod = E.modifie; fermer(); if (cb && mod) cb(res); return; }
    if (a === 'annuler') { if (E.modifie && !window.confirm('Abandonner les modifications de cette image ?')) return; fermer(); }
  }
  function clavier(e) {
    if (!E || E.saisie) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && E.sel >= 0 && !/input|textarea|select/i.test(e.target.tagName)) { memo(); E.annots.splice(E.sel, 1); E.sel = -1; dessiner(); e.preventDefault(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { const s = E.pile.pop(); if (s) { E.annots = JSON.parse(s); E.sel = -1; dessiner(); } e.preventDefault(); }
  }

  /* ---------- Signature ---------- */
  function signer(opts) {
    const o = document.createElement('div');
    o.className = 'annot signature'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', opts.titre);
    o.innerHTML = '<div class="annot-tete"><button type="button" class="annot-b" data-s="non">Annuler</button><b>' + esc(opts.titre) + '</b><button type="button" class="annot-b ok" data-s="ok">Valider</button></div>' +
      '<div class="sign-zone"><label class="sign-nom"><span>Nom du signataire</span><input type="text" value="' + esc(opts.nom || '') + '" autocomplete="name"></label><p>Signez dans le cadre avec le doigt ou la souris.</p><canvas width="900" height="360" aria-label="Zone de signature"></canvas><button type="button" class="annot-b" data-s="eff">Effacer</button></div>';
    document.body.appendChild(o); document.body.classList.add('annot-ouvert');
    const cv = o.querySelector('canvas'), cx = cv.getContext('2d');
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
    cx.strokeStyle = '#1a2a6c'; cx.lineWidth = 4; cx.lineCap = 'round'; cx.lineJoin = 'round';
    let actif = false, vide = true;
    const p = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); cv.setPointerCapture(e.pointerId); actif = true; const q = p(e); cx.beginPath(); cx.moveTo(q[0], q[1]); });
    cv.addEventListener('pointermove', (e) => { if (!actif) return; const q = p(e); cx.lineTo(q[0], q[1]); cx.stroke(); vide = false; });
    const fin = () => { actif = false; };
    cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
    const close = () => { o.remove(); document.body.classList.remove('annot-ouvert'); };
    o.addEventListener('click', (e) => {
      const b = e.target.closest('[data-s]'); if (!b) return;
      if (b.dataset.s === 'eff') { cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); vide = true; }
      if (b.dataset.s === 'non') close();
      if (b.dataset.s === 'ok') { if (vide) { o.querySelector('.sign-zone p').textContent = 'La signature est vide : signez dans le cadre.'; return; } const url = cv.toDataURL('image/png'), nom = o.querySelector('.sign-nom input').value.trim(); close(); opts.onSave(url, nom); }
    });
  }

  SONDE.annot = { svg, ajuster, ouvrir, signer, hauteur, libCable, fermerAuto, ouvert: () => !!E };
})();
