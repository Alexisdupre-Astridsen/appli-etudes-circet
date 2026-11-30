/* JALON by Astridsen : annotation des photos et dessin des schémas, signature.
   Les annotations sont des objets vectoriels (coordonnées sur une largeur de 1000) :
   elles restent modifiables sur téléphone comme sur ordinateur et s'impriment nettes. */
(function () {
  'use strict';
  const SONDE = window.SONDE, U = SONDE.util, esc = U.esc;
  const W = 1000, FS = 24, PAD = 10;
  const COULEURS = [['#E3262B', 'Rouge'], ['#1E88E5', 'Bleu'], ['#E0229B', 'Magenta'], ['#F5C400', 'Jaune'], ['#1B9E4B', 'Vert'], ['#FFFFFF', 'Blanc'], ['#111111', 'Noir']];
  const EPAIS = [[4, 'Fin'], [7, 'Moyen'], [12, 'Épais']];
  const OUTILS = [
    ['select', 'Sélection', '<path d="M5 3l13 8-6 1.5L9 19z"/>'],
    ['trait', 'Trait libre', '<path d="M3 17c3-6 6 2 9-4s5-6 9-3"/>'],
    ['ligne', 'Ligne', '<path d="M4 20L20 4"/>'],
    ['fleche', 'Flèche', '<path d="M4 20L19 5M10 5h9v9"/>'],
    ['texte', 'Texte', '<rect x="3" y="5" width="18" height="12" rx="1"/><path d="M7 9h10M7 13h6"/>'],
    ['repere', 'Repère', '<circle cx="7" cy="17" r="3"/><path d="M9 15l4-4"/><rect x="13" y="4" width="8" height="7"/>'],
    ['croix', 'Croix', '<path d="M5 5l14 14M19 5L5 19"/>'],
    ['cadre', 'Cadre', '<rect x="4" y="6" width="16" height="12"/>'],
    ['boite', 'Boîte', '<rect x="4" y="6" width="16" height="12" fill="currentColor" opacity=".25"/><path d="M8 12h8"/>']
  ];
  const SYMBOLES = [
    ['S35 NIV', '#FFFFFF'], ['SPCM', '#FFFFFF'], ['CCPC', '#FFFFFF'], ['CCPI', '#FFFFFF'], ['Linky', '#B9E36B'], ['ECP 2D', '#FFFFFF'],
    ['ECP 3D Réseau', '#FFFFFF'], ['C4 400A', '#F6D58E'], ['C5', '#FFFFFF'], ['Coffret', '#FFFFFF'], ['REMBT', '#FFFFFF'], ['Poste', '#FFFFFF']
  ];
  const ico = (p) => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';

  /* ---------- Rendu ---------- */
  const f1 = (n) => Math.round(n * 10) / 10;
  function lignes(t) { return String(t || '').split('\n'); }
  function largeurEstimee(t, fs) { return Math.max(...lignes(t).map((l) => l.length)) * fs * 0.54; }
  function tspans(t, x, fs, centre) {
    const L = lignes(t);
    return L.map((l, k) => '<tspan x="' + f1(x) + '" dy="' + (k === 0 ? 0 : f1(fs * 1.22)) + '">' + (esc(l) || ' ') + '</tspan>').join('') + (centre ? '' : '');
  }
  function pointeFleche(x1, y1, x2, y2, w) {
    const a = Math.atan2(y2 - y1, x2 - x1), L = Math.max(20, w * 3.4);
    const p = (da) => f1(x2 - L * Math.cos(a + da)) + ',' + f1(y2 - L * Math.sin(a + da));
    return { pts: f1(x2) + ',' + f1(y2) + ' ' + p(0.42) + ' ' + p(-0.42), bx: x2 - L * 0.8 * Math.cos(a), by: y2 - L * 0.8 * Math.sin(a) };
  }
  function bbox(o) {
    if (o.t === 'trait') { const xs = o.pts.map((p) => p[0]), ys = o.pts.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
    if (o.t === 'texte') { const fs = o.fs || FS; return [o.x, o.y, o.x + (o.lw || largeurEstimee(o.txt, fs) + 2 * PAD), o.y + lignes(o.txt).length * fs * 1.22 + 2 * PAD - fs * 0.22]; }
    if (o.t === 'repere') return [o.x - 14, o.y - 64, o.x + 70, o.y + 14];
    return [Math.min(o.x1, o.x2), Math.min(o.y1, o.y2), Math.max(o.x1, o.x2), Math.max(o.y1, o.y2)];
  }
  function elt(o, i) {
    const c = o.c || '#E3262B', w = o.w || 7, di = i == null ? '' : ' data-i="' + i + '"';
    const hit = (geom) => i == null ? '' : geom.replace('/>', ' class="hit" stroke="transparent" stroke-width="' + Math.max(w, 34) + '" fill="none"/>');
    const trait = ' stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" fill="none"';
    switch (o.t) {
      case 'trait': {
        const d = 'M' + o.pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L');
        return '<g' + di + '>' + hit('<path d="' + d + '"/>') + '<path d="' + d + '"' + trait + '/></g>';
      }
      case 'ligne': { const g = '<line x1="' + f1(o.x1) + '" y1="' + f1(o.y1) + '" x2="' + f1(o.x2) + '" y2="' + f1(o.y2) + '"'; return '<g' + di + '>' + hit(g + '/>') + g + trait + '/></g>'; }
      case 'fleche': {
        const pf = pointeFleche(o.x1, o.y1, o.x2, o.y2, w);
        const g = '<line x1="' + f1(o.x1) + '" y1="' + f1(o.y1) + '" x2="' + f1(pf.bx) + '" y2="' + f1(pf.by) + '"';
        return '<g' + di + '>' + hit('<line x1="' + f1(o.x1) + '" y1="' + f1(o.y1) + '" x2="' + f1(o.x2) + '" y2="' + f1(o.y2) + '"/>') + g + trait + '/><polygon points="' + pf.pts + '" fill="' + c + '"/></g>';
      }
      case 'croix': {
        const a = '<line x1="' + f1(o.x1) + '" y1="' + f1(o.y1) + '" x2="' + f1(o.x2) + '" y2="' + f1(o.y2) + '"', b = '<line x1="' + f1(o.x2) + '" y1="' + f1(o.y1) + '" x2="' + f1(o.x1) + '" y2="' + f1(o.y2) + '"';
        return '<g' + di + '>' + hit(a + '/>') + hit(b + '/>') + a + trait + '/>' + b + trait + '/></g>';
      }
      case 'cadre': { const r = bbox(o); const g = '<rect x="' + f1(r[0]) + '" y="' + f1(r[1]) + '" width="' + f1(r[2] - r[0]) + '" height="' + f1(r[3] - r[1]) + '"'; return '<g' + di + '>' + hit(g + '/>') + g + trait + '/></g>'; }
      case 'texte': {
        const fs = o.fs || FS, n = lignes(o.txt).length;
        const lw = o.lw || largeurEstimee(o.txt, fs) + 2 * PAD, lh = n * fs * 1.22 + 2 * PAD - fs * 0.22;
        return '<g class="a-texte"' + di + ' transform="translate(' + f1(o.x) + ' ' + f1(o.y) + ')"><rect class="a-fond" width="' + f1(lw) + '" height="' + f1(lh) + '" fill="#fff" stroke="' + c + '" stroke-width="3"/>' +
          '<text x="' + PAD + '" y="' + f1(PAD + fs * 0.82) + '" font-size="' + fs + '" fill="#111" font-family="Barlow, Arial, sans-serif"' + (o.g ? ' font-weight="700"' : '') + '>' + tspans(o.txt, PAD, fs) + '</text></g>';
      }
      case 'repere': {
        const bx = o.x + 34, by = o.y - 62;
        return '<g' + di + '><line x1="' + f1(o.x) + '" y1="' + f1(o.y) + '" x2="' + f1(bx + 6) + '" y2="' + f1(by + 40) + '" stroke="#333" stroke-width="2"/>' +
          '<circle cx="' + f1(o.x) + '" cy="' + f1(o.y) + '" r="12" fill="' + (o.c || '#E0229B') + '" stroke="#fff" stroke-width="2"/>' +
          '<rect x="' + f1(bx) + '" y="' + f1(by) + '" width="40" height="40" fill="#fff" stroke="#333" stroke-width="2"/>' +
          '<text x="' + f1(bx + 20) + '" y="' + f1(by + 29) + '" font-size="26" text-anchor="middle" fill="#111" font-family="Barlow, Arial, sans-serif">' + esc(o.n) + '</text></g>';
      }
      case 'cap': {
        const fs = o.fs || 28, n = lignes(o.txt).length, lw = largeurEstimee(o.txt, fs) + 2 * PAD, lh = n * fs * 1.22 + 2 * PAD - fs * 0.22;
        return '<g class="a-cap" data-cx="' + f1(o.x) + '"><rect class="a-fond" x="' + f1(o.x - lw / 2) + '" y="' + f1(o.y) + '" width="' + f1(lw) + '" height="' + f1(lh) + '" fill="' + (o.f || '#9BD079') + '" stroke="#333" stroke-width="2"/>' +
          '<text x="' + f1(o.x) + '" y="' + f1(o.y + PAD + fs * 0.82) + '" font-size="' + fs + '" text-anchor="middle" fill="#111" font-family="Barlow, Arial, sans-serif">' + tspans(o.txt, o.x, fs) + '</text></g>';
      }
      case 'boite': {
        const r = bbox(o), fs = o.fs || 22, L = lignes(o.txt), cy = (r[1] + r[3]) / 2 - (L.length - 1) * fs * 0.61 + fs * 0.35;
        return '<g' + di + '><rect x="' + f1(r[0]) + '" y="' + f1(r[1]) + '" width="' + f1(r[2] - r[0]) + '" height="' + f1(r[3] - r[1]) + '" fill="' + (o.f || '#fff') + '" stroke="' + (o.c || '#333') + '" stroke-width="' + (o.w || 3) + '"/>' +
          '<text x="' + f1((r[0] + r[2]) / 2) + '" y="' + f1(cy) + '" font-size="' + fs + '" text-anchor="middle" fill="#111" font-family="Barlow, Arial, sans-serif">' + tspans(o.txt, (r[0] + r[2]) / 2, fs) + '</text></g>';
      }
    }
    return '';
  }
  function hauteur(ratio) { return Math.round(W * (ratio || 0.75)); }
  function svg(annots, ratio, src, cls, extras) {
    const H = hauteur(ratio);
    return '<svg class="annot-svg' + (cls ? ' ' + cls : '') + '" viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Photo annotée">' +
      (src ? '<image href="' + src + '" x="0" y="0" width="' + W + '" height="' + H + '" preserveAspectRatio="xMidYMid slice"/>' : '<rect width="' + W + '" height="' + H + '" fill="#fff"/>') +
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
    E = {
      titre: opts.titre || 'Annoter la photo', src: opts.src || null, ratio: opts.ratio || 0.75, schema: !!opts.schema,
      annots: U.clone(opts.annots || []), onSave: opts.onSave, outil: opts.schema ? 'ligne' : 'trait',
      c: opts.schema ? '#1E88E5' : '#E3262B', w: opts.schema ? 7 : 7, sel: -1, pile: [], modifie: false, enCours: null, drag: null, saisie: null, symboles: false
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
  /* Bouton retour du téléphone : ferme l'éditeur en gardant les dessins */
  window.addEventListener('popstate', () => { if (E) { const res = E.annots, cb = E.onSave; fermer(true); if (cb) cb(res); } });
  function memo() { E.pile.push(JSON.stringify(E.annots)); if (E.pile.length > 60) E.pile.shift(); E.modifie = true; }

  function dessiner() {
    const H = hauteur(E.ratio);
    const sel = E.sel >= 0 ? E.annots[E.sel] : null;
    const editable = sel && ['texte', 'boite', 'repere'].indexOf(sel.t) >= 0;
    const outils = OUTILS.filter((o) => E.schema || o[0] !== 'boite');
    el.innerHTML =
      '<div class="annot-tete"><button type="button" class="annot-b" data-a="annuler">Annuler</button><b>' + esc(E.titre) + '</b><button type="button" class="annot-b ok" data-a="terminer">Terminer</button></div>' +
      '<div class="annot-scene"><svg id="annot-svg" viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" class="outil-' + E.outil + '">' +
      (E.src ? '<image href="' + E.src + '" x="0" y="0" width="' + W + '" height="' + H + '" preserveAspectRatio="xMidYMid slice"/>' : '<rect width="' + W + '" height="' + H + '" fill="#fff"/>' + grille(H)) +
      '<g class="calque">' + calque() + '</g></svg></div>' +
      '<div class="annot-outils">' +
      '<div class="annot-rang" role="toolbar" aria-label="Outils">' + outils.map((o) => '<button type="button" class="annot-outil" data-outil="' + o[0] + '" aria-pressed="' + (E.outil === o[0]) + '">' + ico(o[2]) + '<span>' + o[1] + '</span></button>').join('') +
      (E.schema ? '<button type="button" class="annot-outil" data-a="symboles" aria-expanded="' + E.symboles + '">' + ico('<rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8"/><rect x="3" y="13" width="8" height="8"/><rect x="13" y="13" width="8" height="8"/>') + '<span>Symboles</span></button>' : '') + '</div>' +
      (E.symboles ? '<div class="annot-rang annot-symb">' + SYMBOLES.map((s, k) => '<button type="button" class="annot-puce" data-symb="' + k + '">' + esc(s[0]) + '</button>').join('') + '</div>' : '') +
      '<div class="annot-rang">' + COULEURS.map((c) => '<button type="button" class="annot-coul" data-coul="' + c[0] + '" style="--c:' + c[0] + '" aria-label="' + c[1] + '" aria-pressed="' + (E.c === c[0]) + '"></button>').join('') +
      '<span class="annot-sep"></span>' + EPAIS.map((p) => '<button type="button" class="annot-ep" data-ep="' + p[0] + '" aria-pressed="' + (E.w === p[0]) + '" aria-label="Trait ' + p[1].toLowerCase() + '"><i style="height:' + Math.round(p[0] / 2 + 1) + 'px"></i></button>').join('') +
      '<span class="annot-sep"></span><button type="button" class="annot-b" data-a="retour"' + (E.pile.length ? '' : ' disabled') + '>' + ico('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>') + '<span class="vh">Annuler la dernière action</span></button></div>' +
      (sel ? '<div class="annot-rang annot-selact"><span>Élément sélectionné</span>' + (editable ? '<button type="button" class="annot-b" data-a="modifier">Modifier le texte</button>' : '') + '<button type="button" class="annot-b danger" data-a="suppr">Supprimer</button></div>'
        : '<p class="annot-aide">' + aide() + '</p>') + '</div>' +
      (E.saisie ? '<div class="annot-saisie"><form><label><span>' + esc(E.saisie.label) + '</span><textarea rows="3" required>' + esc(E.saisie.val || '') + '</textarea></label>' +
        '<div class="annot-saisie-b"><button type="button" class="annot-b" data-a="saisieNon">Annuler</button><button type="submit" class="annot-b ok">Valider</button></div></form></div>' : '');
    ajuster(el);
    if (E.saisie) {
      const f = el.querySelector('.annot-saisie form'), ta = f.querySelector('textarea');
      setTimeout(() => { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }, 30);
      f.addEventListener('submit', (ev) => { ev.preventDefault(); const v = ta.value.trim(); const s = E.saisie; E.saisie = null; if (v) s.ok(v); dessiner(); });
    }
  }
  function grille(H) {
    let g = '<g stroke="#E6EBF1" stroke-width="1">';
    for (let x = 50; x < W; x += 50) g += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + H + '"/>';
    for (let y = 50; y < H; y += 50) g += '<line x1="0" y1="' + y + '" x2="' + W + '" y2="' + y + '"/>';
    return g + '</g>';
  }
  function calque() {
    let h = E.annots.map((o, i) => elt(o, i)).join('');
    if (E.enCours) h += elt(E.enCours);
    if (E.sel >= 0 && E.annots[E.sel]) { const r = bbox(E.annots[E.sel]); h += '<rect class="annot-sel" x="' + f1(r[0] - 10) + '" y="' + f1(r[1] - 10) + '" width="' + f1(r[2] - r[0] + 20) + '" height="' + f1(r[3] - r[1] + 20) + '"/>'; }
    return h;
  }
  function majCalque() { const g = el.querySelector('#annot-svg .calque'); if (g) { g.innerHTML = calque(); ajuster(g); } }
  function aide() {
    return {
      select: 'Touchez un élément pour le sélectionner, puis faites-le glisser pour le déplacer.',
      trait: 'Dessinez au doigt ou à la souris, par exemple le cheminement d’un câble.',
      ligne: 'Faites glisser pour tracer une ligne droite.',
      fleche: 'Faites glisser depuis le texte vers l’équipement visé.',
      texte: 'Touchez l’endroit où placer une bulle de texte.',
      repere: 'Touchez pour poser un repère numéroté (1, 2, 3…).',
      croix: 'Faites glisser sur l’équipement à déposer.',
      cadre: 'Faites glisser pour entourer une zone.',
      boite: 'Faites glisser pour dessiner un équipement, ou choisissez un symbole.'
    }[E.outil];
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
  function demander(label, val, ok) { E.saisie = { label: label, val: val, ok: ok }; dessiner(); }

  function down(e) {
    if (!E || E.saisie || !e.target.closest('#annot-svg')) return;
    e.preventDefault();
    E.geste = true;
    const s = el.querySelector('#annot-svg'); s.setPointerCapture(e.pointerId);
    const p = pt(e);
    if (E.outil === 'select') {
      const g = e.target.closest('[data-i]');
      E.sel = g ? Number(g.dataset.i) : -1;
      E.drag = g ? { p: p, moved: false, avant: JSON.stringify(E.annots) } : null;
      majCalque();
      return;
    }
    E.sel = -1;
    if (E.outil === 'texte') { demander('Texte de la bulle', '', (v) => { memo(); E.annots.push({ t: 'texte', x: p[0], y: p[1], txt: v, c: E.c === '#FFFFFF' ? '#E3262B' : E.c }); E.sel = E.annots.length - 1; }); return; }
    if (E.outil === 'repere') { memo(); E.annots.push({ t: 'repere', x: p[0], y: p[1], n: prochainNum(), c: E.c === '#E3262B' ? '#E0229B' : E.c }); dessiner(); return; }
    if (E.outil === 'trait') E.enCours = { t: 'trait', c: E.c, w: E.w, pts: [p] };
    else E.enCours = { t: E.outil, c: E.outil === 'boite' ? '#333' : E.c, w: E.outil === 'boite' ? 3 : E.w, x1: p[0], y1: p[1], x2: p[0], y2: p[1] };
    majCalque();
  }
  function move(e) {
    if (!E) return;
    if (E.drag && E.sel >= 0) {
      const p = pt(e); deplacer(E.annots[E.sel], p[0] - E.drag.p[0], p[1] - E.drag.p[1]); E.drag.p = p; E.drag.moved = true; majCalque(); return;
    }
    if (!E.enCours) return;
    const p = pt(e);
    if (E.enCours.t === 'trait') { const l = E.enCours.pts[E.enCours.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 3) E.enCours.pts.push(p); }
    else { E.enCours.x2 = p[0]; E.enCours.y2 = p[1]; }
    majCalque();
  }
  function up() {
    if (!E || !E.geste) return;
    E.geste = false;
    if (E.drag) { if (E.drag.moved) { E.pile.push(E.drag.avant); E.modifie = true; } E.drag = null; dessiner(); return; }
    const o = E.enCours; E.enCours = null;
    if (!o) { if (E.outil === 'select') dessiner(); return; }
    const petit = o.t === 'trait' ? o.pts.length < 2 : Math.hypot(o.x2 - o.x1, o.y2 - o.y1) < 10;
    if (o.t === 'boite') {
      if (petit) { o.x1 -= 80; o.y1 -= 45; o.x2 = o.x1 + 160; o.y2 = o.y1 + 90; }
      demander('Nom de l’équipement', '', (v) => { memo(); o.txt = v; E.annots.push(o); E.sel = E.annots.length - 1; });
      return;
    }
    if (petit) { majCalque(); return; }
    memo(); E.annots.push(o); dessiner();
  }

  function clic(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.outil) { E.outil = b.dataset.outil; E.sel = -1; dessiner(); return; }
    if (b.dataset.coul) { E.c = b.dataset.coul; if (E.sel >= 0) { memo(); const o = E.annots[E.sel]; if (o.t === 'boite') o.f = b.dataset.coul === '#FFFFFF' ? '#fff' : b.dataset.coul + '55'; else o.c = b.dataset.coul; } dessiner(); return; }
    if (b.dataset.ep) { E.w = Number(b.dataset.ep); if (E.sel >= 0 && E.annots[E.sel].w && E.annots[E.sel].t !== 'boite') { memo(); E.annots[E.sel].w = E.w; } dessiner(); return; }
    if (b.dataset.symb) {
      const s = SYMBOLES[Number(b.dataset.symb)], H = hauteur(E.ratio);
      memo(); E.annots.push({ t: 'boite', x1: W / 2 - 80, y1: H / 2 - 50, x2: W / 2 + 80, y2: H / 2 + 50, txt: s[0], f: s[1], c: '#333', w: 3 });
      E.sel = E.annots.length - 1; E.outil = 'select'; E.symboles = false; dessiner(); return;
    }
    const a = b.dataset.a;
    if (a === 'symboles') { E.symboles = !E.symboles; dessiner(); return; }
    if (a === 'retour') { const s = E.pile.pop(); if (s) { E.annots = JSON.parse(s); E.sel = -1; } dessiner(); return; }
    if (a === 'suppr') { if (E.sel >= 0) { memo(); E.annots.splice(E.sel, 1); E.sel = -1; } dessiner(); return; }
    if (a === 'modifier') {
      const o = E.annots[E.sel];
      demander(o.t === 'repere' ? 'Numéro du repère' : 'Texte', String(o.t === 'repere' ? o.n : o.txt), (v) => { memo(); if (o.t === 'repere') o.n = v; else { o.txt = v; delete o.lw; } });
      return;
    }
    if (a === 'saisieNon') { E.saisie = null; dessiner(); return; }
    if (a === 'terminer') { const res = E.annots, cb = E.onSave; fermer(); if (cb) cb(res); return; }
    if (a === 'annuler') { if (E.modifie && !window.confirm('Abandonner les modifications de cette image ?')) return; fermer(); }
  }
  function clavier(e) {
    if (!E || E.saisie) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && E.sel >= 0 && !/input|textarea/i.test(e.target.tagName)) { memo(); E.annots.splice(E.sel, 1); E.sel = -1; dessiner(); e.preventDefault(); }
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

  SONDE.annot = { svg, ajuster, ouvrir, signer, hauteur, SYMBOLES };
})();
