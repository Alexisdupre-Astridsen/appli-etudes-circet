/* SONDE by Astridsen : modèles d'étude (calculs, contrôles, sections de saisie, document).
   Les règles de calcul sont paramétrées ici ; les sections proposées sont à valider par le référent. */
(function () {
  'use strict';
  const SONDE = window.SONDE;
  const U = SONDE.util;
  const esc = U.esc, fr = U.fr, sum = U.sum;

  function nPhotos(d, rep) { return (d.demoPhotos[rep] || 0) + ((d.photos[rep] || []).length); }
  const DTA = { dispo: 'Disponible', confirmer: 'À confirmer', non: 'Non requis' };

  /* Contrôles communs : accès, photos, DTA */
  function checksCommuns(d, reperes, checks) {
    const accesOk = (d.acces.badge || d.acces.digicode || d.acces.telecommande || d.acces.cle) && nPhotos(d, 'Accès') > 0;
    checks.push(accesOk
      ? { lvl: 'ok', sec: 'acces', txt: 'Accès décrits et photographiés' + (d.acces.boite ? ', boîte à clés demandée au client' : '') }
      : { lvl: 'warn', sec: 'acces', txt: 'Accès : préciser le mode d’accès et ajouter une photo' });
    checks.push(d.c.dta === 'confirmer'
      ? { lvl: 'warn', sec: 'contraintes', txt: 'Dossier technique amiante à confirmer avec le syndic avant travaux' }
      : { lvl: 'ok', sec: 'contraintes', txt: 'Dossier technique amiante : ' + DTA[d.c.dta].toLowerCase() });
    const missing = reperes.filter((r) => nPhotos(d, r) === 0);
    const photoCount = sum(reperes, (r) => nPhotos(d, r));
    checks.push(missing.length
      ? { lvl: 'warn', sec: 'photos', txt: U.plural(missing.length, 'repère') + ' sans photo : ' + missing.join(', ') }
      : { lvl: 'ok', sec: 'photos', txt: 'Chaque repère a au moins une photo (' + photoCount + ' au total)' });
    return { missing, photoCount };
  }
  function bilan(K) {
    K.errs = K.checks.filter((c) => c.lvl === 'err').length;
    K.warns = K.checks.filter((c) => c.lvl === 'warn').length;
    return K;
  }

  /* En-tête et sections communes du document */
  function docTete(ctx, meta, titre) {
    const a = ctx.a;
    return '<header class="doc-tete">' +
      '<div class="doc-marques"><span class="doc-circet">CIRCET</span><span class="doc-by">Étude réalisée avec SONDE by Astridsen</span></div>' +
      '<div class="doc-titre"><div><p class="doc-type">' + titre + '</p><h2>' + esc(a.residence) + '</h2><p class="doc-adr">' + esc(a.adresse) + ', ' + esc(a.ville) + '</p></div>' +
      '<div class="doc-indice"><b>' + esc(meta.indice) + '</b><span>' + esc(meta.etat) + '</span></div></div>' +
      '<dl class="doc-meta"><div><dt>Affaire</dt><dd>' + esc(a.ref) + '</dd></div><div><dt>Rédigée par</dt><dd>' + esc(meta.redacteur) + '</dd></div>' +
      '<div><dt>Édition</dt><dd>' + esc(meta.date) + '</dd></div><div><dt>Visite</dt><dd>' + esc(meta.visite || '—') + '</dd></div></dl></header>';
  }
  function docSec(n, t) { return '<div class="h"><b>' + n + '</b><span>' + t + '</span></div>'; }
  function docIdent(ctx, extra) {
    const a = ctx.a, d = ctx.d;
    return '<table class="t"><tr><td>N° d’affaire</td><td class="v">' + esc(a.ref) + '</td></tr><tr><td>Adresse</td><td class="v">' + esc(a.adresse) + ', ' + esc(a.ville) + '</td></tr>' +
      (extra || '') + d.inter.map((x) => '<tr><td>' + esc(x.role) + '</td><td class="v">' + esc(x.nom) + '</td></tr>').join('') + '</table>';
  }
  function docPhotos(ctx, K, P) {
    return '<p class="small">' + U.plural(K.photoCount, 'photo') + ' classées par repère.</p><div class="doc-photos">' +
      K.reperes.map((r) => '<figure><div class="doc-ph">' + P(ctx.d, r) + '</div><figcaption>' + esc(r) + ' <span>(' + nPhotos(ctx.d, r) + ')</span></figcaption></figure>').join('') + '</div>';
  }

  /* =====================================================================
     Étude REA : réseau électrique auto (IRVE en copropriété)
     ===================================================================== */
  const POSE = { colliers: 'Sur colliers', chemin: 'Chemin de câble', tranchee: 'En tranchée' };
  const POSE_C = { colliers: 'Colliers', chemin: 'Chemin', tranchee: 'Tranchée' };
  const amp = (n) => n * 2400 / (Math.sqrt(3) * 400); /* n places × 6 kVA × 0,4 en triphasé 400 V */

  const REA = {
    code: 'REA', nom: 'Étude REA', long: 'Réseau électrique auto (IRVE en copropriété)', court: 'REA',
    sections: [
      { id: 'places', titre: 'Places à desservir', resume: (ctx, K) => K.des + ' places sur ' + K.tot + ', ' + (ctx.d.zones.int.box + ctx.d.zones.ext.box) + ' boxées' },
      { id: 'reseau', titre: 'Réseau et travées', resume: (ctx, K) => U.plural(K.tcs.length, 'tronçon') + ', ' + U.plural(K.trav.length, 'travée') + ', ' + K.segs.length + ' REMBT' },
      { id: 'contraintes', titre: 'Contraintes et travaux client', resume: (ctx) => 'Hauteur mini ' + fr(ctx.d.c.hMin, 1) + ' m, DTA ' + DTA[ctx.d.c.dta].toLowerCase() }
    ],
    chiffres(ctx, K) {
      return [[K.des + ' / ' + K.tot, 'places desservies (' + fr(K.pct, 0) + ' %)'], [fr(K.kva, 1) + ' kVA', 'puissance de raccordement'], [fr(K.cable) + ' m', 'de câble réseau']];
    },
    taille(a) { const z = a.data.zones; return (z.int.total + z.ext.total) + ' places'; },

    calc(ctx) {
      const a = ctx.a, d = ctx.d;
      const zi = d.zones.int, ze = d.zones.ext;
      const tot = zi.total + ze.total, des = zi.desservir + ze.desservir;
      const pct = tot ? des / tot * 100 : 0;
      const kva = des * 6 * 0.4;
      let num = 101;
      const trav = d.travees.map((t) => {
        const A = amp(t.places);
        const section = A <= 60 ? '4x50 mm² CCA' : (A <= 120 ? '3x150+70 mm² CCA' : null);
        const nums = []; for (let i = 0; i < t.places; i++) nums.push(num++);
        const ph = [[], [], []]; nums.forEach((p, i) => ph[i % 3].push(p));
        return { id: t.id, tc: t.tc, places: t.places, long: t.long, pose: t.pose, a: A, section, nums, ph };
      });
      const tcs = d.tcs.map((tc) => {
        const tr = trav.filter((t) => t.tc === tc.id);
        const n = sum(tr, (t) => t.places), A = amp(n);
        return { id: tc.id, long: tc.long, pose: tc.pose, n, a: A, section: A <= 200 ? '3x150+95 mm² BTS' : null, trav: tr };
      });
      let numE = 201;
      const segs = d.rembt.map((r, i) => {
        const n = sum(d.rembt.slice(i), (x) => x.places), A = amp(n);
        const nums = []; for (let k = 0; k < r.places; k++) nums.push(numE++);
        return { id: r.id, from: i === 0 ? 'CCPC ext.' : d.rembt[i - 1].id, places: r.places, long: r.long, n, a: A,
          section: A <= 150 ? '3x95+70 mm² BTS' : (A <= 200 ? '3x150+95 mm² BTS' : null), nums };
      });
      const repInt = sum(trav, (t) => t.places), repExt = sum(segs, (s) => s.places);
      const L = { colliers: 0, chemin: 0, tranchee: 0 };
      tcs.forEach((t) => { L[t.pose] += t.long; });
      trav.forEach((t) => { L[t.pose] += t.long; });
      const lenExt = sum(segs, (s) => s.long);
      L.tranchee += lenExt;
      const lenInt = sum(tcs, (t) => t.long) + sum(trav, (t) => t.long);

      let reperes = ['Accès'];
      if (zi.desservir > 0 || trav.length) reperes = reperes.concat(['CCPC intérieur'], tcs.map((t) => t.id), trav.map((t) => t.id));
      if (segs.length || ze.desservir > 0) reperes = reperes.concat(['CCPC extérieur'], segs.map((s) => s.id));
      reperes.push('Point de terre');

      const bad = [];
      trav.forEach((t) => { if (!t.section) bad.push(t.id + ' : ' + fr(t.a, 1) + ' A, au-delà de 120 A'); });
      tcs.forEach((t) => { if (!t.section) bad.push(t.id + ' : ' + fr(t.a, 1) + ' A, au-delà de 200 A'); });
      segs.forEach((s) => { if (!s.section) bad.push(s.from + ' vers ' + s.id + ' : ' + fr(s.a, 1) + ' A, au-delà de 200 A'); });

      const checks = [];
      if (des > tot) checks.push({ lvl: 'err', sec: 'places', txt: 'Plus de places à desservir (' + des + ') que de places (' + tot + ')' });
      if (!des) checks.push({ lvl: 'err', sec: 'places', txt: 'Aucune place à desservir n’est saisie' });
      if (a.prefi && des) checks.push(pct >= 70
        ? { lvl: 'ok', sec: 'places', txt: fr(pct, 1) + ' % des places desservies, éligible au préfinancement (70 % minimum)' }
        : { lvl: 'err', sec: 'places', txt: fr(pct, 1) + ' % des places desservies : en dessous des 70 % du préfinancement' });
      if (zi.desservir || trav.length) checks.push(repInt === zi.desservir
        ? { lvl: 'ok', sec: 'reseau', txt: repInt + ' places intérieures réparties sur ' + U.plural(trav.length, 'travée') }
        : { lvl: 'err', sec: 'reseau', txt: 'Intérieur : ' + repInt + ' places réparties dans les travées pour ' + zi.desservir + ' à desservir' });
      if (ze.desservir || segs.length) checks.push(repExt === ze.desservir
        ? { lvl: 'ok', sec: 'reseau', txt: repExt + ' places extérieures réparties sur ' + segs.length + ' REMBT' }
        : { lvl: 'err', sec: 'reseau', txt: 'Extérieur : ' + repExt + ' places réparties dans les REMBT pour ' + ze.desservir + ' à desservir' });
      const orphan = trav.filter((t) => !d.tcs.some((tc) => tc.id === t.tc));
      if (orphan.length) checks.push({ lvl: 'err', sec: 'reseau', txt: 'Travée sans tronçon commun : ' + orphan.map((t) => t.id).join(', ') });
      if (trav.length || segs.length) checks.push(bad.length
        ? { lvl: 'err', sec: 'reseau', txt: 'Intensité trop élevée, scinder : ' + bad.join(' ; ') }
        : { lvl: 'ok', sec: 'reseau', txt: 'Intensités dans les limites, une section proposée pour chaque câble' });
      if (d.c.hMin < 2 && !d.c.sous2m) checks.push({ lvl: 'warn', sec: 'contraintes', txt: 'Hauteur mini sous 2 m : renseigner la longueur sous gaine IK10' });
      else checks.push({ lvl: 'ok', sec: 'contraintes', txt: d.c.sous2m ? fr(d.c.sous2m) + ' m de gaine IK10 pour les passages à moins de 2 m' : 'Aucun passage à moins de 2 m' });
      const ph = checksCommuns(d, reperes, checks);

      const cca50 = sum(trav.filter((t) => t.section === '4x50 mm² CCA'), (t) => t.long);
      const cca150 = sum(trav.filter((t) => t.section === '3x150+70 mm² CCA'), (t) => t.long);
      const bts150 = sum(tcs, (t) => t.long) + sum(segs.filter((s) => s.section === '3x150+95 mm² BTS'), (s) => s.long);
      const bts95 = sum(segs.filter((s) => s.section === '3x95+70 mm² BTS'), (s) => s.long);
      const armoires = sum(tcs, (t) => Math.ceil(t.trav.length / 3));
      const mat = [
        ['Coupe-circuit principal collectif ' + d.ccpcInt, 'U', trav.length ? 1 : 0],
        ['Coupe-circuit principal collectif ' + d.ccpcExt, 'U', segs.length ? 1 : 0],
        ['SPCM 200 A (tête de travée)', 'U', trav.length],
        ['Armoire de protection IP55 / IK10', 'U', armoires],
        ['Coffret d’exploitation fin de travée', 'U', trav.length],
        ['Kit d’extrémité de câble', 'U', trav.length],
        ['Câble BTS 3x150+95 mm²', 'm', bts150],
        ['Câble BTS 3x95+70 mm²', 'm', bts95],
        ['Câble intérieur CCA 3x150+70 mm²', 'm', cca150],
        ['Câble intérieur CCA 4x50 mm²', 'm', cca50],
        ['Gaine IK10, passages à moins de 2 m', 'm', d.c.sous2m],
        ['Chemin de câble', 'm', L.chemin],
        ['Colliers de fixation (1,25 par mètre)', 'U', Math.ceil(L.colliers * 1.25)],
        ['REMBT', 'U', segs.length],
        ['Socle double', 'U', Math.floor(repExt / 2)],
        ['Socle simple', 'U', repExt % 2],
        ['Gaine TPC rouge Ø 110 mm', 'm', L.tranchee],
        ['Câble de terre isolé vert / jaune', 'm', lenInt],
        ['Câble de terre cuivre nu 25 mm²', 'm', lenExt]
      ].filter((m) => m[2] > 0);
      const cable = bts150 + bts95 + cca150 + cca50;
      return bilan({ tot, des, pct, kva, trav, tcs, segs, repInt, repExt, L, reperes, missing: ph.missing, photoCount: ph.photoCount, checks, mat, cable });
    },

    vues: {
      places(ctx, K, H) {
        const d = ctx.d;
        const zone = (key) => {
          const z = d.zones[key], p = 'd.zones.' + key + '.';
          return '<section class="panneau pad"><div class="ligne"><h3>' + esc(z.nom) + '</h3><span class="etiq">' + (key === 'int' ? 'Intérieur' : 'Extérieur') + '</span></div>' +
            H.text(p + 'nom', 'Nom de la zone') +
            H.stepper(p + 'total', 'Places au total') + H.stepper(p + 'desservir', 'Places à desservir') + H.stepper(p + 'box', 'Dont boxées') +
            (z.desservir > z.total ? H.calc('Plus de places à desservir que de places', 'à corriger', true) : '') + '</section>';
        };
        const w = Math.min(100, K.pct);
        return '<div class="cols">' + zone('int') + zone('ext') + '</div>' +
          '<section class="panneau pad"><div class="ligne"><strong>Taux de desserte</strong><strong class="num">' + fr(K.pct, 1) + ' %</strong></div>' +
          '<div class="jauge" role="img" aria-label="' + fr(K.pct, 1) + ' % des places desservies, seuil de 70 %"><i style="width:' + w + '%"></i><b style="left:70%"></b></div>' +
          '<p class="small">' + (ctx.a.prefi ? (K.pct >= 70 ? 'Éligible au préfinancement : seuil de 70 % atteint.' : 'Non éligible au préfinancement : il faut au moins 70 % des places.') : 'Affaire sans préfinancement.') + '</p>' +
          H.calc('Puissance : ' + K.des + ' places × 6 kVA × 0,4', fr(K.kva, 1) + ' kVA') + '</section>';
      },
      reseau(ctx, K, H) {
        const d = ctx.d, zi = d.zones.int, ze = d.zones.ext;
        const ccpc = (path, label) => H.select(path, label, [['2 directions', '2 directions'], ['3 directions', '3 directions']]);
        let h = '<h3 class="sous-titre">Parking intérieur</h3>' +
          '<section class="panneau pad">' + ccpc('d.ccpcInt', 'CCPC intérieur') +
          H.calc('Places réparties dans les travées', K.repInt + ' / ' + zi.desservir, K.repInt !== zi.desservir) + '</section>';
        K.tcs.forEach((tc, ti) => {
          h += '<section class="troncon"><div class="troncon-tete"><div class="ligne"><strong>Tronçon commun ' + esc(tc.id) + '</strong><span class="num"><b>' + fr(tc.a, 1) + ' A</b></span></div>' +
            '<p class="small">' + tc.n + ' places, ' + (tc.section ? 'section proposée ' + tc.section : 'plus de 200 A : répartir sur un autre tronçon') + '</p>' +
            '<button class="lien-clair" data-act="delTC" data-i="' + ti + '">Supprimer le tronçon</button></div>' +
            '<div class="tr">' + H.num('d.tcs.' + ti + '.long', 'Longueur', 1, 'm') + H.select('d.tcs.' + ti + '.pose', 'Mode de pose', Object.keys(POSE).map((k) => [k, POSE[k]])) + '</div>';
          tc.trav.forEach((t) => {
            const i = d.travees.findIndex((x) => x.id === t.id);
            h += '<div class="tr"><div class="ligne"><strong>Travée ' + esc(t.id) + '</strong><button class="lien" data-act="delT" data-i="' + i + '">Supprimer</button></div>' +
              H.stepper('d.travees.' + i + '.places', 'Places') + H.num('d.travees.' + i + '.long', 'Longueur', 1, 'm') +
              H.select('d.travees.' + i + '.pose', 'Mode de pose', Object.keys(POSE).map((k) => [k, POSE[k]])) +
              H.calc(fr(t.a, 1) + ' A', t.section || 'au-delà de 120 A', !t.section) + '</div>';
          });
          h += '<div class="tr"><button class="lien" data-act="addT" data-tc="' + esc(tc.id) + '">Ajouter une travée sur ' + esc(tc.id) + '</button></div></section>';
        });
        h += '<button class="btn secondaire" data-act="addTC">Ajouter un tronçon commun</button>';
        h += '<h3 class="sous-titre">Parking extérieur</h3>' +
          '<section class="panneau pad">' + ccpc('d.ccpcExt', 'CCPC extérieur') +
          H.calc('Places réparties dans les REMBT', K.repExt + ' / ' + ze.desservir, K.repExt !== ze.desservir) + '</section><section class="troncon">';
        K.segs.forEach((s, i) => {
          h += '<div class="tr"><div class="ligne"><strong>' + esc(s.from) + ' vers ' + esc(s.id) + '</strong><button class="lien" data-act="delR" data-i="' + i + '">Supprimer</button></div>' +
            H.stepper('d.rembt.' + i + '.places', 'Places alimentées par ' + s.id) + H.num('d.rembt.' + i + '.long', 'Longueur en tranchée', 1, 'm') +
            H.calc(fr(s.a, 1) + ' A sur ce tronçon', s.section || 'au-delà de 200 A', !s.section) + '</div>';
        });
        h += '<div class="tr"><button class="lien" data-act="addR">Ajouter un REMBT</button></div></section>' +
          '<p class="small">Sections proposées selon la règle de calcul paramétrée dans SONDE, à valider par le référent.</p>';
        return h;
      },
      contraintes(ctx, K, H) {
        return '<h3 class="sous-titre">Prévention</h3><section class="panneau pad">' + H.num('d.c.hMin', 'Hauteur de travail mini', 0.1, 'm') + H.num('d.c.hMax', 'Hauteur de travail maxi', 0.1, 'm') +
          H.num('d.c.sous2m', 'Passages à moins de 2 m (gaine IK10)', 1, 'm') + '</section>' +
          '<section class="panneau pad"><strong>Dossier technique amiante</strong>' + H.seg('d.c.dta', Object.keys(DTA).map((k) => [k, DTA[k]])) + '</section>' +
          '<h3 class="sous-titre">Génie civil</h3><section class="panneau pad">' + H.stepper('d.c.percements', 'Percements de plus de 50 mm') +
          H.num('d.c.enrobe', 'Réfection d’enrobé', 1, 'm') + H.num('d.c.gazon', 'Réfection de gazon', 1, 'm') + '</section>' +
          '<h3 class="sous-titre">À la charge du client</h3><section class="panneau">' + H.toggle('d.c.stoproues', 'Stop-roues') + H.toggle('d.c.protections', 'Protections mécaniques des REMBT') +
          H.toggle('d.c.marquage', 'Remise en état des marquages au sol') + H.toggle('d.c.deplacement', 'Déplacement d’équipements (extincteurs…)') + H.toggle('d.c.vegetation', 'Végétation à retirer') + '</section>';
      }
    },

    actions: {
      addT(ctx, el) { const d = ctx.d; let n = 1; while (d.travees.some((t) => t.id === 'T' + n)) n++; d.travees.push({ id: 'T' + n, tc: el.dataset.tc, places: 0, long: 30, pose: 'colliers' }); },
      delT(ctx, el) { ctx.d.travees.splice(Number(el.dataset.i), 1); },
      addTC(ctx) { const d = ctx.d; const L = 'ABCDEFGH'; let i = 0; while (d.tcs.some((t) => t.id === 'TC-' + L[i])) i++; d.tcs.push({ id: 'TC-' + L[i], long: 30, pose: 'colliers' }); },
      delTC(ctx, el) { const d = ctx.d, tc = d.tcs[Number(el.dataset.i)]; d.travees = d.travees.filter((t) => t.tc !== tc.id); d.tcs.splice(Number(el.dataset.i), 1); },
      addR(ctx) { const d = ctx.d; let m = 1; while (d.rembt.some((r) => r.id === 'R' + m)) m++; d.rembt.push({ id: 'R' + m, places: 0, long: 15 }); },
      delR(ctx, el) { ctx.d.rembt.splice(Number(el.dataset.i), 1); }
    },

    doc(ctx, K, meta, P) {
      const a = ctx.a, d = ctx.d;
      let s = 0; const H = (t) => docSec(++s, t);
      const client = [d.acces.boite && 'Boîte à clés ou lecteur Vigik', d.c.stoproues && 'Stop-roues', d.c.protections && 'Protections mécaniques des REMBT', d.c.marquage && 'Remise en état des marquages', d.c.deplacement && 'Déplacement d’équipements', d.c.vegetation && 'Végétation à retirer'].filter(Boolean);
      let tree = '<div class="arbre">';
      if (K.tcs.length) {
        tree += '<div class="noeud racine">CCPC ' + esc(d.ccpcInt) + ', parking intérieur</div><div class="branche">' +
          K.tcs.map((tc) => '<div class="noeud">' + esc(tc.id) + ' : ' + (tc.section || 'à scinder') + ', ' + tc.long + ' m, <b>' + fr(tc.a, 1) + ' A</b></div><div class="branche">' +
            tc.trav.map((t) => '<div class="noeud">SPCM vers ' + esc(t.id) + ' : ' + t.places + ' pl., ' + (t.section || 'à scinder') + ', ' + t.long + ' m, <b>' + fr(t.a, 1) + ' A</b></div>').join('') + '</div>').join('') + '</div>';
      }
      if (K.segs.length) tree += '<div class="noeud racine">CCPC ' + esc(d.ccpcExt) + ', parking extérieur</div><div class="branche">' +
        K.segs.map((g) => '<div class="noeud">Vers ' + esc(g.id) + ' : ' + g.places + ' pl., ' + (g.section || 'à scinder') + ', ' + g.long + ' m, <b>' + fr(g.a, 1) + ' A</b></div>').join('') + '</div>';
      tree += '</div>';
      const cond = K.tcs.map((t) => [t.id, t.section, t.long, POSE_C[t.pose], t.a])
        .concat(K.trav.map((t) => [t.id, t.section, t.long, POSE_C[t.pose], t.a]))
        .concat(K.segs.map((g) => [g.id, g.section, g.long, 'Tranchée', g.a]));
      return '<article class="papier">' + docTete(ctx, meta, 'Compte rendu d’étude, réseau électrique auto') +
        '<section>' + H('Identification') + docIdent(ctx, '<tr><td>Assemblée générale</td><td class="v">' + U.frDate(a.ag) + '</td></tr><tr><td>Préfinancement</td><td class="v">' + (a.prefi ? 'Oui' : 'Non') + '</td></tr>') + '</section>' +
        '<section>' + H('Informations générales') + '<div class="defil"><table class="t"><tr><th>Zone</th><th class="r">Places</th><th class="r">À desservir</th><th class="r">Boxées</th></tr>' +
        ['int', 'ext'].map((k) => { const z = d.zones[k]; return z.total ? '<tr><td>' + esc(z.nom) + '</td><td class="r">' + z.total + '</td><td class="r">' + z.desservir + '</td><td class="r">' + z.box + '</td></tr>' : ''; }).join('') +
        '<tr class="total"><td>Total</td><td class="r">' + K.tot + '</td><td class="r">' + K.des + '</td><td class="r">' + (d.zones.int.box + d.zones.ext.box) + '</td></tr></table></div>' +
        '<p class="small">Taux de desserte ' + fr(K.pct, 1) + ' %' + (a.prefi ? ' (70 % minimum pour le préfinancement)' : '') + '. Puissance : ' + K.des + ' × 6 kVA × 0,4 = <b>' + fr(K.kva, 1) + ' kVA</b>.</p></section>' +
        '<section>' + H('Synoptique après travaux') + tree + '</section>' +
        '<section>' + H('Tableau des conducteurs') + '<div class="defil"><table class="t"><tr><th>Repère</th><th>Section</th><th class="r">Longueur</th><th>Pose</th><th class="r">Intensité</th></tr>' +
        cond.map((c) => '<tr><td>' + esc(c[0]) + '</td><td>' + (c[1] || 'à scinder') + '</td><td class="r">' + c[2] + ' m</td><td>' + c[3] + '</td><td class="r">' + fr(c[4], 1) + ' A</td></tr>').join('') + '</table></div></section>' +
        '<section>' + H('Longueurs par mode de pose') + '<table class="t"><tr><td>Sur colliers</td><td class="r">' + K.L.colliers + ' m</td></tr><tr><td>Sur chemin de câble</td><td class="r">' + K.L.chemin + ' m</td></tr><tr><td>En tranchée</td><td class="r">' + K.L.tranchee + ' m</td></tr></table></section>' +
        '<section>' + H('Équilibrage des phases') + (K.trav.length ? K.trav.map((t) => '<details><summary>' + esc(t.id) + ' : L1 ' + t.ph[0].length + ', L2 ' + t.ph[1].length + ', L3 ' + t.ph[2].length + ' places</summary><div class="phases">' +
          t.ph.map((p, i) => '<div><b>L' + (i + 1) + '</b><br>' + (p.join(', ') || '—') + '</div>').join('') + '</div></details>').join('') : '<p class="small">Pas de travée intérieure.</p>') +
        '<p class="small">Places numérotées par travée, réparties en alternance sur les trois phases.</p></section>' +
        '<section>' + H('Liste de matériel') + '<div class="defil"><table class="t"><tr><th>Désignation</th><th class="r">Quantité</th></tr>' + K.mat.map((m) => '<tr><td>' + m[0] + '</td><td class="r">' + fr(m[2]) + ' ' + m[1] + '</td></tr>').join('') + '</table></div></section>' +
        '<section>' + H('Génie civil et travaux client') + '<table class="t"><tr><td>Percements de plus de 50 mm</td><td class="r">' + d.c.percements + '</td></tr><tr><td>Réfection d’enrobé</td><td class="r">' + d.c.enrobe + ' m</td></tr>' + (d.c.gazon ? '<tr><td>Réfection de gazon</td><td class="r">' + d.c.gazon + ' m</td></tr>' : '') + '</table>' +
        '<p class="small"><b>À la charge du client :</b> ' + (client.length ? client.join(', ') : 'aucun') + '.</p></section>' +
        '<section>' + H('Prévention et sécurité') + '<p class="small">Travail en hauteur de ' + fr(d.c.hMin, 1) + ' à ' + fr(d.c.hMax, 1) + ' m. ' + (d.c.sous2m ? fr(d.c.sous2m) + ' m sous gaine IK10 (passages à moins de 2 m).' : 'Aucun passage à moins de 2 m.') + ' Dossier technique amiante : ' + DTA[d.c.dta].toLowerCase() + '.</p></section>' +
        '<section>' + H('Photos') + docPhotos(ctx, K, P) + '</section></article>';
    }
  };

  /* =====================================================================
     Étude colonne électrique (immeuble collectif)
     ===================================================================== */
  /* Coefficients de foisonnement par nombre de logements (NF C 14-100) */
  const FOIS = [[50, 0.40], [40, 0.41], [35, 0.42], [30, 0.44], [25, 0.46], [20, 0.49], [15, 0.53], [10, 0.63], [5, 0.78], [0, 1]];
  const coef = (n) => FOIS.find((f) => n >= f[0])[1];
  const ETAT = { bon: 'Bon état', vetuste: 'Vétuste', danger: 'Dangereuse' };
  const COMPTAGE = { palier: 'Sur palier', logement: 'Dans les logements', rdc: 'Regroupés au rez-de-chaussée' };

  const COL = {
    code: 'COL', nom: 'Étude colonne', long: 'Colonne électrique d’immeuble', court: 'Colonne',
    sections: [
      { id: 'immeuble', titre: 'Immeuble et puissance', resume: (ctx, K) => ctx.d.imm.niveaux + ' niveaux, ' + ctx.d.imm.logements + ' logements, ' + fr(K.pTot, 1) + ' kVA' },
      { id: 'colonne', titre: 'Colonne existante', resume: (ctx) => ETAT[ctx.d.col.etat] + ', calibre ' + ctx.d.col.calibre + ' A' },
      { id: 'contraintes', titre: 'Contraintes et travaux client', resume: (ctx) => ctx.d.c.percements + ' percements, DTA ' + DTA[ctx.d.c.dta].toLowerCase() }
    ],
    chiffres(ctx, K) {
      return [[String(ctx.d.imm.logements), 'logements'], [fr(K.pTot, 1) + ' kVA', 'puissance foisonnée'], [fr(K.I, 0) + ' A', 'intensité en pied de colonne']];
    },
    taille(a) { return a.data.imm.logements + ' logements'; },

    calc(ctx) {
      const d = ctx.d, im = d.imm, col = d.col;
      const n = im.logements, k = coef(n);
      const pLog = n * im.puissance * k, pTot = pLog + im.sg;
      const I = pTot * 1000 / (Math.sqrt(3) * 400);
      let preco, prLvl;
      if (col.etat === 'danger') { preco = 'Mise en sécurité immédiate puis remplacement de la colonne'; prLvl = 'err'; }
      else if (col.etat === 'vetuste') { preco = 'Remplacement de la colonne'; prLvl = 'warn'; }
      else if (I > col.calibre) { preco = 'Renforcement de la colonne : l’intensité dépasse le calibre existant'; prLvl = 'warn'; }
      else { preco = 'Maintien de la colonne existante, reprise des dérivations si besoin'; prLvl = 'ok'; }
      const travaux = col.etat !== 'bon' || I > col.calibre;
      const longueur = Math.round(im.niveaux * col.hauteurNiveau + 6);
      const reperes = ['Accès', 'Pied de colonne', 'Gaine palière', 'Comptage', 'Point de terre'];
      const checks = [];
      if (!n) checks.push({ lvl: 'err', sec: 'immeuble', txt: 'Nombre de logements à renseigner' });
      if (!im.niveaux) checks.push({ lvl: 'err', sec: 'immeuble', txt: 'Nombre de niveaux à renseigner' });
      if (n) checks.push({ lvl: 'ok', sec: 'immeuble', txt: 'Bilan : ' + n + ' logements × ' + im.puissance + ' kVA × ' + fr(k, 2) + ' + ' + im.sg + ' kVA de services généraux = ' + fr(pTot, 1) + ' kVA' });
      checks.push({ lvl: prLvl === 'err' ? 'warn' : 'ok', sec: 'colonne', txt: 'Préconisation : ' + preco.toLowerCase() });
      if (col.etat === 'bon' && I > col.calibre) checks.push({ lvl: 'warn', sec: 'colonne', txt: fr(I, 0) + ' A pour un calibre de ' + col.calibre + ' A' });
      const ph = checksCommuns(d, reperes, checks);
      const mat = travaux ? [
        ['Colonne (câble), longueur estimée', 'm', longueur],
        ['Coffret de pied de colonne', 'U', col.coffretPied && col.etat === 'bon' ? 0 : 1],
        ['Dérivations individuelles', 'U', n],
        ['Coupe-circuit principal individuel', 'U', n],
        ['Distributeur d’étage', 'U', im.niveaux],
        ['Percements et rebouchages coupe-feu', 'U', d.c.percements],
        ['Câble de terre de colonne', 'm', longueur]
      ].filter((m) => m[2] > 0) : [['Reprise ponctuelle des dérivations', 'forfait', 1]];
      return bilan({ n, k, pLog, pTot, I, preco, prLvl, travaux, longueur, reperes, missing: ph.missing, photoCount: ph.photoCount, checks, mat });
    },

    vues: {
      immeuble(ctx, K, H) {
        return '<section class="panneau pad">' + H.stepper('d.imm.niveaux', 'Niveaux desservis') + H.stepper('d.imm.logements', 'Logements') +
          H.select('d.imm.puissance', 'Puissance par logement', [[6, '6 kVA'], [9, '9 kVA'], [12, '12 kVA']], true) +
          H.num('d.imm.sg', 'Services généraux', 1, 'kVA') + H.select('d.imm.comptage', 'Emplacement des compteurs', Object.keys(COMPTAGE).map((k) => [k, COMPTAGE[k]])) + '</section>' +
          '<section class="panneau pad"><strong>Bilan de puissance</strong>' +
          H.calc('Coefficient de foisonnement (' + K.n + ' logements)', fr(K.k, 2)) +
          H.calc('Logements : ' + K.n + ' × ' + ctx.d.imm.puissance + ' kVA × ' + fr(K.k, 2), fr(K.pLog, 1) + ' kVA') +
          H.calc('Total avec services généraux', fr(K.pTot, 1) + ' kVA') +
          H.calc('Intensité en pied de colonne', fr(K.I, 1) + ' A') + '</section>';
      },
      colonne(ctx, K, H) {
        return '<section class="panneau pad">' + H.text('d.col.nature', 'Nature de la colonne') + H.text('d.col.emplacement', 'Emplacement') +
          '<div class="champ"><span>État constaté</span>' + H.seg('d.col.etat', Object.keys(ETAT).map((k) => [k, ETAT[k]])) + '</div>' +
          H.num('d.col.calibre', 'Calibre du coffret de pied de colonne', 10, 'A') + H.num('d.col.hauteurNiveau', 'Hauteur d’étage', 0.1, 'm') + '</section>' +
          '<section class="panneau">' + H.toggle('d.col.coffretPied', 'Coffret de pied de colonne présent') + '</section>' +
          '<section class="panneau pad"><strong>Préconisation</strong>' + H.calc(K.preco, K.travaux ? 'travaux' : 'maintien', K.prLvl === 'err') + '</section>';
      },
      contraintes(ctx, K, H) {
        return '<section class="panneau pad">' + H.stepper('d.c.percements', 'Percements de plancher') + H.num('d.c.hMin', 'Hauteur de travail mini', 0.1, 'm') + H.num('d.c.hMax', 'Hauteur de travail maxi', 0.1, 'm') + '</section>' +
          '<section class="panneau pad"><strong>Dossier technique amiante</strong>' + H.seg('d.c.dta', Object.keys(DTA).map((k) => [k, DTA[k]])) + '</section>' +
          '<h3 class="sous-titre">À la charge du client</h3><section class="panneau">' + H.toggle('d.c.gaineClient', 'Création ou mise en conformité de la gaine palière') + H.toggle('d.c.trappes', 'Trappes d’accès coupe-feu à chaque niveau') + '</section>';
      }
    },
    actions: {},

    doc(ctx, K, meta, P) {
      const d = ctx.d, im = d.imm, col = d.col;
      let s = 0; const H = (t) => docSec(++s, t);
      const client = [d.c.gaineClient && 'Création ou mise en conformité de la gaine palière', d.c.trappes && 'Trappes d’accès coupe-feu', d.acces.boite && 'Boîte à clés'].filter(Boolean);
      return '<article class="papier">' + docTete(ctx, meta, 'Compte rendu d’étude, colonne électrique') +
        '<section>' + H('Identification') + docIdent(ctx) + '</section>' +
        '<section>' + H('Immeuble') + '<table class="t"><tr><td>Niveaux desservis</td><td class="r">' + im.niveaux + '</td></tr><tr><td>Logements</td><td class="r">' + im.logements + '</td></tr><tr><td>Compteurs</td><td class="r">' + COMPTAGE[im.comptage] + '</td></tr></table></section>' +
        '<section>' + H('Bilan de puissance') + '<table class="t"><tr><td>Logements : ' + K.n + ' × ' + im.puissance + ' kVA × ' + fr(K.k, 2) + ' (foisonnement)</td><td class="r">' + fr(K.pLog, 1) + ' kVA</td></tr>' +
        '<tr><td>Services généraux</td><td class="r">' + fr(im.sg, 1) + ' kVA</td></tr><tr class="total"><td>Puissance totale</td><td class="r">' + fr(K.pTot, 1) + ' kVA</td></tr><tr><td>Intensité en pied de colonne (400 V triphasé)</td><td class="r">' + fr(K.I, 1) + ' A</td></tr></table></section>' +
        '<section>' + H('Colonne existante') + '<table class="t"><tr><td>Nature</td><td class="v">' + esc(col.nature) + '</td></tr><tr><td>Emplacement</td><td class="v">' + esc(col.emplacement) + '</td></tr><tr><td>État constaté</td><td class="v">' + ETAT[col.etat] + '</td></tr><tr><td>Calibre du pied de colonne</td><td class="v">' + col.calibre + ' A</td></tr><tr><td>Coffret de pied de colonne</td><td class="v">' + (col.coffretPied ? 'Présent' : 'Absent') + '</td></tr></table></section>' +
        '<section>' + H('Préconisation') + '<p class="preco">' + esc(K.preco) + '.</p><p class="small">Section de la nouvelle colonne à arrêter par le référent à partir du bilan de puissance.</p></section>' +
        '<section>' + H('Quantitatif estimatif') + '<table class="t"><tr><th>Désignation</th><th class="r">Quantité</th></tr>' + K.mat.map((m) => '<tr><td>' + m[0] + '</td><td class="r">' + fr(m[2]) + ' ' + m[1] + '</td></tr>').join('') + '</table></section>' +
        '<section>' + H('Travaux client et prévention') + '<p class="small"><b>À la charge du client :</b> ' + (client.length ? client.join(', ') : 'aucun') + '.</p><p class="small">Travail en hauteur de ' + fr(d.c.hMin, 1) + ' à ' + fr(d.c.hMax, 1) + ' m. Dossier technique amiante : ' + DTA[d.c.dta].toLowerCase() + '.</p></section>' +
        '<section>' + H('Photos') + docPhotos(ctx, K, P) + '</section></article>';
    }
  };


  /* =====================================================================
     Étude raccordement / augmentation de puissance (format Visio Enedis)
     ===================================================================== */
  const ETATP = { existant: 'EXISTANT', projete: 'PROJETÉ' };
  const vignette = (o, cls, extras) => SONDE.annot.svg(o.annots, o.ratio, o.photo ? SONDE.photoURL(o.photo) : null, cls, extras);
  const lieu = (txt) => (txt ? [{ t: 'texte', x: 0, y: 0, txt: txt, c: '#111111', g: true, fs: 30 }] : []);
  const nl = (t) => esc(t || '').replace(/\n/g, '<br>');
  const ajoutPhoto = (mode, path, label) => '<label class="ph-ajout large">' + '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>' +
    '<span>' + label + '</span><input type="file" accept="image/*" data-photo="' + mode + '" data-path="' + path + '" aria-label="' + esc(label) + '"></label>';

  const RAC = {
    code: 'RAC', nom: 'Étude raccordement', long: 'Raccordement, augmentation de puissance', court: 'Raccordement',
    sectionsCompletes: true,
    sections: [
      { id: 'garde', titre: 'Page de garde', resume: (ctx) => [ctx.d.version, ctx.d.lot, 'CM ' + (ctx.d.cm || '—')].filter(Boolean).join(', ') },
      { id: 'couverture', titre: 'Photo de façade et demande', resume: (ctx) => ctx.d.demande || 'Demande client à préciser' },
      { id: 'planches', titre: 'Planches photos', resume: (ctx, K) => K.nEx + ' existant, ' + K.nPr + ' projeté, ' + U.plural(K.photoCount, 'photo') },
      { id: 'travaux', titre: 'Travaux client et Enedis', resume: (ctx) => ctx.d.travauxClient.length + ' client, ' + ctx.d.travauxEnedis.length + ' Enedis' },
      { id: 'schemas', titre: 'Schémas existant et projeté', resume: (ctx) => U.plural(ctx.d.schemas.length, 'schéma') },
      { id: 'materiel', titre: 'Sortie matériel', resume: (ctx, K) => U.plural(K.nArticles, 'article') },
      { id: 'signatures', titre: 'Signatures', resume: (ctx) => ['enedis', 'syndic', 'be'].filter((k) => ctx.d.signatures[k]).length + ' sur 3' }
    ],
    chiffres(ctx, K) { return [[String(K.nPlanches), 'planches photos'], [String(K.photoCount), 'photos annotées'], [String(K.nArticles), 'articles en sortie']]; },
    taille(a) { return a.data.demande || 'Raccordement'; },
    nbPhotos(d) { return (d.couverture.photo ? 1 : 0) + U.sum(d.planches, (p) => p.vues.filter((v) => v.photo).length); },

    calc(ctx) {
      const a = ctx.a, d = ctx.d, checks = [];
      const vues = [].concat(...d.planches.map((p) => p.vues));
      const nEx = d.planches.filter((p) => p.etat === 'existant').length, nPr = d.planches.filter((p) => p.etat === 'projete').length;
      const photoCount = (d.couverture.photo ? 1 : 0) + vues.filter((v) => v.photo).length;
      const nArticles = d.materiel.q.filter((x) => Number(x) > 0).length + d.materiel.extra.filter((x) => Number(x.q) > 0).length;
      if (!String(a.ref || '').trim()) checks.push({ lvl: 'err', sec: 'garde', txt: 'Numéro d’affaire Enedis à renseigner' });
      if (!String(a.adresse || '').trim()) checks.push({ lvl: 'err', sec: 'garde', txt: 'Adresse du chantier à renseigner' });
      if (a.ref && a.adresse) checks.push({ lvl: 'ok', sec: 'garde', txt: 'Dossier ' + a.ref + ', ' + a.adresse + ' ' + a.ville });
      checks.push(d.couverture.photo ? { lvl: 'ok', sec: 'couverture', txt: 'Photo de façade en couverture' } : { lvl: 'warn', sec: 'couverture', txt: 'Ajouter la photo de façade de la couverture' });
      if (!String(d.demande || '').trim()) checks.push({ lvl: 'warn', sec: 'couverture', txt: 'Préciser la demande client' });
      if (!nEx || !nPr) checks.push({ lvl: 'warn', sec: 'planches', txt: 'Prévoir au moins une planche existant et une planche projeté' });
      const sansPhoto = vues.filter((v) => !v.photo).length, sansLieu = vues.filter((v) => v.photo && !String(v.lieu || '').trim()).length;
      if (sansPhoto) checks.push({ lvl: 'warn', sec: 'planches', txt: U.plural(sansPhoto, 'emplacement') + ' sans photo' });
      if (sansLieu) checks.push({ lvl: 'warn', sec: 'planches', txt: U.plural(sansLieu, 'photo') + ' sans emplacement (ex. RDC : Hall d’entrée)' });
      if (nEx && nPr && !sansPhoto && !sansLieu) checks.push({ lvl: 'ok', sec: 'planches', txt: U.plural(d.planches.length, 'planche') + ', ' + U.plural(vues.length, 'photo') + ' légendée' + (vues.length > 1 ? 's' : '') });
      checks.push(d.travauxClient.length || d.travauxEnedis.length ? { lvl: 'ok', sec: 'travaux', txt: d.travauxClient.length + ' travaux client, ' + d.travauxEnedis.length + ' travaux Enedis' } : { lvl: 'warn', sec: 'travaux', txt: 'Lister les travaux client et Enedis' });
      const vides = d.schemas.filter((x) => !x.annots.length).length;
      checks.push(vides ? { lvl: 'warn', sec: 'schemas', txt: U.plural(vides, 'schéma') + ' à dessiner' } : { lvl: 'ok', sec: 'schemas', txt: 'Schémas existant et projeté dessinés' });
      checks.push(nArticles ? { lvl: 'ok', sec: 'materiel', txt: U.plural(nArticles, 'article') + ' en sortie matériel' } : { lvl: 'warn', sec: 'materiel', txt: 'Renseigner les quantités de la sortie matériel' });
      checks.push(d.signatures.be ? { lvl: 'ok', sec: 'signatures', txt: 'Signée par le bureau d’études' } : { lvl: 'warn', sec: 'signatures', txt: 'Signature du bureau d’études à apposer' });
      return bilan({ checks, nEx, nPr, photoCount, nArticles, nPlanches: d.planches.length, reperes: [], missing: [] });
    },

    vues: {
      garde(ctx, K, H) {
        const d = ctx.d, I = d.intervenants;
        const inter = (k, lib) => '<section class="panneau pad"><h3>' + lib + '</h3>' + H.area('d.intervenants.' + k + '.org', 'Organisme et adresse') + H.area('d.intervenants.' + k + '.contact', 'Contact (nom, téléphone, courriel)') + '</section>';
        return '<section class="panneau pad">' + H.text('d.titre', 'Titre de l’étude') + '<div class="cols-form">' + H.text('d.version', 'Version') + H.text('d.lot', 'Lot') + '</div>' + H.text('d.dateEdition', 'Date d’édition', 'date') + '</section>' +
          '<h3 class="sous-titre">Identification du dossier</h3><section class="panneau pad">' + H.text('a.ref', 'Numéro d’affaire Enedis') + H.text('a.adresse', 'Adresse du chantier') + H.text('a.ville', 'Code postal et ville') +
          '<div class="cols-form">' + H.text('d.cm', 'Numéro de CM') + H.text('d.escalier', 'Escalier') + '</div>' + H.text('d.accesMoyen', 'Moyen d’accès') + '</section>' +
          '<h3 class="sous-titre">Intervenants</h3><div class="cols">' + inter('moa', 'Maître d’ouvrage') + inter('be', 'Bureau d’études') + inter('syndic', 'Syndic') + inter('client', 'Client') + '</div>' +
          '<section class="panneau pad">' + H.area('d.intervenants.autres', 'Autres interlocuteurs') + '</section>';
      },
      couverture(ctx, K, H) {
        const c = ctx.d.couverture;
        return '<section class="panneau pad"><div class="ligne"><strong>Photo de façade</strong><span class="small">Couverture de l’étude</span></div>' +
          (c.photo ? '<div class="vue-ph">' + vignette(c) + '</div><div class="rang-btn"><button type="button" class="btn secondaire" data-act="annoter" data-path="d.couverture" data-titre="Photo de façade">Annoter</button>' +
            ajoutPhoto('set', 'd.couverture', 'Remplacer la photo') + '</div>' : ajoutPhoto('set', 'd.couverture', 'Prendre ou choisir la photo de façade')) + '</section>' +
          '<section class="panneau pad">' + H.area('d.demande', 'Demande client', 'Exemple : passage de C5 triphasé en C4 400A') + '</section>';
      },
      planches(ctx, K, H) {
        const d = ctx.d;
        let h = '<p class="small">Une planche = une page paysage du document, avec une ou deux photos. Dupliquez une planche existant pour dessiner le projeté sur les mêmes photos.</p>';
        d.planches.forEach((p, i) => {
          const base = 'd.planches.' + i;
          h += '<section class="panneau planche"><div class="planche-tete"><span class="n">' + (i + 1) + '</span>' + H.seg(base + '.etat', [['existant', 'Existant'], ['projete', 'Projeté']]) +
            '<div class="planche-act"><button type="button" class="btn icone discret" data-act="monterPl" data-i="' + i + '" aria-label="Monter la planche ' + (i + 1) + '"' + (i ? '' : ' disabled') + '>↑</button>' +
            '<button type="button" class="btn icone discret" data-act="descendrePl" data-i="' + i + '" aria-label="Descendre la planche ' + (i + 1) + '"' + (i < d.planches.length - 1 ? '' : ' disabled') + '>↓</button></div></div>' +
            '<div class="pad pile-form">' + H.text(base + '.bandeau', 'Bandeau d’alerte (facultatif, ex. Consignation au poste)') +
            '<div class="vues">' + p.vues.map((v, j) => '<div class="vue"><div class="vue-ph">' + (v.photo ? vignette(v) : '<span class="ph-manque">Pas de photo</span>') + '</div>' +
              H.text(base + '.vues.' + j + '.lieu', 'Emplacement (ex. RDC : Hall d’entrée)') +
              '<div class="rang-btn"><button type="button" class="btn primaire petit" data-act="annoter" data-path="' + base + '.vues.' + j + '" data-titre="' + esc(v.lieu || 'Photo ' + (j + 1)) + '">Annoter</button>' +
              '<button type="button" class="btn discret petit danger" data-act="delVue" data-i="' + i + '" data-j="' + j + '">Retirer</button></div></div>').join('') +
            (p.vues.length < 2 ? '<div class="vue">' + ajoutPhoto('add', base + '.vues', p.vues.length ? 'Ajouter une 2e photo' : 'Ajouter une photo') + '</div>' : '') + '</div>' +
            '<div class="rang-btn">' + (p.etat === 'existant' ? '<button type="button" class="btn secondaire petit" data-act="dupPl" data-i="' + i + '">Dupliquer en projeté</button>' : '<button type="button" class="btn secondaire petit" data-act="dupPl" data-i="' + i + '">Dupliquer</button>') +
            '<button type="button" class="btn discret petit danger" data-act="delPl" data-i="' + i + '">Supprimer la planche</button></div></div></section>';
        });
        return h + '<div class="rang-btn"><button type="button" class="btn secondaire" data-act="addPl" data-etat="existant">Ajouter une planche existant</button><button type="button" class="btn secondaire" data-act="addPl" data-etat="projete">Ajouter une planche projeté</button></div>';
      },
      travaux(ctx, K, H) {
        const liste = (k, titre) => '<h3 class="sous-titre">' + titre + '</h3><section class="panneau pad">' +
          (k === 'travauxEnedis' ? H.text('d.travauxEnedisIntro', 'Précision (facultatif)') : '') +
          ctx.d[k].map((l, i) => '<div class="ligne-travaux"><label class="vh" for="' + 'f-d-' + k + '-' + i + '-txt">Ligne ' + (i + 1) + '</label><input class="saisie" id="f-d-' + k + '-' + i + '-txt" value="' + esc(l.txt) + '" data-bind="d.' + k + '.' + i + '.txt">' +
            '<label class="case-mini"><input type="checkbox" data-bind="d.' + k + '.' + i + '.rouge" data-type="bool"' + (l.rouge ? ' checked' : '') + '> En rouge</label>' +
            '<button type="button" class="btn icone discret danger" data-act="delLigne" data-liste="' + k + '" data-i="' + i + '" aria-label="Supprimer la ligne ' + (i + 1) + '">✕</button></div>').join('') +
          '<button type="button" class="lien" data-act="addLigne" data-liste="' + k + '">Ajouter une ligne</button></section>';
        return liste('travauxClient', 'Travaux client') + liste('travauxEnedis', 'Travaux Enedis');
      },
      schemas(ctx, K, H) {
        let h = '<p class="small">Dessinez les schémas avec les symboles (S35, SPCM, CCPC, Linky, ECP, C4…) et des lignes : bleu pour l’existant, rouge pour le projeté.</p><div class="cols">';
        ctx.d.schemas.forEach((s, i) => {
          h += '<section class="panneau pad"><div class="ligne">' + H.seg('d.schemas.' + i + '.etat', [['existant', 'Existant'], ['projete', 'Projeté']]) + '</div>' +
            '<div class="vue-ph schema">' + vignette(s) + '</div><div class="rang-btn"><button type="button" class="btn primaire petit" data-act="annoter" data-schema="1" data-path="d.schemas.' + i + '" data-titre="Schéma ' + (s.etat === 'existant' ? 'existant' : 'projeté') + '">Dessiner</button>' +
            '<button type="button" class="btn secondaire petit" data-act="dupSc" data-i="' + i + '">Dupliquer</button><button type="button" class="btn discret petit danger" data-act="delSc" data-i="' + i + '">Supprimer</button></div></section>';
        });
        return h + '</div><button type="button" class="btn secondaire" data-act="addSc">Ajouter un schéma</button>';
      },
      materiel(ctx, K, H) {
        const d = ctx.d, M = SONDE.MATERIEL_RAC;
        return '<section class="panneau">' + H.toggle('d.materiel.tout', 'Imprimer la liste complète (sinon seulement les articles utilisés)') + '</section>' +
          '<section class="panneau materiel">' + M.map((m, k) => '<label class="mat-ligne" for="f-d-materiel-q-' + k + '"><span><b>' + esc(m[1]) + '</b><small>' + esc(m[0] || 'Sans code') + '</small></span>' +
            '<input class="saisie num" id="f-d-materiel-q-' + k + '" type="number" inputmode="numeric" min="0" step="1" value="' + (d.materiel.q[k] || '') + '" placeholder="0" data-bind="d.materiel.q.' + k + '" data-type="num"></label>').join('') + '</section>' +
          '<h3 class="sous-titre">Autres articles</h3><section class="panneau pad">' + d.materiel.extra.map((x, i) => '<div class="ligne-travaux">' +
            '<input class="saisie code" aria-label="Code" placeholder="Code" value="' + esc(x.code) + '" data-bind="d.materiel.extra.' + i + '.code">' +
            '<input class="saisie" aria-label="Désignation" placeholder="Désignation" value="' + esc(x.des) + '" data-bind="d.materiel.extra.' + i + '.des">' +
            '<input class="saisie num" aria-label="Quantité" type="number" min="0" value="' + esc(x.q) + '" data-bind="d.materiel.extra.' + i + '.q" data-type="num">' +
            '<button type="button" class="btn icone discret danger" data-act="delArt" data-i="' + i + '" aria-label="Supprimer l’article">✕</button></div>').join('') +
          '<button type="button" class="lien" data-act="addArt">Ajouter un article</button></section>';
      },
      signatures(ctx, K, H) {
        const d = ctx.d;
        const bloc = (k, lib) => {
          const s = d.signatures[k];
          return '<section class="panneau pad"><div class="ligne"><strong>' + lib + '</strong>' + (s ? '<span class="tag t-ok">Signé</span>' : '<span class="tag t-neutre">À signer</span>') + '</div>' +
            (s ? '<img class="sign-img" src="' + s.img + '" alt="Signature ' + esc(lib) + '"><p class="small">' + esc(s.nom || '') + ', le ' + U.frStamp(s.at) + '</p>' : '') +
            '<div class="rang-btn"><button type="button" class="btn ' + (s ? 'secondaire' : 'primaire') + ' petit" data-act="signer" data-k="' + k + '" data-lib="' + esc(lib) + '">' + (s ? 'Signer à nouveau' : 'Signer') + '</button>' +
            (s ? '<button type="button" class="btn discret petit danger" data-act="delSign" data-k="' + k + '">Effacer</button>' : '') + '</div></section>';
        };
        return '<p class="small">Faites signer sur l’écran du téléphone. La mention « Lu et approuvé » figure sur le document.</p><div class="cols">' +
          bloc('enedis', 'ENEDIS') + bloc('syndic', 'Syndicat des copropriétaires') + bloc('be', 'Bureau d’études') + '</div>' +
          '<section class="panneau pad">' + H.text('d.signatures.dateTravaux', 'Date souhaitée de travaux (moins de 3 mois)', 'date') + '</section>';
      }
    },

    actions: {
      addPl(ctx, el) { ctx.d.planches.push({ id: U.uid('pl'), etat: el.dataset.etat, bandeau: '', vues: [] }); },
      delPl(ctx, el) { if (window.confirm('Supprimer cette planche et ses annotations ?')) ctx.d.planches.splice(Number(el.dataset.i), 1); },
      dupPl(ctx, el) { const p = U.clone(ctx.d.planches[Number(el.dataset.i)]); p.id = U.uid('pl'); if (p.etat === 'existant') { p.etat = 'projete'; p.vues.forEach((v) => { v.annots = []; }); } ctx.d.planches.splice(Number(el.dataset.i) + 1, 0, p); },
      monterPl(ctx, el) { const i = Number(el.dataset.i), L = ctx.d.planches; if (i > 0) L.splice(i - 1, 0, L.splice(i, 1)[0]); },
      descendrePl(ctx, el) { const i = Number(el.dataset.i), L = ctx.d.planches; if (i < L.length - 1) L.splice(i + 1, 0, L.splice(i, 1)[0]); },
      delVue(ctx, el) { if (window.confirm('Retirer cette photo et ses annotations ?')) ctx.d.planches[Number(el.dataset.i)].vues.splice(Number(el.dataset.j), 1); },
      addLigne(ctx, el) { ctx.d[el.dataset.liste].push({ txt: '', rouge: false }); },
      delLigne(ctx, el) { ctx.d[el.dataset.liste].splice(Number(el.dataset.i), 1); },
      addSc(ctx) { ctx.d.schemas.push({ id: U.uid('sc'), etat: 'projete', ratio: 0.62, annots: [] }); },
      dupSc(ctx, el) { const s = U.clone(ctx.d.schemas[Number(el.dataset.i)]); s.id = U.uid('sc'); s.etat = 'projete'; ctx.d.schemas.splice(Number(el.dataset.i) + 1, 0, s); },
      delSc(ctx, el) { if (window.confirm('Supprimer ce schéma ?')) ctx.d.schemas.splice(Number(el.dataset.i), 1); },
      addArt(ctx) { ctx.d.materiel.extra.push({ code: '', des: '', q: 1 }); },
      delArt(ctx, el) { ctx.d.materiel.extra.splice(Number(el.dataset.i), 1); },
      delSign(ctx, el) { ctx.d.signatures[el.dataset.k] = null; }
    },

    doc(ctx, K, meta) {
      const a = ctx.a, d = ctx.d, I = d.intervenants, R = SONDE.reglages ? SONDE.reglages() : {};
      const pied = 'Visio-' + esc(a.ref) + ' ' + esc(a.adresse) + ' ' + esc((a.ville || '').replace(/^\d{5}\s*/, ''));
      const page = (orient, inner, cls) => '<section class="feuille ' + orient + (cls ? ' ' + cls : '') + '"><div class="f-corps">' + inner + '</div><footer class="f-pied"><span>' + pied + '</span><span class="f-num"></span></footer></section>';
      const etat = (e) => '<div class="f-etat">' + ETATP[e] + '</div>';
      const logo = (img, txt) => img ? '<img src="' + img + '" alt="">' : '<span>' + esc(String(txt || '').split('\n')[0]) + '</span>';
      const sign = (k, lib, sous) => { const s = d.signatures[k]; return '<td><b>' + lib + '</b><small>' + sous + '</small>' + (s ? '<img src="' + s.img + '" alt="Signature"><small>' + esc(s.nom || '') + '</small>' : '') + '</td>'; };
      const pages = [];
      pages.push(page('portrait',
        '<div class="g-logos"><div class="g-logo">' + logo(R.logoG, I.moa.org) + '</div><div class="g-logo d">' + logo(R.logoD, I.be.org) + '</div></div>' +
        '<h2 class="g-titre">' + esc(d.titre) + '</h2>' +
        '<table class="g-t"><tr class="g-h"><td>Version</td><td class="lot">' + esc(d.lot) + '</td><td>Date d’édition</td></tr><tr><td>' + esc(d.version) + '</td><td></td><td>' + U.frDate(d.dateEdition) + '</td></tr></table>' +
        '<table class="g-t"><tr><th colspan="2">Identification du dossier</th></tr>' +
        '<tr><td class="g-l">Numéro d’affaire ENEDIS</td><td>' + esc(a.ref) + '</td></tr><tr><td class="g-l">Adresse du chantier</td><td class="haut">' + esc(a.adresse) + ' ' + esc(a.ville) + '</td></tr>' +
        '<tr><td class="g-l">Numéro de CM</td><td>' + esc(d.cm) + '</td></tr><tr><td class="g-l">Escalier</td><td>' + esc(d.escalier) + '</td></tr><tr><td class="g-l">Moyen d’accès</td><td>' + esc(d.accesMoyen) + '</td></tr></table>' +
        '<table class="g-t inter"><tr><th colspan="3">Intervenants</th></tr>' +
        [['moa', 'Maître d’ouvrage'], ['be', 'Bureau d’études'], ['syndic', 'Syndic'], ['client', 'Client']].map((x) => '<tr><td class="g-l">' + x[1] + '</td><td>' + nl(I[x[0]].org) + '</td><td>' + nl(I[x[0]].contact) + '</td></tr>').join('') +
        '<tr><td class="g-l">Autres interlocuteurs</td><td colspan="2">' + nl(I.autres) + '</td></tr></table>' +
        '<table class="g-t sign"><tr><th colspan="3">Signatures et cachets</th></tr><tr>' +
        sign('enedis', 'ENEDIS', 'Précédé de la mention « Lu et approuvé »') +
        sign('syndic', 'Syndicat des copropriétaires', 'Date souhaitée de travaux (moins de 3 mois) : ' + (d.signatures.dateTravaux ? U.frDate(d.signatures.dateTravaux) : '')) +
        sign('be', 'Bureau d’études', 'Précédé de la mention « Lu et approuvé »') + '</tr></table>', 'garde'));
      if (d.couverture.photo) {
        const H = SONDE.annot.hauteur(d.couverture.ratio);
        const caps = [{ t: 'cap', x: 500, y: 0, txt: a.ref + ' ' + a.adresse + '\n' + (a.ville || '').replace(/^\d{5}\s*/, ''), fs: 24 }];
        if (d.demande) caps.push({ t: 'cap', x: 500, y: H - 30 - 2 * 24 * 1.22 - 2, txt: 'Demande client :\n' + d.demande, fs: 24 });
        pages.push(page('paysage', etat('existant') + '<div class="f-photos un"><figure>' + vignette(d.couverture, '', caps) + '</figure></div>'));
      }
      d.planches.forEach((p) => {
        if (!p.vues.length) return;
        pages.push(page('paysage', '<div class="f-entete">' + (p.bandeau ? '<div class="f-bandeau">' + esc(p.bandeau) + '</div>' : '') + etat(p.etat) + '</div>' +
          '<div class="f-photos' + (p.vues.length === 1 ? ' un' : '') + '">' + p.vues.map((v) => '<figure>' + (v.photo ? vignette(v, '', lieu(v.lieu)) : '<span class="ph-manque">Photo manquante</span>') + '</figure>').join('') + '</div>'));
      });
      if (d.travauxClient.length || d.travauxEnedis.length) {
        const l = (x) => '<li' + (x.rouge ? ' class="rouge"' : '') + '>' + esc(x.txt) + '</li>';
        pages.push(page('paysage', etat('projete') + '<div class="f-travaux">' +
          (d.travauxClient.length ? '<h3>Travaux client :</h3><ul>' + d.travauxClient.map(l).join('') + '</ul>' : '') +
          (d.travauxEnedis.length ? '<h3>Travaux Enedis :</h3>' + (d.travauxEnedisIntro ? '<p>(' + esc(d.travauxEnedisIntro) + ')</p>' : '') + '<ul>' + d.travauxEnedis.map(l).join('') + '</ul>' : '') + '</div>'));
      }
      d.schemas.forEach((s) => { if (s.annots.length) pages.push(page('paysage', etat(s.etat) + '<div class="f-date">' + U.frDate(d.dateEdition) + '</div><div class="f-schema">' + vignette(s) + '</div>')); });
      const M = SONDE.MATERIEL_RAC;
      const lignesM = M.map((m, k) => [m[0], m[1], Number(d.materiel.q[k]) || 0]).concat(d.materiel.extra.map((x) => [x.code, x.des, Number(x.q) || 0])).filter((x) => d.materiel.tout || x[2] > 0);
      pages.push(page('portrait', '<h3 class="f-mat-titre">Sortie matériel</h3><table class="f-mat"><tr><th>Codes SERVAL</th><th>Désignation des articles</th><th>Quantités</th></tr>' +
        lignesM.map((x) => '<tr><td class="c">' + esc(x[0]) + '</td><td>' + esc(x[1]) + '</td><td class="c q">' + (x[2] || '') + '</td></tr>').join('') + '</table>', 'flux'));
      return '<div class="doc-rac">' + pages.join('') + '</div>';
    }
  };

  SONDE.modeles = { REA, COL, RAC };
  SONDE.nPhotos = nPhotos;
  SONDE.DTA = DTA;
})();
