/* © 2026 Astridsen. Tous droits réservés. Logiciel confidentiel, toute copie, modification, diffusion ou rétro-ingénierie est interdite sans accord écrit d'Astridsen. */
/* JALON by Astridsen : données, persistance et jeu de démonstration.
   Tout est enregistré dans le navigateur (localStorage) de l'appareil. */
(function () {
  'use strict';
  const SONDE = (window.SONDE = window.SONDE || {});

  /* ---------- Outils ---------- */
  const JOUR = 864e5;
  const pad = (n) => String(n).padStart(2, '0');
  const U = {
    esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    uid(p) { return (p || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); },
    iso(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); },
    today() { return U.iso(new Date()); },
    parse(iso) { const p = String(iso).slice(0, 10).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12); },
    addDays(iso, n) { const d = U.parse(iso); d.setDate(d.getDate() + n); return U.iso(d); },
    diffDays(a, b) { return Math.round((U.parse(b) - U.parse(a)) / JOUR); },
    monday(iso) { const d = U.parse(iso); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return U.iso(d); },
    stamp(iso, hm) { const d = U.parse(iso); const t = (hm || '12:00').split(':').map(Number); d.setHours(t[0], t[1] || 0, 0, 0); return d.toISOString(); },
    now() { return new Date().toISOString(); },
    hm(stamp) { const d = new Date(stamp); return pad(d.getHours()) + ':' + pad(d.getMinutes()); },
    dayOf(stamp) { return U.iso(new Date(stamp)); },
    frDate(iso, style) {
      if (!iso) return '—';
      const d = U.parse(iso);
      if (style === 'long') return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      if (style === 'jour') return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
      if (style === 'court') return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).replace('.', '');
      if (style === 'jc') return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }).replace('.', '');
      return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
    },
    frStamp(stamp) {
      if (!stamp) return '—';
      const d = new Date(stamp);
      return U.frDate(U.iso(d)) + ' à ' + pad(d.getHours()) + 'h' + pad(d.getMinutes());
    },
    fr(x, dec) { dec = dec || 0; return Number(x || 0).toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec }); },
    clone(o) { return JSON.parse(JSON.stringify(o)); },
    sum(a, f) { return a.reduce((t, x) => t + (f ? f(x) : x), 0); },
    plural(n, s, p) { return n + ' ' + (n > 1 ? (p || s + 's') : s); }
  };
  SONDE.util = U;

  /* ---------- Profils ---------- */
  const ROLES = {
    tech: { nom: 'Technicien', droits: ['saisir'] },
    charge: { nom: 'Chargé d’affaires', droits: ['saisir', 'planifier', 'creer', 'valider', 'envoyer', 'piloter'] },
    resp: { nom: 'Responsable d’agence', droits: ['saisir', 'planifier', 'creer', 'valider', 'envoyer', 'piloter'] }
  };
  SONDE.ROLES = ROLES;

  const USERS = [
    { id: 'kb', prenom: 'Karim', nom: 'Benali', role: 'tech', fonction: 'Technicien d’études', secteur: 'Seine-et-Marne', couleur: '#1C4F8C' },
    { id: 'jm', prenom: 'Julie', nom: 'Moreau', role: 'tech', fonction: 'Technicienne d’études', secteur: 'Val-de-Marne et Paris Est', couleur: '#0E7A72' },
    { id: 'tl', prenom: 'Thomas', nom: 'Lefèvre', role: 'tech', fonction: 'Technicien d’études', secteur: 'Essonne', couleur: '#7A4AB0' },
    { id: 'sd', prenom: 'Sophie', nom: 'Durand', role: 'charge', fonction: 'Chargée d’affaires', secteur: 'Île-de-France Est', couleur: '#B8461A' },
    { id: 'mp', prenom: 'Marc', nom: 'Petit', role: 'resp', fonction: 'Responsable d’agence', secteur: 'Île-de-France', couleur: '#33415C' }
  ];

  /* ---------- Données d'étude de démonstration ---------- */
  function inter(client) {
    return [
      { role: 'Maître d’ouvrage', nom: 'Enedis, chargé de projets IRVE' },
      { role: 'Client', nom: client },
      { role: 'Entreprise de travaux', nom: 'CIRCET' }
    ];
  }

  /* Étude REA : int = [total, à desservir, boxées], ext = [total, à desservir]. complet = réseau déjà réparti. */
  function reaData(o) {
    const d = {
      inter: inter(o.client),
      acces: { badge: true, digicode: true, telecommande: o.int[0] > 0, cle: false, boite: true, note: '' },
      zones: {
        int: { nom: o.nomInt || 'Sous-sol −1', total: o.int[0], desservir: o.int[1], box: o.int[2] || 0 },
        ext: { nom: 'Parking extérieur', total: o.ext[0], desservir: o.ext[1], box: 0 }
      },
      ccpcInt: o.int[1] > 40 ? '3 directions' : '2 directions',
      ccpcExt: '2 directions',
      tcs: [], travees: [], rembt: [],
      c: { hMin: 2.1, hMax: 2.6, sous2m: o.sous2m || 0, percements: 3, enrobe: o.ext[1] ? 40 : 0, gazon: 0, dta: o.dta || 'confirmer',
        stoproues: true, deplacement: false, vegetation: false, marquage: true, protections: o.ext[1] > 0 },
      photos: {}, demoPhotos: {}
    };
    if (o.complet) {
      const tcIds = ['TC-A', 'TC-B', 'TC-C'];
      let reste = o.int[1], n = 1;
      while (reste > 0) {
        const p = Math.min(reste, n % 2 ? 16 : 22);
        const tc = tcIds[Math.floor((n - 1) / 2)] || 'TC-C';
        d.travees.push({ id: 'T' + n, tc: tc, places: p, long: 30 + ((n * 17) % 50), pose: n % 3 === 0 ? 'chemin' : 'colliers' });
        reste -= p; n++;
      }
      const used = Array.from(new Set(d.travees.map((t) => t.tc)));
      used.forEach((id, i) => d.tcs.push({ id: id, long: 30 + i * 8, pose: i % 2 ? 'tranchee' : 'colliers' }));
      let r = o.ext[1], m = 1;
      while (r > 0) { const p = Math.min(r, 10); d.rembt.push({ id: 'R' + m, places: p, long: 15 + m * 6 }); r -= p; m++; }
      const reps = ['Accès', 'CCPC intérieur'].concat(d.tcs.map((t) => t.id), d.travees.map((t) => t.id));
      if (d.rembt.length) reps.push('CCPC extérieur', ...d.rembt.map((x) => x.id));
      reps.push('Point de terre');
      const manque = o.sansPhoto || [];
      reps.forEach((r2, i) => { if (manque.indexOf(r2) < 0) d.demoPhotos[r2] = 1 + (i % 2); });
    } else {
      d.demoPhotos = {};
    }
    return d;
  }

  /* Étude colonne électrique */
  function colData(o) {
    return {
      inter: inter(o.client),
      acces: { badge: true, digicode: true, telecommande: false, cle: !!o.cle, boite: false, note: '' },
      imm: { niveaux: o.niveaux, logements: o.logements, puissance: o.puissance || 9, sg: o.sg || 12, comptage: o.comptage || 'palier' },
      col: { nature: o.nature || 'Colonne cuivre d’origine', etat: o.etat || 'vetuste', emplacement: 'Gaine palière', calibre: o.calibre || 160, coffretPied: true, hauteurNiveau: 2.9 },
      c: { dta: o.dta || 'confirmer', percements: o.niveaux, sous2m: 0, hMin: 2.5, hMax: 3.2, gaineClient: !!o.gaineClient, trappes: true },
      photos: {},
      demoPhotos: o.complet ? { 'Accès': 1, 'Pied de colonne': 2, 'Gaine palière': 2, 'Comptage': 1, 'Point de terre': 1 } : {}
    };
  }


  /* ---------- Étude raccordement / augmentation de puissance ---------- */
  /* Catalogue « Sortie matériel » (codes SERVAL) */
  const MATERIEL_RAC = [
    ['6902428', 'DISTRIB 200A S35 NIV CCPI CPF'], ['', 'DISTRIB 200A S35 ARR CCPI CPF'], ['', 'DISTRIB 400A de niveau DEPAGNE'],
    ['Hors marché, voir magasin Enedis', 'KIT Double 4 liaisons pour S35 400A'], ['6940524', 'CCPI ENS CCPI MONO 60A DIST S35 TYPE CPF'], ['6940525', 'CCPI ENS CCPI TRI 60A DIST S35 TYPE CPF'],
    ['6902652', 'SPCM Protection maximum 200A'], ['6902653', 'SPCM Protection maximum 400A'], ['6940528', 'RALLONGE DI MONO 2M 2*16Cu'], ['6940529', 'RALLONGE DI TRI 2M 4*16Cu'],
    ['6732910', 'Manchon de branchement démontable (Activité Avenant n°6)'], ['6981155', 'PAN TB 25X22 GP SH BL 2EBCP-AU'], ['6981220', 'PAN SYNT 25X55 BL TB+DB'],
    ['', 'Platine d’adaptation pour compteur électromécanique'], ['6930061', 'DISJ \'S\' DIF SEL 250V B 15A-45A'], ['6930062', 'DISJ \'S\' DIF SEL 250V B 30A-60A'],
    ['6930063', 'DISJ \'S\' DIF SEL 250V B 60A-90A'], ['6930066', 'DISJ \'S\' DIF SEL 440V T 10A-30A'], ['6930067', 'DISJ \'S\' DIF SEL 440V T 30A-60A'],
    ['', 'LINKY MONO'], ['', 'LINKY TRI'], ['6943512', 'NEUTRE T00'], ['6943514', 'FUSIBLE 45A T00'], ['6943513', 'FUSIBLE 60A T00'], ['6943520', 'FUSIBLE 90A T00'],
    ['6943450', 'NEUTRE SPCM T2 ENTRAXE 115'], ['6943009', 'FUSIBLE SPCM T2 ENTRAXE 115'], ['6943449', 'NEUTRE HPC 200A ENTRAXE 160'], ['6943413', 'FUSIBLE HPC 200A ENTRAXE 160'],
    ['Hors marché, voir magasin Enedis', 'KIT RACCO RAC FONTE (4 barrettes / 6 intercalaires)'], ['Dépannage', 'Distri 300x400 400A 4D arrivée 240mm² + 3 départs 150mm²'],
    ['Dépannage', 'Distri 300x400 400A 4D arrivée 240mm² + 2 départs 95mm²'], ['6902051', 'C400/P200/S20 + TLRPT + BOIT'], ['6902053', 'C400/P200/S20 + TELEREPORT + SOCLE'],
    ['', 'CABLE 4x95² RO2V CU'], ['', 'CABLE 3x240² + 1x70² AR2V ALLU'], ['', 'CABLE 4x25² AR2V'], ['', 'Câble 2x25² AR2V'], ['', 'C4 type 4']
  ];
  SONDE.MATERIEL_RAC = MATERIEL_RAC;

  /* Illustrations neutres pour la démonstration (pas de vraies photos de site) */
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
  function demoPhoto(db, nom) { const id = 'ph-demo-' + nom; if (db && !db.photos[id]) db.photos[id] = ILLUS[nom](); return id; }

  /* Symboles du synoptique et coffrets posés sur les photos, reliés au catalogue SERVAL (sortie matériel automatique) */
  const SYMBOLES_RAC = [
    { k: 'S35NIV', lib: 'S35\nNIV', forme: 'distrib', art: [['DISTRIB 200A S35 NIV CCPI CPF', 1]] },
    { k: 'S35ARR', lib: 'S35\nARR', forme: 'distrib', art: [['DISTRIB 200A S35 ARR CCPI CPF', 1]] },
    { k: 'DIST400', lib: 'Distrib.\n400A', forme: 'distrib', art: [['DISTRIB 400A de niveau DEPAGNE', 1]] },
    { k: 'SPCM200', lib: 'SPCM\n200A', forme: 'spcm', art: [['SPCM Protection maximum 200A', 1]] },
    { k: 'SPCM400', lib: 'SPCM\n400A', forme: 'spcm', art: [['SPCM Protection maximum 400A', 1]] },
    { k: 'FUS', lib: '3 fusibles\n+ neutre', forme: 'fus', art: [['NEUTRE SPCM T2 ENTRAXE 115', 1], ['FUSIBLE SPCM T2 ENTRAXE 115', 3]] },
    { k: 'CCPIM', lib: 'CCPI\nmono', forme: 'coffret', art: [['CCPI ENS CCPI MONO 60A DIST S35 TYPE CPF', 1]] },
    { k: 'CCPIT', lib: 'CCPI\ntri', forme: 'coffret', art: [['CCPI ENS CCPI TRI 60A DIST S35 TYPE CPF', 1]] },
    { k: 'CCPC', lib: 'CCPC\nSYNTH', forme: 'ccpc', art: [] },
    { k: 'LINKYM', lib: 'Linky', forme: 'linky', art: [['LINKY MONO', 1]] },
    { k: 'LINKYT', lib: 'Linky\ntri', forme: 'linky', art: [['LINKY TRI', 1]] },
    { k: 'C4', lib: 'C4\n400A', forme: 'c4', art: [['C4 type 4', 1]] },
    { k: 'C400', lib: 'C400\nP200', forme: 'c4', art: [['C400/P200/S20 + TLRPT + BOIT', 1]] },
    { k: 'DISTRI4D', lib: 'Distri\n400A 4D', forme: 'coffret', art: [['Distri 300x400 400A 4D arrivée 240mm² + 3 départs 150mm²', 1]] },
    { k: 'ECP3D', lib: 'ECP3D\nRéseau', forme: 'ecp', art: [] },
    { k: 'ECP2D', lib: 'ECP\n2D', forme: 'ecp', art: [] },
    { k: 'COFFRET', lib: 'Coffret', forme: 'coffret', art: [] },
    { k: 'MASQUE', lib: '', forme: 'masque', art: [] }
  ];
  /* Types de câble : libellé affiché, article SERVAL correspondant (vide : ajouté en « autre article ») */
  const CABLES_RAC = [
    ['AR2V 3x240² + 1x70²', 'CABLE 3x240² + 1x70² AR2V ALLU'], ['AR2V 3x240² + 1x115²', ''], ['AR2V 3x150² + 1x70²', ''], ['AR2V 3x95² + 1x50²', ''],
    ['RO2V 4x95² Cu', 'CABLE 4x95² RO2V CU'], ['AR2V 4x25²', 'CABLE 4x25² AR2V'], ['AR2V 2x25²', 'Câble 2x25² AR2V'], ['RO2V 4x16²', ''], ['RO2V 2x16²', '']
  ];
  SONDE.SYMBOLES_RAC = SYMBOLES_RAC;
  SONDE.CABLES_RAC = CABLES_RAC;

  function vueRac(photo, ratio, lieu, annots, opts) {
    return Object.assign({ id: U.uid('vu'), photo: photo, ratio: ratio, lieu: lieu || '', annots: annots || [], adresse: false, demande: false, bandeau: '', pleine: false, nouvellePage: false }, opts || {});
  }
  /* Retire des études raccordement le contenu d'exemple (photos, légendes, synoptiques, travaux) :
     c'est au technicien de prendre ses photos et de dessiner. Ce qu'il a ajouté lui-même est conservé. */
  function nettoyerDemoRac(db) {
    const demo = racData({}, null), sig = (o) => JSON.stringify(o);
    const sch = new Set(); demo.schemas.forEach((x) => x.annots.forEach((o) => sch.add(sig(o))));
    const txt = new Set(demo.travauxClient.concat(demo.travauxEnedis).map((l) => l.txt).concat(['Pose du câble AR2V 3x240² + 1x115² sur 12 m']));
    const estDemo = (v) => String(v.photo || '').indexOf('ph-demo-') === 0;
    db.affaires.filter((a) => a.type === 'RAC').forEach((a) => {
      const d = normRac(a.data);
      d.existant = d.existant.filter((v) => !estDemo(v));
      d.projete = d.projete.filter((v) => !estDemo(v));
      d.schemas.forEach((x) => {
        const ancienneDemo = x.annots.some((o) => o.t === 'boite');
        x.annots = x.annots.filter((o) => !sch.has(sig(o)) && !(ancienneDemo && (o.t === 'boite' || o.t === 'ligne' || (o.t === 'texte' && o.c === '#FFFFFF'))));
      });
      d.travauxClient = d.travauxClient.filter((l) => !txt.has(l.txt));
      d.travauxEnedis = d.travauxEnedis.filter((l) => !txt.has(l.txt));
      if (d.travauxEnedisIntro === demo.travauxEnedisIntro) d.travauxEnedisIntro = '';
      if (d.infoTech === demo.infoTech) d.infoTech = '';
      if (d.intervenants.moa.contact === 'Chargé de projet raccordement') d.intervenants.moa.contact = '';
      if (d.intervenants.be.contact === 'Technicien d’études CIRCET') d.intervenants.be.contact = '';
    });
    db.versions = db.versions.filter((v) => !(v.type === 'RAC' && JSON.stringify(v.snap || {}).indexOf('ph-demo-') >= 0));
  }

  /* Reprend une étude raccordement enregistrée avec l'ancienne organisation (couverture + planches) */
  function normRac(d) {
    if (!d || d.existant) return d;
    d.v = 2; d.existant = []; d.projete = []; d.infoTech = d.infoTech || '';
    if (d.couverture && d.couverture.photo) d.existant.push(vueRac(d.couverture.photo, d.couverture.ratio, '', d.couverture.annots, { adresse: true, demande: true }));
    (d.planches || []).forEach((p) => p.vues.forEach((v, i) => {
      (p.etat === 'existant' ? d.existant : d.projete).push(vueRac(v.photo, v.ratio, v.lieu, v.annots, { bandeau: i === 0 ? p.bandeau || '' : '', pleine: p.vues.length === 1, nouvellePage: i === 0 }));
    }));
    delete d.planches; delete d.couverture;
    return d;
  }

  function racData(o, db) {
    const d = {
      v: 2, titre: 'ÉTUDE - Augmentation de puissance', version: 'V-01', lot: o.lot || '', dateEdition: U.today(),
      cm: o.cm || '', escalier: '', accesMoyen: 'par le client', demande: o.demande || '',
      intervenants: {
        moa: { org: 'ENEDIS\nService Raccordement et Ingénierie', contact: '' },
        be: { org: 'CIRCET\nBureau d’études', contact: '' },
        syndic: { org: '', contact: '' }, client: { org: o.client || '', contact: '' }, autres: ''
      },
      existant: [], projete: [], infoTech: '',
      travauxClient: [], travauxEnedisIntro: '', travauxEnedis: [],
      schemas: [{ id: U.uid('sc'), etat: 'existant', ratio: 0.62, annots: [] }, { id: U.uid('sc'), etat: 'projete', ratio: 0.62, annots: [] }],
      materiel: { q: MATERIEL_RAC.map(() => 0), extra: [], tout: true },
      signatures: { enedis: null, syndic: null, be: null, dateTravaux: '' },
      photos: {}, demoPhotos: {}
    };
    if (o.vierge) return d;
    const B = '#1E88E5', R = '#E3262B', M = '#E0229B';
    const lg = (x, y, ax, ay, txt, c, g) => ({ t: 'legende', x, y, ax, ay, txt, c, g: !!g });
    const eq = (k, x1, y1, x2, y2, pose, lib) => Object.assign({ t: 'equip', k, x1, y1, x2, y2, pose: !!pose }, lib ? { lib } : {});
    const cb = (pts, type, long, pose) => ({ t: 'cable', pts, type: type || '', long: long || 0, pose: !!pose, c: pose ? R : B, w: 7 });
    d.lot = 'LOT 5'; d.cm = '1D002'; d.demande = 'Passage de C5 triphasé en C4 400A';
    d.intervenants.moa.contact = 'Chargé de projet raccordement';
    d.intervenants.be.contact = 'Technicien d’études CIRCET';
    const hall = demoPhoto(db, 'hall'), compt = demoPhoto(db, 'comptage');
    d.existant = [
      vueRac(demoPhoto(db, 'facade'), 0.72, '', [], { adresse: true, demande: true }),
      vueRac(hall, 1.333, 'RDC : Hall d’entrée', [
        lg(560, 90, 500, 260, 'S35 + 1 triphasé client\net un autre triphasé', B), lg(40, 780, 440, 620, 'SPCM 200A', B),
        lg(760, 760, 700, 640, 'SPCM 400A', B), lg(700, 1060, 620, 920, 'CCPC', B)]),
      vueRac(compt, 1.333, 'RDC : Commerce', [lg(380, 920, 650, 720, 'Comptage triphasé du client', B)])
    ];
    d.projete = [
      vueRac(hall, 1.333, 'RDC : Hall d’entrée', [
        lg(30, 90, 420, 260, 'On dépose le CCPI triphasé du\nclient avec le câble 4x16²/8m', R),
        { t: 'croix', x1: 470, y1: 730, x2: 650, y2: 980, c: R, w: 8 },
        { t: 'trait', c: R, w: 9, pts: [[590, 700], [590, 760], [600, 1000], [560, 1090], [420, 1120], [240, 1120], [150, 1100]] },
        eq('ECP3D', 40, 880, 210, 1090, true), { t: 'repere', x: 150, y: 1100, n: 1, c: M },
        lg(30, 560, 560, 820, 'On dépose le câble existant et on pose\nun nouveau coffret ECP 3D Réseau au SPCM', R),
        lg(680, 1010, 600, 900, 'On dépose le CCPC', R), lg(300, 1200, 330, 1122, 'Câble AR2V 3x240² + 1x70²/5m', R, true)], { bandeau: 'Consignation au poste' }),
      vueRac(compt, 1.333, 'RDC : Commerce', [{ t: 'croix', x1: 550, y1: 360, x2: 760, y2: 840, c: R, w: 9 }, lg(300, 930, 650, 840, 'On dépose le comptage triphasé', R)]),
      vueRac(demoPhoto(db, 'soussol'), 1.333, 'R-1 : Sous-sol commerce', [
        { t: 'trait', c: R, w: 9, pts: [[0, 360], [200, 380], [420, 430], [600, 470]] }, { t: 'repere', x: 600, y: 470, n: 2, c: M },
        { t: 'ligne', x1: 600, y1: 470, x2: 600, y2: 640, c: R, w: 9 }, eq('C4', 400, 640, 760, 960, true, 'C4 400A\ntype 4'),
        lg(300, 1160, 560, 960, 'On pose un C4 400A type 4', R)], { pleine: true })
    ];
    d.infoTech = 'Accès au sous-sol par le commerce, clés auprès du gérant.\nPrévoir la consignation au poste avant la reprise du pied de colonne.';
    d.travauxClient = [
      { txt: 'Pose d’un coffret ECP 2D et d’un coffret ECP 3D Réseau', rouge: false },
      { txt: 'Réalisation d’un percement de 110 mm en biais de l’intérieur du coffret ECP 3D Réseau à l’entrée de l’immeuble', rouge: false },
      { txt: 'Réalisation d’un mur pour poser le coffret ECP 2D', rouge: false }
    ];
    d.travauxEnedisIntro = 'Travaux en deux parties : reprise de pied de colonne et travaux sur le C4';
    d.travauxEnedis = [
      { txt: 'Consignation à réaliser au poste', rouge: true }, { txt: 'Dépose du CCPI triphasé avec le câble 4x16² sur 8 m', rouge: false },
      { txt: 'Dépose du comptage triphasé', rouge: false }, { txt: 'Dépose du CCPC', rouge: false }, { txt: 'Dépose du câble 3x150² + 1x70² sur 2 m', rouge: false },
      { txt: 'Pose du câble AR2V 3x240² + 1x70² sur 12 m', rouge: false }, { txt: 'Pose d’un C4 400A type 4', rouge: false }
    ];
    const colonne = [cb([[470, 20], [470, 190]]), cb([[610, 20], [610, 330]]), cb([[530, 250], [740, 250], [740, 280]]),
      eq('S35NIV', 410, 190, 530, 330), eq('SPCM200', 410, 330, 530, 460), eq('SPCM400', 550, 330, 670, 460), eq('LINKYM', 700, 280, 780, 380)];
    d.schemas = [
      { id: U.uid('sc'), etat: 'existant', ratio: 0.62, annots: colonne.concat([
        cb([[410, 280], [190, 280], [190, 320]], 'RO2V 4x16²', 8), eq('LINKYT', 150, 320, 230, 420),
        eq('CCPC', 560, 460, 660, 560), cb([[610, 560], [610, 590], [190, 590]], 'AR2V 3x150² + 1x70²', 2)]) },
      { id: U.uid('sc'), etat: 'projete', ratio: 0.62, annots: colonne.concat([
        eq('FUS', 420, 470, 480, 520, true), eq('FUS', 560, 470, 620, 520, true),
        cb([[610, 460], [610, 590], [190, 590], [190, 540]], 'AR2V 3x240² + 1x70²', 5, true), eq('ECP3D', 140, 430, 240, 540, true),
        eq('C4', 820, 130, 940, 240, true), cb([[880, 240], [880, 330], [940, 330], [940, 470]], 'AR2V 3x240² + 1x70²', 7, true), eq('ECP2D', 900, 470, 980, 580, true)]) }
    ];
    return d;
  }

  /* ---------- Jeu de démonstration, daté par rapport à aujourd'hui ---------- */
  function ouvre(iso, decal) {
    if (!decal) return iso;
    const d = U.parse(iso).getDay();
    if (d === 6) return U.addDays(iso, decal < 0 ? -1 : 2);
    if (d === 0) return U.addDays(iso, decal < 0 ? -2 : 1);
    return iso;
  }

  function seed() {
    const T = U.today();
    const db = { version: 3, racV2: true, racVierge: true, imgIdb: true, creeLe: U.now(), users: U.clone(USERS), affaires: [], visites: [], versions: [], journal: [], photos: {}, reglages: {} };
    const log = (at, userId, affaireId, txt) => db.journal.push({ id: U.uid('j'), at: at, userId: userId, affaireId: affaireId, txt: txt });

    /* type, réf, résidence, adresse, ville, client, tech, étape, décalage (jours), heure, options */
    const L = [
      ['REA', 'IRVE-77-0418', 'Résidence Le Clos des Érables', '14 allée des Vergers', '77000 Melun', 'Cabinet Ferrand, syndic', 'kb', 'planif', 0, '08:30', { int: [64, 60, 12], ext: [20, 18], complet: true, sous2m: 12, sansPhoto: ['TC-B', 'T3', 'R2', 'Point de terre'] }],
      ['COL', 'COL-75-0133', 'Immeuble Oberkampf', '42 rue Oberkampf', '75011 Paris', 'Foncia Paris 11', 'kb', 'planif', 0, '11:00', { niveaux: 6, logements: 18 }],
      ['REA', 'IRVE-77-0425', 'Résidence Les Hauts du Parc', '3 rue du Parc', '77100 Meaux', 'Syndic bénévole', 'kb', 'planif', 0, '14:30', { int: [0, 0], ext: [32, 30] }],
      ['REA', 'IRVE-94-0207', 'Résidence Les Tilleuls', '8 avenue Foch', '94000 Créteil', 'Nexity Créteil', 'jm', 'planif', 0, '09:00', { int: [48, 40, 6], ext: [0, 0] }],
      ['COL', 'COL-75-0141', 'Immeuble Voltaire', '115 boulevard Voltaire', '75011 Paris', 'Citya Voltaire', 'jm', 'planif', 0, '14:00', { niveaux: 7, logements: 26 }],
      ['REA', 'IRVE-91-0312', 'Le Domaine des Sources', '27 rue des Sources', '91000 Évry-Courcouronnes', 'Loiselet & Daigremont', 'tl', 'planif', 0, '10:00', { int: [72, 66, 10], ext: [12, 10] }],
      ['REA', 'IRVE-77-0389', 'Résidence Le Belvédère', '5 place du Marché', '77300 Fontainebleau', 'Cabinet Ferrand, syndic', 'kb', 'envoyee', -6, '09:00', { int: [40, 36, 4], ext: [10, 8], complet: true, jourMeme: true }],
      ['REA', 'IRVE-91-0287', 'Les Jardins de Massy', '12 allée Ampère', '91300 Massy', 'Immo de France', 'tl', 'envoyee2', -12, '10:30', { int: [56, 50, 8], ext: [0, 0], complet: true }],
      ['COL', 'COL-75-0118', 'Immeuble Daumesnil', '210 avenue Daumesnil', '75012 Paris', 'Foncia Paris 12', 'jm', 'validee', -3, '09:30', { niveaux: 8, logements: 32, complet: true, etat: 'vetuste' }],
      ['REA', 'IRVE-94-0199', 'Résidence du Lac', '2 rue du Lac', '94100 Saint-Maur-des-Fossés', 'Nexity Saint-Maur', 'jm', 'editee', -1, '14:00', { int: [38, 34, 2], ext: [8, 6], complet: true }],
      ['REA', 'IRVE-77-0402', 'Parc Saint-Exupéry', '40 rue Saint-Exupéry', '77500 Chelles', 'Syndic Oralia', 'kb', 'realisee', -1, '10:00', { int: [44, 40, 0], ext: [0, 0], complet: true, sansPhoto: ['Point de terre'] }],
      ['REA', 'IRVE-91-0305', 'Résidence Les Coteaux', '9 chemin des Coteaux', '91120 Palaiseau', 'Immo de France', 'tl', 'retard', -2, '14:00', { int: [30, 28, 0], ext: [6, 6] }],
      ['REA', 'IRVE-94-0215', 'Le Clos Saint-Michel', '17 rue Saint-Michel', '94200 Ivry-sur-Seine', 'Citya Ivry', 'jm', 'planif', 1, '10:00', { int: [52, 48, 6], ext: [0, 0] }],
      ['COL', 'COL-75-0150', 'Immeuble Gambetta', '88 avenue Gambetta', '75020 Paris', 'Foncia Paris 20', 'kb', 'planif', 2, '09:00', { niveaux: 5, logements: 15 }],
      ['REA', 'IRVE-91-0319', 'Résidence Bel Air', '6 rue de Bel Air', '91200 Athis-Mons', 'Loiselet & Daigremont', 'tl', 'planif', 3, '14:00', { int: [36, 30, 4], ext: [14, 12] }],
      ['REA', 'IRVE-77-0431', 'Résidence Les Peupliers', '21 rue des Peupliers', '77200 Torcy', 'Syndic Oralia', null, 'aplanif', 0, null, { int: [58, 52, 8], ext: [0, 0] }],
      ['COL', 'COL-75-0156', 'Immeuble Nation', '4 place de la Nation', '75012 Paris', 'Citya Nation', null, 'aplanif', 0, null, { niveaux: 6, logements: 22 }],
      ['REA', 'IRVE-94-0181', 'Les Terrasses de Seine', '1 quai de Seine', '94400 Vitry-sur-Seine', 'Nexity Vitry', 'jm', 'envoyee', -15, '09:00', { int: [60, 56, 6], ext: [0, 0], complet: true, delai: 1 }],
      ['REA', 'IRVE-77-0366', 'Résidence Victor Hugo', '33 avenue Victor Hugo', '77400 Lagny-sur-Marne', 'Cabinet Ferrand, syndic', 'kb', 'envoyee', -20, '10:00', { int: [34, 30, 2], ext: [12, 10], complet: true, jourMeme: true }],
      ['COL', 'COL-91-0044', 'Immeuble République', '7 rue de la République', '91100 Corbeil-Essonnes', 'Immo de France', 'tl', 'envoyee', -8, '11:00', { niveaux: 5, logements: 16, complet: true, delai: 2 }],
      ['REA', 'IRVE-94-0170', 'Résidence Les Lilas', '15 rue des Lilas', '94300 Vincennes', 'Citya Vincennes', 'jm', 'envoyee', -25, '09:30', { int: [42, 40, 4], ext: [0, 0], complet: true, jourMeme: true }],
      ['REA', 'IRVE-91-0270', 'Le Hameau du Bois', '2 allée du Bois', '91190 Gif-sur-Yvette', 'Loiselet & Daigremont', 'tl', 'envoyee', -28, '10:00', { int: [26, 24, 0], ext: [16, 14], complet: true, delai: 1 }],
      ['COL', 'COL-75-0097', 'Immeuble Bastille', '9 rue de la Roquette', '75011 Paris', 'Foncia Paris 11', 'kb', 'envoyee', -31, '14:00', { niveaux: 6, logements: 20, complet: true, jourMeme: true }],
      ['REA', 'IRVE-77-0351', 'Résidence du Château', '1 rue du Château', '77420 Champs-sur-Marne', 'Syndic Oralia', 'kb', 'envoyee', -35, '09:00', { int: [50, 46, 6], ext: [0, 0], complet: true, delai: 2 }],
      ['REA', 'IRVE-94-0162', 'Les Rives de Marne', '30 quai de Marne', '94340 Joinville-le-Pont', 'Nexity Joinville', 'jm', 'envoyee', -38, '10:00', { int: [62, 58, 8], ext: [0, 0], complet: true, jourMeme: true }],
      ['REA', 'IRVE-91-0258', 'Résidence Les Acacias', '11 rue des Acacias', '91700 Sainte-Geneviève-des-Bois', 'Immo de France', 'tl', 'envoyee', -41, '14:30', { int: [28, 26, 0], ext: [10, 8], complet: true, delai: 3 }]
    ];

    L.forEach((r, i) => ajouterDemo(db, r, i + 1, T, log));
    seedRac(db, T, log);
    db.journal.sort((x, y) => (x.at < y.at ? -1 : 1));
    return db;
  }

  function ajouterDemo(db, r, n, T, log) {
    const i = typeof n === 'number' ? n - 1 : 7;
    const [type, ref, residence, adresse, ville, client, tech, etape, decal, heure, o] = r;
    const dateVis = ouvre(U.addDays(T, decal), decal);
    const a = {
      id: 'a' + n, ref: ref, type: type, residence: residence, adresse: adresse, ville: ville, client: client,
      chargeId: 'sd', techId: tech, prefi: type === 'REA' ? i % 4 !== 3 : false,
      ag: type === 'REA' ? U.addDays(T, 20 + ((i * 13) % 70)) : '',
      creeLe: U.stamp(U.addDays(dateVis, -14 - (i % 6)), '09:10'), creeParId: 'sd',
      data: type === 'REA' ? reaData(Object.assign({ client: client }, o)) : type === 'COL' ? colData(Object.assign({ client: client }, o)) : racData(Object.assign({ client: client, ref: ref }, o), db)
    };
    if (i === 11) a.ag = U.addDays(T, 12);
    db.affaires.push(a);
    log(a.creeLe, 'sd', a.id, 'Affaire créée');
    if (!tech) return;

    const v = { id: 'v' + n, affaireId: a.id, techId: tech, date: dateVis, heure: heure, duree: type === 'REA' ? 90 : 60,
      statut: 'planifiee', planifieLe: U.stamp(U.addDays(dateVis, -9), '16:20'), planifieParId: 'sd' };
    db.visites.push(v);
    log(v.planifieLe, 'sd', a.id, 'Visite planifiée le ' + U.frDate(v.date) + ' à ' + heure.replace(':', 'h'));

    const fait = ['realisee', 'editee', 'validee', 'envoyee', 'envoyee2'].indexOf(etape) >= 0;
    if (fait) {
      v.statut = 'realisee';
      v.debut = U.stamp(dateVis, heure); v.debutParId = tech;
      const fin = new Date(new Date(v.debut).getTime() + (v.duree + 10) * 60000);
      v.fin = fin.toISOString(); v.realiseeParId = tech;
      v.cr = {
        presents: type === 'REA' ? 'Gardien de la résidence, membre du conseil syndical' : 'Gardien de l’immeuble',
        observations: type === 'REA' ? 'Relevé complet du parking. Cheminement des câbles validé avec le gardien.' : 'Colonne relevée du pied jusqu’au dernier niveau. Gaine palière accessible à chaque étage.',
        reserves: i % 3 === 0 ? 'DTA amiante à transmettre par le syndic.' : '', accesOk: true
      };
      log(v.debut, tech, a.id, 'Visite démarrée');
      log(v.fin, tech, a.id, 'Visite clôturée, compte rendu enregistré');
    }
    if (etape === 'retard') { v.statut = 'encours'; v.debut = U.stamp(dateVis, heure); v.debutParId = tech; log(v.debut, tech, a.id, 'Visite démarrée'); }

    const editions = { editee: 1, validee: 1, envoyee: 1, envoyee2: 2 }[etape] || 0;
    for (let k = 1; k <= editions; k++) {
      const delai = o.jourMeme ? 0 : (o.delai || 1);
      const jourEd = k === 1 ? ouvre(U.addDays(dateVis, o.jourMeme ? 0 : Math.max(0, delai - 1)), -1) : ouvre(U.addDays(dateVis, 3), 1);
      const edite = k === 1 && o.jourMeme ? new Date(new Date(v.fin).getTime() + 15 * 60000).toISOString() : U.stamp(jourEd, k === 1 ? '17:05' : '11:40');
      const ver = { id: 'e' + n + '-' + k, affaireId: a.id, type: type, indice: k, statut: 'editee', editeeLe: edite, editeeParId: tech, histo: [] };
      ver.histo.push({ at: edite, userId: tech, action: 'Éditée' });
      log(edite, tech, a.id, 'Étude V0' + k + ' éditée');
      const last = k === editions;
      if (etape === 'envoyee2' && k === 1) {
        const rep = U.stamp(U.addDays(dateVis, 1), '09:30');
        ver.statut = 'a_reprendre'; ver.histo.push({ at: rep, userId: 'sd', action: 'Reprise demandée', commentaire: 'Ajouter le passage sous 2 m côté rampe et la photo du point de terre.' });
        log(rep, 'sd', a.id, 'Reprise de l’étude V01 demandée');
      }
      if (['validee', 'envoyee', 'envoyee2'].indexOf(etape) >= 0 && last) {
        const val = o.jourMeme ? new Date(new Date(edite).getTime() + 40 * 60000).toISOString()
          : k > 1 ? U.stamp(U.dayOf(edite), '16:30')
          : U.stamp(ouvre(U.addDays(dateVis, delai), 1), '09:40');
        ver.statut = 'validee'; ver.valideeLe = val; ver.valideeParId = 'sd';
        ver.histo.push({ at: val, userId: 'sd', action: 'Validée' });
        log(val, 'sd', a.id, 'Étude V0' + k + ' validée');
        if (etape !== 'validee') {
          const env = new Date(new Date(val).getTime() + 10 * 60000).toISOString();
          ver.statut = 'envoyee'; ver.envoyeeLe = env; ver.envoyeeParId = 'sd';
          ver.histo.push({ at: env, userId: 'sd', action: 'Envoyée à Enedis' });
          log(env, 'sd', a.id, 'Étude V0' + k + ' envoyée à Enedis');
        }
      }
      ver.snap = { a: identite(a), d: snapData(db, a.data) };
      db.versions.push(ver);
    }
  }

  /* Études raccordement de démonstration (ajoutées aussi aux données existantes) */
  function seedRac(db, T, log) {
    [
      ['RAC', 'RAC-PAR-26-000412', 'Immeuble 12 rue de l’Exemple', '12 rue de l’Exemple', '75011 Paris', 'Commerce du rez-de-chaussée', 'kb', 'planif', 0, '16:30', { vierge: true, lot: 'LOT 5', cm: '1D002', demande: 'Passage de C5 triphasé en C4 400A' }],
      ['RAC', 'RAC-PAR-26-000377', 'Immeuble 5 passage de l’Exemple', '5 passage de l’Exemple', '75012 Paris', 'Syndic bénévole', 'jm', 'planif', 1, '10:00', { vierge: true, lot: 'LOT 5', demande: 'Passage de C5 monophasé en C5 triphasé' }]
    ].forEach((r, k) => ajouterDemo(db, r, 'r' + (k + 1), T, log));
  }

  function identite(a) {
    return { ref: a.ref, type: a.type, residence: a.residence, adresse: a.adresse, ville: a.ville, client: a.client, prefi: a.prefi, ag: a.ag };
  }
  /* Copie figée des données d'étude au moment de l'édition (les photos sont référencées, pas dupliquées) */
  function snapData(db, d) { return U.clone(d); }

  /* ---------- Persistance ---------- */
  const KEY = 'sonde.db.v2', KEY_USER = 'sonde.utilisateur';
  let memo = null, saveTimer = null, onError = null;
  /* Si les données enregistrées sont illisibles et n'ont pas pu être mises de côté, on ne les écrase jamais */
  let protege = false, alerte = null;

  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { /* stockage indisponible : on travaille en mémoire */ }
    if (raw) {
      try { const db = JSON.parse(raw); if (db && (db.version === 2 || db.version === 3)) return migrer(db); }
      catch (e) { /* illisible : mis de côté ci-dessous */ }
      /* Données illisibles ou d'une version plus récente : on les garde de côté au lieu de les écraser */
      try { localStorage.setItem(KEY + '.secours', raw); alerte = 'Les données de cet appareil n’ont pas pu être lues : elles sont mises de côté et la démo est chargée.'; }
      catch (e) { protege = true; alerte = 'Les données de cet appareil n’ont pas pu être lues. Rien ne sera enregistré pour ne pas les écraser : mettez JALON à jour.'; }
      return seed();
    }
    const db = seed();
    write(db);
    return db;
  }
  /* Recharge les données écrites par un autre onglet, sans réécrire par-dessus */
  function recharger() { clearTimeout(saveTimer); memo = null; return load(); }
  /* Mise à niveau des données enregistrées par une version précédente */
  function migrer(db) {
    if (db.version === 2) {
      db.reglages = db.reglages || {};
      const log = (at, userId, affaireId, txt) => db.journal.push({ id: U.uid('j'), at: at, userId: userId, affaireId: affaireId, txt: txt });
      if (!db.affaires.some((a) => a.type === 'RAC')) seedRac(db, U.today(), log);
      db.journal.sort((x, y) => (x.at < y.at ? -1 : 1));
      db.version = 3;
      write(db);
    }
    if (!db.racV2) {
      db.affaires.forEach((a) => { if (a.type === 'RAC') normRac(a.data); });
      db.versions.forEach((v) => { if (v.type === 'RAC' && v.snap) normRac(v.snap.d); });
      db.racV2 = true;
      write(db);
    }
    if (!db.racVierge) { nettoyerDemoRac(db); db.racVierge = true; write(db); }
    if (!db.imgIdb) { rangerImages(db); db.imgIdb = true; write(db); }
    db.reglages = db.reglages || {};
    return db;
  }
  /* Signatures et logos rejoignent les photos (IndexedDB) : localStorage ne garde que leur référence */
  function rangerImages(db) {
    db.photos = db.photos || {};
    const parUrl = {};
    const ranger = (url) => {
      if (typeof url !== 'string' || url.indexOf('data:') !== 0) return url;
      if (!parUrl[url]) { parUrl[url] = U.uid('ph'); db.photos[parUrl[url]] = url; }
      return parUrl[url];
    };
    const sign = (d) => { if (d && d.signatures) Object.keys(d.signatures).forEach((k) => { const sg = d.signatures[k]; if (sg && sg.img) sg.img = ranger(sg.img); }); };
    db.affaires.forEach((a) => sign(a.data));
    db.versions.forEach((v) => v.snap && sign(v.snap.d));
    const r = db.reglages || {};
    Object.keys(r).forEach((k) => { if (/^logo/.test(k)) r[k] = ranger(r[k]); });
  }
  /* Les photos vont dans IndexedDB (des centaines de Mo) ; le reste dans localStorage */
  let idb = null;
  const enIdb = new Set(), enCours = new Set(), idbKo = new Set();
  function idbOuvrir() {
    return new Promise((res) => {
      try {
        const r = indexedDB.open('sonde', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('photos');
        r.onsuccess = () => res(r.result);
        r.onerror = () => res(null);
        r.onblocked = () => res(null);
      } catch (e) { res(null); }
    });
  }
  function idbTout() {
    return new Promise((res) => {
      const out = {};
      try {
        const req = idb.transaction('photos').objectStore('photos').openCursor();
        req.onsuccess = () => { const c = req.result; if (c) { out[c.key] = c.value; c.continue(); } else res(out); };
        req.onerror = () => res(out);
      } catch (e) { res(out); }
    });
  }
  function syncIdb(db) {
    if (!idb) return;
    const ajout = Object.keys(db.photos).filter((k) => !enIdb.has(k) && !enCours.has(k) && !idbKo.has(k));
    const retrait = Array.from(enIdb).filter((k) => !db.photos[k]);
    if (!ajout.length && !retrait.length) return;
    try {
      const tx = idb.transaction('photos', 'readwrite'), st = tx.objectStore('photos');
      ajout.forEach((k) => { st.put(db.photos[k], k); enCours.add(k); });
      retrait.forEach((k) => { st.delete(k); enIdb.delete(k); });
      tx.oncomplete = () => ajout.forEach((k) => { enCours.delete(k); enIdb.add(k); });
      let signale = false;
      tx.onabort = tx.onerror = () => {
        if (signale) return; signale = true;
        /* Échec (mémoire pleine) : les photos restent dans la copie localStorage pour ne pas être perdues */
        ajout.forEach((k) => { enCours.delete(k); idbKo.add(k); });
        if (onError) onError(tx.error);
        if (memo) write(memo);
      };
    } catch (e) { ajout.forEach((k) => { enCours.delete(k); idbKo.add(k); }); if (onError) onError(e); }
  }
  /* À attendre avant le premier affichage : charge les photos et migre celles restées dans localStorage */
  async function pret(db, sansEcrire) {
    if (!idb) idb = await idbOuvrir();
    if (!idb) return db;
    const tout = await idbTout();
    Object.keys(tout).forEach((k) => { enIdb.add(k); if (!db.photos[k]) db.photos[k] = tout[k]; });
    if (!sansEcrire && !protege) write(db);
    return db;
  }
  function write(db) {
    if (protege) return false;
    syncIdb(db);
    let copie = db;
    if (idb) { const ph = {}; idbKo.forEach((k) => { if (db.photos[k]) ph[k] = db.photos[k]; }); copie = Object.assign({}, db, { photos: ph }); }
    try { localStorage.setItem(KEY, JSON.stringify(copie)); return true; }
    catch (e) { if (onError) onError(e); return false; }
  }
  function save(db) { memo = db; clearTimeout(saveTimer); saveTimer = setTimeout(() => { gcPhotos(memo); write(memo); }, 250); }
  function flush() { if (memo) { clearTimeout(saveTimer); gcPhotos(memo); write(memo); } }
  /* Supprime les photos qui ne sont plus utilisées ni par une saisie ni par une étude éditée */
  function gcPhotos(db) {
    const used = new Set();
    const scan = (d) => { (JSON.stringify(d || {}).match(/ph-[a-z0-9-]+/g) || []).forEach((id) => used.add(id)); };
    db.affaires.forEach((a) => scan(a.data));
    scan(db.reglages);
    db.versions.forEach((v) => v.snap && scan(v.snap.d));
    Object.keys(db.photos).forEach((id) => { if (!used.has(id)) delete db.photos[id]; });
  }
  function reset() { protege = false; const db = seed(); write(db); return db; }
  function getUser() { try { return localStorage.getItem(KEY_USER); } catch (e) { return null; } }
  function setUser(id) { try { if (id) localStorage.setItem(KEY_USER, id); else localStorage.removeItem(KEY_USER); } catch (e) { /* ignoré */ } }
  function usage(db) { let n = 0; try { n = (localStorage.getItem(KEY) || '').length; } catch (e) { /* ignoré */ } if (db && idb) n += U.sum(Object.keys(db.photos), (k) => db.photos[k].length); return n; }

  /* Données vierges pour une nouvelle affaire */
  function nouvelleEtude(type, o) {
    if (type === 'RAC') return racData({ vierge: true, client: o.client || '', demande: o.demande || '' }, null);
    return type === 'REA'
      ? reaData({ client: o.client || '', int: [o.int || 0, o.int || 0, 0], ext: [o.ext || 0, o.ext || 0], complet: false })
      : colData({ client: o.client || '', niveaux: o.niveaux || 0, logements: o.logements || 0, complet: false });
  }
  /* ---------- Contrôle des fichiers reçus (sauvegarde ou étude partagée) ----------
     Un fichier trafiqué ne doit jamais pouvoir glisser du code dans l'application :
     identifiants, couleurs, types, statuts, dates, nombres et images sont vérifiés ici,
     et tout le texte libre est échappé à l'affichage. */
  const RE_ID = /^[A-Za-z0-9_-]{1,64}$/, RE_COUL = /^#[0-9A-Fa-f]{6}$/;
  const RE_IMG = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
  const RE_JOUR = /^\d{4}-\d{2}-\d{2}$/, RE_HEURE = /^\d{2}:\d{2}$/, RE_HORO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?Z?$/;
  const TYPES = ['REA', 'COL', 'RAC'];
  const ST_VISITE = ['planifiee', 'encours', 'realisee', 'annulee'], ST_VERSION = ['editee', 'validee', 'envoyee', 'a_reprendre'];
  const ANNOT_T = ['trait', 'ligne', 'fleche', 'croix', 'cadre', 'rond', 'texte', 'legende', 'repere', 'equip', 'cable', 'boite', 'cap'];
  const CLES_JOUR = ['date', 'ag', 'dateEdition', 'dateTravaux'];
  const CLES_HORO = ['at', 'debut', 'fin'];
  const CLES_NUM = ['ratio', 'indice', 'places', 'total', 'box', 'desservir', 'hMin', 'hMax', 'enrobe', 'gazon', 'percements', 'sous2m', 'calibre', 'hauteurNiveau', 'logements', 'niveaux', 'puissance', 'sg', 'v', 'w', 'fs', 'lw', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'ax', 'ay'];
  const CLES_BOOL = ['badge', 'boite', 'cle', 'digicode', 'telecommande', 'deplacement', 'gaineClient', 'marquage', 'protections', 'stoproues', 'trappes', 'vegetation', 'coffretPied', 'tout', 'nouvellePage', 'pleine', 'prefi', 'accesOk', 'imgIdb', 'racV2', 'racVierge'];
  /* Listes de choix : une valeur inconnue est refusée (elle ferait échouer les calculs) */
  const CHOIX = [
    [/\.c\.dta$/, ['dispo', 'confirmer', 'non']],
    [/\.(tcs|travees)\[\d+\]\.pose$/, ['colliers', 'chemin', 'tranchee']],
    [/\.col\.etat$/, ['bon', 'vetuste', 'danger']],
    [/\.imm\.comptage$/, ['palier', 'logement', 'rdc']],
    [/\.schemas\[\d+\]\.etat$/, ['existant', 'projete']]
  ];
  const TAILLE_MAX = { sauvegarde: 300 * 1024 * 1024, etude: 150 * 1024 * 1024 };
  function refus(chemin, quoi) { throw new Error('Fichier refusé : ' + quoi + (chemin ? ' (' + chemin + ')' : '') + '.'); }
  const vide = (v) => v === null || v === undefined || v === '';
  const nombres = (v, chemin) => { if (Array.isArray(v)) v.forEach((x, i) => nombres(x, chemin + '[' + i + ']')); else if (typeof v !== 'number' || !isFinite(v)) refus(chemin, 'coordonnée invalide'); };
  function controlerAnnot(o, chemin) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) refus(chemin, 'annotation invalide');
    if (ANNOT_T.indexOf(o.t) < 0) refus(chemin, 'type d’annotation inconnu');
    Object.keys(o).forEach((k) => {
      const v = o[k], c = chemin + '.' + k;
      if (k === 't' || k === 'txt' || k === 'lib' || k === 'type') { if (!vide(v) && typeof v !== 'string') refus(c, 'texte invalide'); }
      else if (k === 'n') { if (typeof v !== 'string' && typeof v !== 'number') refus(c, 'repère invalide'); }
      else if (k === 'k') { if (!RE_ID.test(String(v))) refus(c, 'symbole invalide'); }
      else if (k === 'c') { if (!RE_COUL.test(String(v))) refus(c, 'couleur invalide'); }
      else if (k === 'f') { if (!/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/.test(String(v))) refus(c, 'couleur invalide'); }
      else if (k === 'pose') { if (typeof v !== 'boolean') refus(c, 'valeur invalide'); }
      else if (k === 'long') { if (!vide(v) && !/^\d+([.,]\d+)?$/.test(String(v))) refus(c, 'longueur invalide'); }
      else if (k === 'pts' || k === 'p0') nombres(v, c);
      else if (typeof v !== 'number' && typeof v !== 'boolean') refus(c, 'valeur invalide');
      else if (typeof v === 'number' && !isFinite(v)) refus(c, 'nombre invalide');
    });
  }
  /* Parcourt tout le fichier : chaque clé connue doit avoir une valeur du bon format */
  function controlerArbre(v, cle, chemin, prof, parent) {
    if (prof > 40) refus(chemin, 'structure trop profonde');
    for (const [re, liste] of CHOIX) if (re.test(chemin)) { if (liste.indexOf(v) < 0) refus(chemin, 'choix inconnu'); return; }
    if (CLES_BOOL.indexOf(cle) >= 0) { if (v != null && typeof v !== 'boolean') refus(chemin, 'case à cocher invalide'); return; }
    if (cle === 'long' || cle === 'duree' || parent === 'demoPhotos' || parent === 'q') { if (!vide(v) && !(typeof v === 'number' && isFinite(v))) refus(chemin, 'nombre invalide'); return; }
    if (typeof cle === 'string' && !/^[\p{L}\p{N} _.()'’\-]{1,80}$/u.test(cle)) refus(chemin, 'nom de champ invalide');
    if (cle === 'annots') { if (!Array.isArray(v)) refus(chemin, 'annotations invalides'); v.forEach((o, i) => controlerAnnot(o, chemin + '[' + i + ']')); return; }
    if (cle === 'id' || cle === 'photo' || (typeof cle === 'string' && /Id$/.test(cle))) { if (!vide(v) && !(typeof v === 'string' && RE_ID.test(v))) refus(chemin, 'identifiant invalide'); return; }
    if (cle === 'couleur' || (cle === 'c' && typeof v === 'string')) { if (!RE_COUL.test(String(v))) refus(chemin, 'couleur invalide'); return; }
    if (cle === 'img' || (typeof cle === 'string' && /^logo/.test(cle))) { if (!vide(v) && !(typeof v === 'string' && (RE_ID.test(v) || RE_IMG.test(v)))) refus(chemin, 'image invalide'); return; }
    if (CLES_JOUR.indexOf(cle) >= 0) { if (!vide(v) && !(typeof v === 'string' && RE_JOUR.test(v))) refus(chemin, 'date invalide'); return; }
    if (cle === 'heure') { if (!vide(v) && !(typeof v === 'string' && RE_HEURE.test(v))) refus(chemin, 'heure invalide'); return; }
    if (CLES_HORO.indexOf(cle) >= 0 || (typeof cle === 'string' && /Le$/.test(cle))) { if (!vide(v) && !(typeof v === 'string' && RE_HORO.test(v))) refus(chemin, 'horodatage invalide'); return; }
    if (CLES_NUM.indexOf(cle) >= 0) { if (!vide(v) && !(typeof v === 'number' && isFinite(v))) refus(chemin, 'nombre invalide'); return; }
    if (Array.isArray(v)) { v.forEach((x, i) => controlerArbre(x, null, chemin + '[' + i + ']', prof + 1, cle)); return; }
    if (v && typeof v === 'object') { Object.keys(v).forEach((k) => controlerArbre(v[k], k, chemin + '.' + k, prof + 1, cle)); return; }
    if (typeof v === 'number' && !isFinite(v)) refus(chemin, 'nombre invalide');
    if (typeof v === 'string' && v.length > 20000) refus(chemin, 'texte trop long');
  }
  function controlerPhotos(ph, chemin) {
    if (ph == null) return;
    if (typeof ph !== 'object' || Array.isArray(ph)) refus(chemin, 'photos invalides');
    Object.keys(ph).forEach((k) => { if (!RE_ID.test(k)) refus(chemin + '.' + k, 'identifiant de photo invalide'); if (typeof ph[k] !== 'string' || !RE_IMG.test(ph[k])) refus(chemin + '.' + k, 'photo invalide'); });
  }
  function controlerAffaire(a, chemin) {
    if (!a || typeof a !== 'object' || !RE_ID.test(String(a.id))) refus(chemin + '.id', 'identifiant invalide');
    if (TYPES.indexOf(a.type) < 0) refus(chemin + '.type', 'type d’étude inconnu');
    if (!a.data || typeof a.data !== 'object') refus(chemin + '.data', 'données d’étude absentes');
  }
  function controlerListes(obj) {
    ['visites', 'versions', 'journal'].forEach((k) => { if (obj[k] != null && !Array.isArray(obj[k])) refus(k, 'liste invalide'); });
    (obj.visites || []).forEach((v, i) => { if (!v || ST_VISITE.indexOf(v.statut) < 0) refus('visites[' + i + '].statut', 'statut de visite inconnu'); if (!RE_ID.test(String(v.id)) || !RE_ID.test(String(v.affaireId))) refus('visites[' + i + ']', 'identifiant invalide'); });
    (obj.versions || []).forEach((v, i) => {
      if (!v || ST_VERSION.indexOf(v.statut) < 0) refus('versions[' + i + '].statut', 'statut d’étude inconnu');
      if (!RE_ID.test(String(v.id)) || !RE_ID.test(String(v.affaireId))) refus('versions[' + i + ']', 'identifiant invalide');
      if (v.type != null && TYPES.indexOf(v.type) < 0) refus('versions[' + i + '].type', 'type d’étude inconnu');
      if (v.snap && v.snap.a && v.snap.a.type != null && TYPES.indexOf(v.snap.a.type) < 0) refus('versions[' + i + '].snap.a.type', 'type d’étude inconnu');
    });
  }
  /* sorte : « sauvegarde » (Profil > Importer une sauvegarde) ou « etude » (Partager l'étude) */
  function controler(obj, sorte, taille) {
    if (taille != null && taille > TAILLE_MAX[sorte]) refus('', 'fichier trop volumineux (' + Math.round(taille / 1048576) + ' Mo, maximum ' + Math.round(TAILLE_MAX[sorte] / 1048576) + ' Mo)');
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) refus('', 'ce n’est pas un fichier JALON');
    if (sorte === 'etude') {
      if (obj.type !== 'sonde-affaire') refus('type', 'ce n’est pas une étude JALON');
      controlerAffaire(obj.affaire, 'affaire');
    } else {
      if (obj.version !== 2 && obj.version !== 3) refus('version', 'ce n’est pas une sauvegarde JALON');
      if (!Array.isArray(obj.affaires) || !Array.isArray(obj.users) || !obj.users.length) refus('', 'sauvegarde incomplète');
      obj.users.forEach((u, i) => {
        if (!u || !RE_ID.test(String(u.id))) refus('users[' + i + '].id', 'identifiant invalide');
        if (!RE_COUL.test(String(u.couleur))) refus('users[' + i + '].couleur', 'couleur invalide');
        if (!ROLES[u.role]) refus('users[' + i + '].role', 'profil inconnu');
        if (typeof u.prenom !== 'string' || typeof u.nom !== 'string' || !u.prenom || !u.nom) refus('users[' + i + ']', 'nom manquant');
      });
      obj.affaires.forEach((a, i) => controlerAffaire(a, 'affaires[' + i + ']'));
    }
    controlerListes(obj);
    controlerPhotos(obj.photos, 'photos');
    const sansPhotos = Object.assign({}, obj, { photos: undefined });
    controlerArbre(sansPhotos, null, '', 0);
    return obj;
  }

  function importer(obj, taille) {
    controler(obj, 'sauvegarde', taille);
    ['visites', 'versions', 'journal'].forEach((k) => { if (!Array.isArray(obj[k])) obj[k] = []; });
    obj.photos = obj.photos || {};
    protege = false;
    write(obj);
    return migrer(obj);
  }

  SONDE.store = { normRac, load, recharger, controler, alerte: () => alerte, pret, save, flush, reset, getUser, setUser, usage, identite, snapData, nouvelleEtude, importer, onError: (f) => { onError = f; }, KEY };
})();
