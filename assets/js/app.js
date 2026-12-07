/* © 2026 Astridsen. Tous droits réservés. Logiciel confidentiel, toute copie, modification, diffusion ou rétro-ingénierie est interdite sans accord écrit d'Astridsen. */
/* JALON by Astridsen : interface (navigation, vues, actions). */
(function () {
  'use strict';
  const S = window.SONDE, U = S.util, M = S.modeles;
  const esc = U.esc, fr = U.fr;

  let db = S.store.load();
  let me = null;
  const app = document.getElementById('app');
  const dlg = document.getElementById('dlg');
  const mqDesk = window.matchMedia('(min-width: 1024px)');
  const mqWide = window.matchMedia('(min-width: 1360px)');
  /* Format d'affichage : « ?format=telephone » montre l'application dans un cadre de téléphone (pour la présenter depuis un PC).
     Le cadre contient la même application (« ?cadre=1 ») : mêmes données, mêmes visites guidées. */
  const PARAMS = new URLSearchParams(location.search);
  const ENCADRE = PARAMS.get('cadre') === '1' && window.parent !== window;
  const VITRINE = !ENCADRE && PARAMS.get('format') === 'telephone';
  if (ENCADRE) document.documentElement.classList.add('cadre');

  /* ---------- Icônes ---------- */
  const svg = (p, s) => '<svg class="ic" width="' + esc((s || 20)) + '" height="' + esc((s || 20)) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  const I = {
    accueil: svg('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
    itineraire: svg('<path d="M3 11l18-8-8 18-2-8z"/>', 18),
    agenda: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    affaires: svg('<path d="M3 7h18v13H3z"/><path d="M8 7V4h8v3"/><path d="M3 12h18"/>'),
    etudes: svg('<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h7M9 17h5"/>'),
    pilotage: svg('<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>'),
    retour: svg('<path d="M15 18l-6-6 6-6"/>'),
    suite: svg('<path d="M9 6l6 6-6 6"/>', 18),
    plus: svg('<path d="M12 5v14M5 12h14"/>', 18),
    check: svg('<path d="M5 12l5 5 9-10"/>', 16),
    alerte: svg('<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>', 16),
    photo: svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', 22),
    imprimer: svg('<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="1.5"/><path d="M7 14h10v7H7z"/>', 18),
    poubelle: svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', 16),
    sortie: svg('<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>', 18),
    horloge: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 16),
    lieu: svg('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', 16),
    courriel: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', 18),
    telecharger: svg('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', 18),
    televerser: svg('<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>', 18)
  };
  const LOGO = '<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#E8612C"/><path d="M6 27.5h20" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55"/><path d="M17.8 4.6l7.6 2.7-7.6 2.7z" fill="#fff"/><rect x="14.4" y="4" width="3.4" height="19.5" rx=".6" fill="#fff"/><rect x="14.4" y="9.6" width="3.4" height="3.6" fill="#0F2340"/><rect x="14.4" y="16.6" width="3.4" height="3.6" fill="#0F2340"/><path d="M14.4 23.4h3.4l-1.7 4.1z" fill="#fff"/></svg>';

  /* ---------- Accès aux données ---------- */
  const user = (id) => db.users.find((u) => u.id === id);
  const nomU = (id) => { const u = user(id); return u ? u.prenom + ' ' + u.nom : '—'; };
  const ini = (u) => (u ? esc(String(u.prenom || '?')[0] + String(u.nom || '?')[0]) : '?');
  /* Couleur de profil : seule une couleur #RRGGBB entre dans un style */
  const coul = (c) => (/^#[0-9A-Fa-f]{6}$/.test(String(c)) ? c : '#888888');
  const techs = () => db.users.filter((u) => u.role === 'tech');
  const can = (droit) => !!me && S.ROLES[me.role].droits.indexOf(droit) >= 0;
  const estTech = () => !!me && me.role === 'tech';
  const aff = (id) => db.affaires.find((a) => a.id === id);
  const ordreVis = (x, y) => (x.date + x.heure < y.date + y.heure ? -1 : 1);
  const visitesDe = (aId) => db.visites.filter((v) => v.affaireId === aId && v.statut !== 'annulee').sort(ordreVis);
  const versionsDe = (aId) => db.versions.filter((v) => v.affaireId === aId).sort((x, y) => x.indice - y.indice);
  const derniere = (aId) => versionsDe(aId).slice(-1)[0];
  const modele = (a) => M[a.type];
  const ind = (n) => 'V' + String(n).padStart(2, '0');
  const canSaisir = (a) => can('saisir') && (!estTech() || a.techId === me.id);
  function journal(aId, txt) { db.journal.push({ id: U.uid('j'), at: U.now(), userId: me.id, affaireId: aId, txt: txt }); }
  function persist() { if (saisieCtx) saisieCtx.a.modifieLe = U.now(); S.store.save(db); }
  S.photoURL = (id) => db.photos[id] || '';
  /* Signatures et logos : rangés avec les photos (référence « ph-… »), ou image directe pour les anciennes données */
  S.img = (v) => (v && /^ph-/.test(v) ? db.photos[v] || '' : v || '');
  const rangerImage = (url) => { const id = U.uid('ph'); db.photos[id] = url; return id; };
  /* Accès utilisé par les visites guidées */
  S.app = {
    db: () => db, me: () => me, etat: (a) => etat(a), visitesDe: (id) => visitesDe(id), versionsDe: (id) => versionsDe(id),
    setUser(id) { me = user(id); S.store.setUser(id); render(); }, render: () => render(), toast: (m, t) => toast(m, t)
  };
  S.reglages = () => db.reglages || {};
  function avatar(u, s) { return u ? '<span class="avatar' + (s ? ' ' + s : '') + '" style="--c:' + coul(u.couleur) + '" title="' + esc(u.prenom + ' ' + u.nom) + '">' + ini(u) + '</span>' : '<span class="avatar vide" title="Non affecté">?</span>'; }

  /* ---------- États d'une affaire (le fil) ---------- */
  const ETATS = {
    aplanifier: { lib: 'À planifier', ton: 'neutre', pas: 0 },
    planifiee: { lib: 'Visite planifiée', ton: 'info', pas: 1 },
    encours: { lib: 'Visite en cours', ton: 'info', pas: 1 },
    retard: { lib: 'Visite non clôturée', ton: 'ko', pas: 1 },
    aediter: { lib: 'Étude à éditer', ton: 'att', pas: 2 },
    areprendre: { lib: 'Étude à reprendre', ton: 'ko', pas: 2 },
    avalider: { lib: 'Étude à valider', ton: 'att', pas: 3 },
    validee: { lib: 'Validée, à envoyer', ton: 'info', pas: 4 },
    envoyee: { lib: 'Étude envoyée', ton: 'ok', pas: 5 }
  };
  const ETAPES = ['Planification', 'Visite', 'Étude', 'Validation', 'Envoi'];
  const VSTAT = { editee: ['À valider', 'att'], a_reprendre: ['À reprendre', 'ko'], validee: ['Validée', 'info'], envoyee: ['Envoyée', 'ok'] };

  function etat(a) {
    const last = derniere(a.id);
    if (last) {
      if (last.statut === 'envoyee') return 'envoyee';
      if (last.statut === 'validee') return 'validee';
      if (last.statut === 'editee') return 'avalider';
    }
    const vs = visitesDe(a.id), T = U.today();
    const enc = vs.find((v) => v.statut === 'encours');
    if (enc) return enc.date < T ? 'retard' : 'encours';
    if (last && last.statut === 'a_reprendre') return 'areprendre';
    if (vs.some((v) => v.statut === 'realisee')) return 'aediter';
    const pl = vs.find((v) => v.statut === 'planifiee');
    if (pl) return pl.date < T ? 'retard' : 'planifiee';
    return 'aplanifier';
  }
  function tag(lib, ton) { return '<span class="tag t-' + ton + '">' + esc(lib) + '</span>'; }
  function tagEtat(a) { const e = ETATS[etat(a)]; return tag(e.lib, e.ton); }
  function visEtat(v) {
    const T = U.today();
    if (v.statut === 'realisee') return ['Réalisée', 'ok'];
    if (v.statut === 'annulee') return ['Annulée', 'neutre'];
    if (v.statut === 'encours') return v.date < T ? ['Non clôturée', 'ko'] : ['En cours', 'info'];
    return v.date < T ? ['Non réalisée', 'ko'] : ['Planifiée', 'neutre'];
  }
  function finHeure(v) { const t = v.heure.split(':').map(Number); const m = t[0] * 60 + t[1] + (v.duree || 60); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  const hh = (hm) => (hm || '').replace(':', 'h');

  function fil(a, grand) {
    const e = etat(a), E = ETATS[e], n = E.pas;
    if (!grand) {
      return '<span class="fil-mini' + (E.ton === 'ko' ? ' fil-ko' : '') + '" role="img" aria-label="Avancement : ' + n + ' étape' + (n > 1 ? 's' : '') + ' sur 5">' +
        ETAPES.map((x, i) => '<i class="' + (i < n ? 'fait' : i === n ? 'cours' : '') + '"></i>').join('') + '</span>';
    }
    const vs = visitesDe(a.id), vr = vs.filter((v) => v.statut === 'realisee').slice(-1)[0], vp = vs.filter((v) => v.statut !== 'realisee').slice(-1)[0];
    const vers = versionsDe(a.id), first = vers[0], last = vers.slice(-1)[0];
    const detail = [
      vs.length ? 'Planifiée le ' + U.frDate((vr || vp).planifieLe ? U.dayOf((vr || vp).planifieLe) : '', 'court') : 'À faire',
      vr ? U.frDate(vr.date, 'court') + ', ' + nomU(vr.realiseeParId) : vp ? 'Prévue le ' + U.frDate(vp.date, 'court') : '—',
      last ? ind(last.indice) + ' le ' + U.frDate(U.dayOf(last.editeeLe), 'court') : first ? '' : '—',
      last && last.valideeLe ? U.frDate(U.dayOf(last.valideeLe), 'court') + ', ' + nomU(last.valideeParId) : last && last.statut === 'a_reprendre' ? 'Reprise demandée' : '—',
      last && last.envoyeeLe ? U.frDate(U.dayOf(last.envoyeeLe), 'court') : '—'
    ];
    return '<ol class="fil' + (E.ton === 'ko' ? ' fil-ko' : '') + '">' + ETAPES.map((x, i) =>
      '<li class="' + (i < n ? 'fait' : i === n ? 'cours' : '') + '"><span class="noeud-fil">' + (i < n ? I.check : '') + '</span><b>' + x + '</b><small>' + esc(detail[i]) + '</small></li>').join('') + '</ol>';
  }

  /* ---------- Navigation ---------- */
  function route() {
    const h = location.hash.replace(/^#\/?/, '');
    const parts = h.split('?');
    const p = parts[0].split('/').filter(Boolean).map(decodeURIComponent);
    return { name: p[0] || 'accueil', args: p.slice(1), q: new URLSearchParams(parts[1] || '') };
  }
  function lien(name, args, q) {
    let h = '#/' + name + (args && args.length ? '/' + args.map(encodeURIComponent).join('/') : '');
    if (q) { const s = new URLSearchParams(); Object.keys(q).forEach((k) => { if (q[k] != null && q[k] !== '') s.set(k, q[k]); }); const t = s.toString(); if (t) h += '?' + t; }
    return h;
  }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }

  const ONGLETS = [['accueil', 'Accueil'], ['agenda', 'Agenda'], ['affaires', 'Affaires'], ['etudes', 'Études'], ['pilotage', 'Pilotage']];
  const RUBRIQUE = { accueil: 'accueil', agenda: 'agenda', affaires: 'affaires', affaire: 'affaires', saisie: 'affaires', etudes: 'etudes', doc: 'etudes', rapport: 'etudes', pilotage: 'pilotage', profil: '' };

  function badgeEtudes() {
    if (can('valider')) return db.versions.filter((v) => v.statut === 'editee').length;
    return db.affaires.filter((a) => a.techId === me.id && ['aediter', 'areprendre'].indexOf(etat(a)) >= 0).length;
  }

  function shell(r, contenu) {
    const cur = RUBRIQUE[r.name] != null ? RUBRIQUE[r.name] : 'accueil';
    const b = badgeEtudes();
    const onglet = (o, cls) => '<a class="' + esc(cls) + '" href="#/' + o[0] + '"' + (cur === o[0] ? ' aria-current="page"' : '') + '>' + I[o[0]] + '<span>' + o[1] + '</span>' +
      (o[0] === 'etudes' && b ? '<em class="pastille" aria-label="' + esc(b) + ' à traiter">' + b + '</em>' : '') + '</a>';
    return '<a class="evitement" href="#contenu">Aller au contenu</a>' +
      '<header class="barre"><a class="marque" href="#/accueil" aria-label="JALON by Astridsen, accueil">' + LOGO +
      '<span class="marque-txt"><span class="marque-nom">JALON</span><span class="marque-by">by Astridsen<span class="mob"> pour CIRCET</span></span></span></a>' +
      '<span class="client" title="Outil d’études terrain pour CIRCET">pour <b>CIRCET</b></span>' +
      '<nav class="onglets" aria-label="Navigation principale">' + ONGLETS.map((o) => onglet(o, 'onglet')).join('') + '</nav>' +
      formatSwitch('pc') +
      '<a class="moi" href="#/profil" aria-label="Mon profil : ' + esc(me.prenom + ' ' + me.nom) + '">' + avatar(me) + '<span class="moi-txt"><b>' + esc(me.prenom + ' ' + me.nom) + '</b><small>' + esc(me.fonction) + '</small></span></a></header>' +
      '<main id="contenu" class="contenu" tabindex="-1">' + contenu + '</main>' +
      '<nav class="onglets-bas" aria-label="Navigation">' + ONGLETS.map((o) => onglet(o, 'onglet-bas')).join('') + '</nav>';
  }

  /* Bouton « PC / Téléphone » (sur ordinateur uniquement, pas dans le cadre du téléphone) */
  function formatSwitch(actuel) {
    if (ENCADRE) return '';
    const b = (f, txt, ic) => '<button type="button" class="format-b" data-act="format" data-f="' + esc(f) + '" aria-pressed="' + esc((actuel === f)) + '">' + ic + '<span>' + txt + '</span></button>';
    return '<div class="format" role="group" aria-label="Format d’affichage">' +
      b('pc', 'PC', svg('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>', 17)) +
      b('telephone', 'Téléphone', svg('<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/>', 17)) + '</div>';
  }
  function changerFormat(f, hash) {
    S.store.flush();
    const base = location.pathname;
    location.href = base + (f === 'telephone' ? '?format=telephone' : '') + (hash != null ? hash : location.hash);
  }
  /* Vue « téléphone » sur PC : l'application tourne dans un cadre de 390 × 844 */
  let vitrineHash = location.hash || '#/accueil';
  function vitrine() {
    document.body.classList.add('vitrine-page');
    document.title = 'JALON by Astridsen · format téléphone';
    app.innerHTML = '<div class="vitrine"><header class="vitrine-barre">' +
      '<span class="marque">' + LOGO + '<span class="marque-txt"><span class="marque-nom">JALON</span><span class="marque-by">by Astridsen</span></span></span>' +
      '<span class="client">Format téléphone</span>' +
      '<span class="vitrine-actions">' + btn('Visite guidée', 'data-act="vitrineGuide" data-g="presentation"', 'petit vitrine-g') + btn('Ma première étude', 'data-act="vitrineGuide" data-g="technicien"', 'petit vitrine-g') + '</span>' +
      formatSwitch('telephone') + '</header>' +
      '<div class="vitrine-scene"><div class="tel"><div class="tel-ecran"><iframe id="tel-app" title="JALON au format téléphone" src="./?cadre=1' + esc(vitrineHash) + '"></iframe></div></div></div>' +
      '<p class="vitrine-note">Même application et mêmes données qu’au format PC. Cliquez et faites défiler comme avec le doigt.</p></div>';
    const ajuster = () => {
      const sc = app.querySelector('.vitrine-scene'); if (!sc) return;
      const dispo = window.innerHeight - sc.getBoundingClientRect().top - 44;
      const k = Math.max(0.5, Math.min(1, dispo / 872, (window.innerWidth - 32) / 418));
      sc.style.setProperty('--k', k.toFixed(3));
    };
    ajuster(); window.addEventListener('resize', ajuster);
    window.addEventListener('message', (ev) => {
      const f = document.getElementById('tel-app');
      if (!f || ev.source !== f.contentWindow || !ev.data || ev.data.jalon !== 'hash') return;
      vitrineHash = String(ev.data.hash || '#/accueil');
      if (/^#\/[\w\/-]*$/.test(vitrineHash)) history.replaceState(null, '', '?format=telephone' + vitrineHash);
    });
  }
  /* Dans le cadre : signale l'écran affiché et reçoit les demandes de visite guidée */
  if (ENCADRE) {
    window.addEventListener('message', (ev) => {
      if (ev.source !== window.parent || !ev.data || ev.data.jalon !== 'guide') return;
      lancerGuide(ev.data.g === 'technicien' ? 'technicien' : 'presentation');
    });
  }
  function lancerGuide(g) {
    if (!me) { me = user(g === 'technicien' ? 'kb' : 'sd'); S.store.setUser(me.id); render(); }
    S.guide.lancer(g);
  }

  function tete(titre, sous, actions, retour) {
    return '<div class="page-tete">' + (retour ? '<a class="retour" href="' + esc(retour[0]) + '">' + I.retour + '<span>' + esc(retour[1]) + '</span></a>' : '') +
      '<div class="page-titre"><div><h1>' + titre + '</h1>' + (sous ? '<p class="sous">' + sous + '</p>' : '') + '</div>' +
      (actions ? '<div class="actions">' + actions + '</div>' : '') + '</div></div>';
  }
  const btn = (txt, attrs, cls, ic) => '<button type="button" class="btn ' + (cls || '') + '" ' + attrs + '>' + (ic || '') + '<span>' + txt + '</span></button>';
  const btnLien = (txt, href, cls, ic) => '<a class="btn ' + (cls || '') + '" href="' + esc(href) + '">' + (ic || '') + '<span>' + txt + '</span></a>';

  /* =====================================================================
     CONNEXION ET PROFIL
     ===================================================================== */
  function vConnexion() {
    const groupe = (role, titre) => '<h2 class="sous-titre">' + titre + '</h2><div class="profils">' + db.users.filter((u) => u.role === role).map((u) =>
      '<button type="button" class="profil" data-act="connexion" data-id="' + esc(u.id) + '">' + avatar(u, 'grand') + '<span><b>' + esc(u.prenom + ' ' + u.nom) + '</b><small>' + esc(u.fonction) + ', ' + esc(u.secteur) + '</small></span>' + I.suite + '</button>').join('') + '</div>';
    return '<div class="connexion">' + (mqDesk.matches ? '<div class="connexion-format">' + formatSwitch('pc') + '</div>' : '') + '<div class="connexion-marque">' + LOGO.replace('class="logo"', 'class="logo grand"') + '<div><p class="marque-nom">JALON</p><p class="marque-by">by Astridsen</p></div></div>' +
      '<h1>Études terrain CIRCET</h1><p class="sous">Agenda des visites, saisie sur site, édition et suivi des études. Choisissez votre profil pour commencer.</p>' +
      '<button type="button" class="guide-btn large" data-act="guide" data-g="presentation">' + svg('<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z" fill="currentColor"/>', 26) + '<span><b>Découvrir JALON</b><small>Visite guidée de 2 minutes, sans rien saisir</small></span></button>' +
      groupe('tech', 'Techniciens d’études') + groupe('charge', 'Chargés d’affaires') + groupe('resp', 'Encadrement') +
      '<p class="note">Version de démonstration : les affaires sont fictives et les données restent sur cet appareil.</p>' +
      '<p class="mention">© 2026 Astridsen. Tous droits réservés. Logiciel confidentiel, toute copie, modification, diffusion ou rétro-ingénierie est interdite sans accord écrit d’Astridsen.</p></div>';
  }

  function vProfil() {
    const ko = Math.round(S.store.usage(db) / 1024);
    const autres = db.users.filter((u) => u.id !== me.id);
    return '<div class="page etroite">' + tete('Mon profil', esc(me.fonction) + ', secteur ' + esc(me.secteur)) +
      '<section class="panneau pad ident-profil">' + avatar(me, 'grand') + '<div><b>' + esc(me.prenom + ' ' + me.nom) + '</b><p class="small">' + esc(S.ROLES[me.role].nom) + '. ' +
      (estTech() ? 'Vous saisissez vos visites et éditez vos études ; la validation revient au chargé d’affaires.' : 'Vous planifiez les visites, validez et envoyez les études.') + '</p></div>' +
      btn('Se déconnecter', 'data-act="deconnexion"', 'secondaire', I.sortie) + '</section>' +
      '<h2 class="sous-titre">Visites guidées</h2><div class="rang-btn">' + btn('Visite de présentation', 'data-act="guide" data-g="presentation"', 'secondaire') + btn('Guide : ma première étude', 'data-act="guide" data-g="technicien"', 'secondaire') + '</div>' +
      '<h2 class="sous-titre">Changer de profil</h2><div class="profils">' + autres.map((u) =>
        '<button type="button" class="profil" data-act="connexion" data-id="' + esc(u.id) + '">' + avatar(u) + '<span><b>' + esc(u.prenom + ' ' + u.nom) + '</b><small>' + esc(u.fonction) + '</small></span>' + I.suite + '</button>').join('') + '</div>' +
      '<h2 class="sous-titre">Données de cet appareil</h2><section class="panneau pad">' +
      '<p class="small">Les affaires, visites, études et photos sont enregistrées dans ce navigateur (' + fr(ko) + ' Ko utilisés). Exportez-les pour les sauvegarder ou les passer sur un autre appareil.</p>' +
      '<div class="rang-btn">' + btn('Exporter une sauvegarde', 'data-act="exporter"', 'secondaire', I.telecharger) +
      '<label class="btn secondaire">' + I.televerser + '<span>Importer une sauvegarde</span><input type="file" accept="application/json,.json" data-act="importer" hidden></label>' +
      btn('Remettre la démo à zéro', 'data-act="reinit"', 'discret danger') + '</div></section>' +
      '<h2 class="sous-titre">Logos des études raccordement</h2><section class="panneau pad"><p class="small">Ils apparaissent en haut de la page de garde : maître d’ouvrage à gauche, votre entreprise à droite. Sans logo, le nom de l’organisme est écrit en toutes lettres.</p><div class="cols">' +
      [['logoG', 'Logo de gauche (maître d’ouvrage)'], ['logoD', 'Logo de droite (entreprise)']].map((x) => { const v = (db.reglages || {})[x[0]];
        return '<div class="logo-reglage"><b>' + x[1] + '</b>' + (v ? '<img src="' + esc(S.img(v)) + '" alt="">' : '<span class="small">Aucun logo</span>') + '<div class="rang-btn"><label class="btn secondaire petit"><span>' + (v ? 'Changer' : 'Choisir une image') + '</span><input type="file" accept="image/*" data-logo="' + esc(x[0]) + '" hidden></label>' +
          (v ? btn('Retirer', 'data-act="delLogo" data-k="' + esc(x[0]) + '"', 'discret petit danger') : '') + '</div></div>'; }).join('') + '</div></section>' +
      '<p class="note">JALON by Astridsen, version 3.1. Outil d’études terrain conçu par Astridsen pour les équipes CIRCET.</p></div>';
  }


  /* ---------- Blocs partagés : répartition, points d'attention ---------- */
  function repartition(affs, t) {
    const groupes = [['aplanifier', 'À planifier', 'var(--neutre-fort)'], ['visite', 'Visites', 'var(--bleu)'], ['etude', 'À éditer', 'var(--att)'], ['validation', 'En validation', 'var(--signal)'], ['envoyee', 'Envoyées', 'var(--ok)']];
    const cnt = groupes.map((gp) => { const f = FILTRES.find((x) => x[0] === gp[0]); return affs.filter((a) => f[2].indexOf(etat(a)) >= 0).length; });
    const tot = Math.max(1, U.sum(cnt));
    return '<div class="repart"><div class="repart-barre">' + groupes.map((gp, i) => cnt[i] ? '<i style="width:' + (cnt[i] / tot * 100) + '%;background:' + gp[2] + '" title="' + esc(gp[1]) + ' : ' + cnt[i] + '"></i>' : '').join('') + '</div>' +
      '<div class="legende">' + groupes.map((gp, i) => '<a href="' + lien('affaires', [], { s: gp[0], t: !t || t === 'tous' ? '' : t }) + '"><i style="background:' + gp[2] + '"></i>' + gp[1] + ' <b>' + cnt[i] + '</b></a>').join('') + '</div></div>';
  }
  function pointsAttention(affs, global) {
    const T = U.today(), ids = new Set(affs.map((a) => a.id)), pts = [];
    db.visites.filter((v) => ids.has(v.affaireId) && (v.statut === 'encours' || v.statut === 'planifiee') && v.date < T).forEach((v) => pts.push(['ko', 'Visite du ' + U.frDate(v.date, 'court') + ' non clôturée', aff(v.affaireId).residence + ', ' + nomU(v.techId), lien('affaire', [v.affaireId])]));
    db.versions.filter((v) => ids.has(v.affaireId) && v.statut === 'editee').forEach((v) => { const j = U.diffDays(U.dayOf(v.editeeLe), T); pts.push([j >= 1 ? 'att' : 'info', 'Étude ' + ind(v.indice) + ' à valider' + (j >= 1 ? ' depuis ' + U.plural(j, 'jour') : ''), aff(v.affaireId).residence + ', éditée par ' + nomU(v.editeeParId), lien('doc', [v.id])]); });
    affs.filter((a) => etat(a) === 'areprendre').forEach((a) => pts.push(['ko', 'Étude à reprendre', a.residence + ', ' + nomU(a.techId), lien('affaire', [a.id])]));
    if (!global) affs.filter((a) => etat(a) === 'aediter').forEach((a) => pts.push(['att', 'Étude à éditer', a.residence + ', visite faite', lien('saisie', [a.id])]));
    affs.filter((a) => a.ag && a.ag >= T && U.diffDays(T, a.ag) <= 30 && etat(a) !== 'envoyee').forEach((a) => pts.push(['att', 'Assemblée générale dans ' + U.plural(U.diffDays(T, a.ag), 'jour'), a.residence + ', étude pas encore envoyée', lien('affaire', [a.id])]));
    if (global) { const ap = affs.filter((a) => etat(a) === 'aplanifier').length; if (ap) pts.push(['info', U.plural(ap, 'affaire') + ' à planifier', 'Aucune visite programmée', lien('affaires', [], { s: 'aplanifier' })]); }
    const ordre = { ko: 0, att: 1, info: 2 };
    return pts.sort((x, y) => ordre[x[0]] - ordre[y[0]]);
  }
  function listeAlertes(pts) {
    return pts.length ? '<ul class="alertes">' + pts.map((p) => '<li><a href="' + esc(p[3]) + '" class="alerte a-' + p[0] + '"><b>' + esc(p[1]) + '</b><small>' + esc(p[2]) + '</small>' + I.suite + '</a></li>').join('') + '</ul>' : '<p class="small pad">Rien à signaler.</p>';
  }
  const itineraire = (a) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(a.adresse + ', ' + a.ville);

  /* =====================================================================
     ACCUEIL : ce que j'ai à faire maintenant
     ===================================================================== */
  function vAccueil() {
    const T = U.today(), now = new Date(), hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const global = can('piloter');
    const mesVis = db.visites.filter((v) => v.statut !== 'annulee' && (global || v.techId === me.id));
    const auj = mesVis.filter((v) => v.date === T);
    const affs = db.affaires.filter((a) => global || a.techId === me.id);
    const enCours = mesVis.find((v) => v.statut === 'encours');
    const prochaine = enCours || mesVis.filter((v) => v.statut === 'planifiee' && (v.date > T || (v.date === T && finHeure(v) >= hm))).sort(ordreVis)[0];
    const n = (f) => affs.filter((a) => f.indexOf(etat(a)) >= 0).length;
    const lundi = U.monday(T);
    const envSem = db.versions.filter((v) => v.envoyeeLe && U.dayOf(v.envoyeeLe) >= lundi && (global || (aff(v.affaireId) || {}).techId === me.id)).length;
    const semaine = (() => { const d = U.parse(T); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); const j1 = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d - j1) / 864e5 - 3 + ((j1.getDay() + 6) % 7)) / 7); })();
    const quand = (v) => (v.statut === 'encours' ? 'En cours depuis ' + U.hm(v.debut).replace(':', 'h') : (v.date === T ? 'Aujourd’hui à ' : U.frDate(v.date, 'jour').replace(/^./, (c) => c.toUpperCase()) + ' à ') + hh(v.heure));
    const plur = (k, sing, pl) => k + ' ' + (k > 1 ? pl : sing);

    /* Tuile : icône, titre, phrase ; lien, action ou import de fichier */
    const tuile = (o) => {
      const corps = '<span class="tuile-ic">' + o.ic + '</span><b>' + o.titre + '</b><small>' + o.desc + '</small>' + (o.n ? '<em class="tuile-n">' + o.n + '</em>' : '');
      if (o.fichier) return '<label class="tuile">' + corps + '<input type="file" accept="application/json,.json" data-act="importer" hidden></label>';
      if (o.act) return '<button type="button" class="tuile" ' + o.act + '>' + corps + '</button>';
      return '<a class="tuile" href="' + esc(o.href) + '"' + (o.externe ? ' target="_blank" rel="noopener"' : '') + '>' + corps + '</a>';
    };
    const groupe = (titre, ton, tuiles) => '<section class="groupe g-' + ton + '"><h2 class="groupe-titre">' + titre + '</h2><div class="tuiles">' + tuiles.map(tuile).join('') + '</div></section>';
    const big = (p) => svg(p, 30);
    const IC = {
      visite: big('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
      photo: big('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
      route: big('<path d="M3 11l18-8-8 18-2-8z"/>'),
      cr: big('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 10h7M8.5 14h7M8.5 18h4"/>'),
      editer: big('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
      reprendre: big('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>'),
      partage: big('<path d="M12 4v11M7 9l5-5 5 5"/><path d="M5 14v5h14v-5"/>'),
      envoyee: big('<path d="M3 11l18-8-6 18-3-7z"/><path d="M12 14l9-11"/>'),
      agenda: big('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
      affaires: big('<path d="M3 7h18v13H3z"/><path d="M8 7V4h8v3"/><path d="M3 12h18"/>'),
      pilotage: big('<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>'),
      profil: big('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
      planifier: big('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/>'),
      valider: big('<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>'),
      alerte: big('<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>'),
      nouvelle: big('<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M13 12v6M10 15h6"/>')
    };
    let groupes = '';
    if (!global) {
      const pa = prochaine ? aff(prochaine.affaireId) : null;
      const secPhoto = pa ? (pa.type === 'RAC' ? 'existant' : 'photos') : '';
      groupes += groupe('Sur le terrain', 'bleu', [
        pa ? { ic: IC.visite, titre: prochaine.statut === 'encours' ? 'Visite en cours' : 'Prochaine visite', desc: esc(pa.residence) + ', ' + esc(quand(prochaine)).toLowerCase(), href: lien('saisie', [pa.id]) }
          : { ic: IC.visite, titre: 'Prochaine visite', desc: 'Aucune visite à venir', href: lien('agenda') },
        { ic: IC.photo, titre: 'Photo chantier', desc: pa ? 'Prise et rangée dans ' + esc(pa.residence) : 'Ouvrez d’abord une visite', href: pa ? lien('saisie', [pa.id, secPhoto]) : lien('agenda') },
        { ic: IC.route, titre: 'Itinéraire', desc: pa ? esc(pa.adresse) + ', ' + esc(pa.ville.replace(/^\d{5}\s*/, '')) : 'Vers la prochaine visite', href: pa ? itineraire(pa) : lien('agenda'), externe: !!pa },
        enCours ? { ic: IC.cr, titre: 'Clôturer la visite', desc: 'Compte rendu signé à votre nom', act: 'data-act="cloturer" data-visite="' + esc(enCours.id) + '"' }
          : { ic: IC.cr, titre: 'Comptes rendus', desc: 'Vos visites réalisées', href: lien('etudes', [], { o: 'rapports', t: me.id }) }
      ]);
      groupes += groupe('Mes études', 'orange', [
        { ic: IC.editer, titre: 'À éditer', desc: n(['aediter']) ? plur(n(['aediter']), 'étude après visite', 'études après visite') : 'Rien en attente', n: n(['aediter']), href: lien('affaires', [], { s: 'etude' }) },
        { ic: IC.reprendre, titre: 'À reprendre', desc: n(['areprendre']) ? plur(n(['areprendre']), 'reprise demandée', 'reprises demandées') : 'Aucune reprise demandée', n: n(['areprendre']), href: lien('affaires', [], { s: 'etude' }) },
        { ic: IC.partage, titre: 'Importer une étude', desc: 'Reçue d’un autre appareil', fichier: true },
        { ic: IC.envoyee, titre: 'Envoyées', desc: plur(envSem, 'étude cette semaine', 'études cette semaine'), href: lien('etudes', [], { s: 'envoyee', t: me.id }) }
      ]);
      groupes += groupe('Mon activité', 'vert', [
        { ic: IC.agenda, titre: 'Mon agenda', desc: auj.length ? plur(auj.length, 'visite aujourd’hui', 'visites aujourd’hui') : 'Pas de visite aujourd’hui', href: lien('agenda') },
        { ic: IC.affaires, titre: 'Mes affaires', desc: plur(affs.filter((a) => etat(a) !== 'envoyee').length, 'affaire en cours', 'affaires en cours'), href: lien('affaires') },
        { ic: IC.pilotage, titre: 'Mon activité', desc: 'Délais, études du jour même', href: lien('pilotage') },
        { ic: IC.profil, titre: 'Mon profil', desc: 'Logos, sauvegarde, profil', href: lien('profil') }
      ]);
    } else {
      const retards = db.visites.filter((v) => (v.statut === 'encours' || v.statut === 'planifiee') && v.date < T).length;
      const aValider = db.versions.filter((v) => v.statut === 'editee').length, aEnvoyer = db.versions.filter((v) => v.statut === 'validee').length;
      groupes += groupe('Planification', 'bleu', [
        { ic: IC.planifier, titre: 'Planifier', desc: 'Une visite, date et technicien', act: 'data-act="planifier"' },
        { ic: IC.affaires, titre: 'À planifier', desc: n(['aplanifier']) ? plur(n(['aplanifier']), 'affaire sans visite', 'affaires sans visite') : 'Toutes les affaires ont une visite', n: n(['aplanifier']), href: lien('affaires', [], { s: 'aplanifier' }) },
        { ic: IC.alerte, titre: 'À clôturer', desc: retards ? plur(retards, 'visite passée non clôturée', 'visites passées non clôturées') : 'Aucune visite en retard', n: retards, href: lien('agenda', [], { m: 'jour' }) },
        { ic: IC.agenda, titre: 'Agenda équipe', desc: plur(auj.length, 'visite aujourd’hui', 'visites aujourd’hui'), href: lien('agenda') }
      ]);
      groupes += groupe('Validation des études', 'orange', [
        { ic: IC.valider, titre: 'À valider', desc: aValider ? plur(aValider, 'étude à valider', 'études à valider') : 'Rien à valider', n: aValider, href: lien('etudes', [], { s: 'editee' }) },
        { ic: IC.envoyee, titre: 'À envoyer', desc: aEnvoyer ? plur(aEnvoyer, 'étude validée', 'études validées') : 'Rien à envoyer', n: aEnvoyer, href: lien('etudes', [], { s: 'validee' }) },
        { ic: IC.nouvelle, titre: 'Nouvelle affaire', desc: 'REA, colonne ou raccordement', act: 'data-act="nouvelleAffaire"' },
        { ic: IC.partage, titre: 'Importer une étude', desc: 'Reçue d’un technicien', fichier: true }
      ]);
      groupes += groupe('Pilotage', 'vert', [
        { ic: IC.pilotage, titre: 'Pilotage', desc: plur(envSem, 'étude envoyée cette semaine', 'études envoyées cette semaine'), href: lien('pilotage') },
        { ic: IC.affaires, titre: 'Affaires', desc: plur(affs.filter((a) => etat(a) !== 'envoyee').length, 'affaire en cours', 'affaires en cours'), href: lien('affaires') },
        { ic: IC.cr, titre: 'Études et rapports', desc: 'Qui a fait quoi, et quand', href: lien('etudes') },
        { ic: IC.profil, titre: 'Mon profil', desc: 'Logos, sauvegarde, profil', href: lien('profil') }
      ]);
    }
    const pts = pointsAttention(affs, global);
    const jour = U.frDate(T, 'jour');
    let vuNouveau = false; try { vuNouveau = localStorage.getItem('jalon.nouveau.2.7') === '1'; } catch (e) { /* ignoré */ }
    const exRac = db.affaires.find((a) => a.type === 'RAC' && (global || a.techId === me.id)) || db.affaires.find((a) => a.type === 'RAC');
    const nouveau = vuNouveau ? '' : '<div class="nouveau"><a href="' + (exRac ? lien('saisie', [exRac.id, 'existant']) : lien('affaires', [], { y: 'RAC' })) + '"><b>Nouveau : étude raccordement</b><span>Ajoutez vos photos avec le trombone, écrivez et dessinez dessus (traits, ronds, carrés, câbles, coffrets), dessinez le synoptique : la sortie matériel SERVAL se remplit seule. Essayer</span></a>' +
      '<button type="button" class="nouveau-x" data-act="vuNouveau" aria-label="Masquer ce message">✕</button></div>';
    const guides = '<div class="guides"><button type="button" class="guide-btn" data-act="guide" data-g="presentation">' + svg('<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z" fill="currentColor"/>', 26) + '<span><b>Visite guidée</b><small>Présenter JALON en 2 minutes</small></span></button>' +
      '<button type="button" class="guide-btn" data-act="guide" data-g="technicien">' + svg('<path d="M4 19.5V6a2 2 0 0 1 2-2h12v14H6a2 2 0 0 0-2 2z"/><path d="M8 8h6M8 11h6"/>', 26) + '<span><b>Ma première étude</b><small>Guide pas à pas pour le technicien</small></span></button></div>';
    return '<div class="page accueil">' + nouveau +
      '<div class="accueil-tete"><div><h1>' + (now.getHours() < 18 ? 'Bonjour' : 'Bonsoir') + ' ' + esc(me.prenom) + '</h1><p class="sous">' + esc(jour.charAt(0).toUpperCase() + jour.slice(1)) + ', semaine ' + semaine + '</p></div>' +
      '<a class="btn secondaire petit" href="' + lien('profil') + '">Changer</a></div>' +
      guides + groupes +
      (pts.length ? '<section class="groupe g-rouge"><h2 class="groupe-titre">À faire maintenant</h2><div class="panneau">' + listeAlertes(pts.slice(0, 5)) + (pts.length > 5 ? '<a class="voir-tout" href="' + lien('pilotage') + '">Voir les ' + pts.length + ' points</a>' : '') + '</div></section>' : '') +
      '</div>';
  }
  /* Rangée compacte façon planning : bloc horaire à gauche */
  function rangVisite(v, avecTech) {
    const a = aff(v.affaireId), u = user(v.techId), st = visEtat(v);
    const cible = canSaisir(a) && v.statut !== 'realisee' ? lien('saisie', [a.id]) : lien('affaire', [a.id]);
    return '<a class="rang-vis s-' + st[1] + '" href="' + esc(cible) + '" style="--c:' + coul(u && u.couleur) + '"><span class="bloc-h"><b>' + hh(v.heure) + '</b><small>' + hh(finHeure(v)) + '</small></span>' +
      '<span class="rang-vis-t"><b>' + esc(a.residence) + '</b><small>' + esc(a.ville.replace(/^\d+\s/, '')) + ', ' + esc(modele(a).court) + (avecTech && u ? ', ' + esc(u.prenom) : '') + '</small></span>' + tag(st[0], st[1]) + '</a>';
  }

  /* =====================================================================
     AGENDA
     ===================================================================== */
  function vAgenda(r) {
    if (!mqDesk.matches) return vAgendaMobile(r);
    const q = r.q;
    const d = q.get('d') || U.today();
    const t = q.get('t') || (estTech() ? me.id : 'tous');
    const m = q.get('m') || (mqDesk.matches ? 'semaine' : 'jour');
    const nav = (o) => lien('agenda', [], Object.assign({ d: d, t: t, m: m }, o));
    const lundi = U.monday(d);
    const pas = m === 'jour' ? 1 : 7;
    let prev = U.addDays(d, -pas), next = U.addDays(d, pas);
    if (m === 'jour') { if (U.parse(prev).getDay() === 0) prev = U.addDays(prev, -2); if (U.parse(next).getDay() === 6) next = U.addDays(next, 2); }
    const filtre = (v) => v.statut !== 'annulee' && (t === 'tous' || v.techId === t);
    const sous = m === 'jour' ? U.frDate(d, 'long').replace(/^./, (c) => c.toUpperCase()) : 'Semaine du ' + U.frDate(lundi, 'court') + ' au ' + U.frDate(U.addDays(lundi, 4), 'court');
    const actions = can('planifier') ? btn('Planifier une visite', 'data-act="planifier" data-date="' + esc((d < U.today() ? U.today() : d)) + '"' + (t !== 'tous' ? ' data-tech="' + esc(t) + '"' : ''), 'primaire', I.plus) : '';

    const outils = '<div class="barre-outils">' +
      '<div class="groupe-nav"><a class="btn icone" href="' + esc(nav({ d: prev })) + '" aria-label="' + (m === 'jour' ? 'Jour' : 'Semaine') + ' précédent' + (m === 'jour' ? '' : 'e') + '">' + I.retour + '</a>' +
      '<a class="btn secondaire" href="' + esc(nav({ d: U.today() })) + '">Aujourd’hui</a>' +
      '<a class="btn icone" href="' + esc(nav({ d: next })) + '" aria-label="' + (m === 'jour' ? 'Jour' : 'Semaine') + ' suivant' + (m === 'jour' ? '' : 'e') + '">' + I.suite + '</a>' +
      '<label class="choix-date"><span class="vh">Aller à la date</span><input type="date" value="' + esc(d) + '" data-nav="d"></label></div>' +
      '<div class="seg" role="group" aria-label="Affichage"><a href="' + nav({ m: 'jour' }) + '"' + (m === 'jour' ? ' aria-current="true"' : '') + '>Jour</a><a href="' + nav({ m: 'semaine' }) + '"' + (m === 'semaine' ? ' aria-current="true"' : '') + '>Semaine</a></div>' +
      '<label class="choix-tech"><span class="vh">Technicien</span><select data-nav="t"><option value="tous"' + (t === 'tous' ? ' selected' : '') + '>Tous les techniciens</option>' +
      techs().map((u) => '<option value="' + esc(u.id) + '"' + (t === u.id ? ' selected' : '') + '>' + esc(u.prenom + ' ' + u.nom) + (me.id === u.id ? ' (moi)' : '') + '</option>').join('') + '</select></label></div>';

    let corps;
    if (m === 'jour') {
      const vs = db.visites.filter((v) => v.date === d && filtre(v)).sort(ordreVis);
      if (!vs.length) corps = '<div class="vide"><p>Aucune visite le ' + U.frDate(d, 'jour') + (t !== 'tous' ? ' pour ' + esc(nomU(t)) : '') + '.</p>' + actions + '</div>';
      else if (t === 'tous') {
        corps = '<div class="colonnes-tech">' + techs().map((u) => {
          const l = vs.filter((v) => v.techId === u.id);
          return '<section class="col-tech"><h2 class="col-tech-tete">' + avatar(u) + '<span>' + esc(u.prenom + ' ' + u.nom) + '</span><small>' + U.plural(l.length, 'visite') + '</small></h2>' +
            (l.length ? l.map((v) => creneau(v, false)).join('') : '<p class="small vide-col">Pas de visite</p>') + '</section>';
        }).join('') + '</div>';
      } else corps = '<div class="liste-creneaux">' + vs.map((v) => creneau(v, false)).join('') + '</div>';
    } else {
      const jours = [0, 1, 2, 3, 4].map((i) => U.addDays(lundi, i));
      [5, 6].forEach((i) => { const j = U.addDays(lundi, i); if (db.visites.some((v) => v.date === j && filtre(v))) jours.push(j); });
      const lignes = t === 'tous' ? techs() : [user(t)];
      const T = U.today();
      corps = '<div class="semaine" style="--jours:' + jours.length + '">' +
        '<div class="sem-coin"></div>' + jours.map((j) => '<a class="sem-jour' + (j === T ? ' auj' : '') + '" href="' + nav({ d: j, m: 'jour' }) + '"><b>' + U.parse(j).toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '') + '</b><span>' + U.parse(j).getDate() + '</span></a>').join('') +
        lignes.map((u) => '<div class="sem-tech">' + avatar(u) + '<span>' + esc(u.prenom) + '</span></div>' + jours.map((j) => {
          const l = db.visites.filter((v) => v.date === j && v.techId === u.id && v.statut !== 'annulee').sort(ordreVis);
          return '<div class="sem-case' + (j === T ? ' auj' : '') + '" data-jour="' + U.frDate(j, 'jc') + '">' + l.map((v) => creneau(v, true)).join('') +
            (can('planifier') ? '<button type="button" class="ajout-case" data-act="planifier" data-date="' + esc(j) + '" data-tech="' + esc(u.id) + '" aria-label="Planifier une visite le ' + U.frDate(j, 'jour') + ' pour ' + esc(u.prenom) + '">' + I.plus + '</button>' : '') + '</div>';
        }).join('')).join('') + '</div>';
    }

    let bas = '';
    if (can('planifier')) {
      const ap = db.affaires.filter((a) => etat(a) === 'aplanifier');
      if (ap.length) bas += '<h2 class="sous-titre">Affaires à planifier <span class="compte">' + ap.length + '</span></h2><div class="liste">' + ap.map((a) =>
        '<div class="rang"><div class="rang-txt"><b>' + esc(a.residence) + '</b><small>' + esc(a.ref) + ', ' + esc(a.ville) + ', ' + modele(a).court + '</small></div>' +
        btn('Planifier', 'data-act="planifier" data-affaire="' + esc(a.id) + '"', 'secondaire petit') + '</div>').join('') + '</div>';
    }
    const retards = db.visites.filter((v) => (v.statut === 'encours' || v.statut === 'planifiee') && v.date < U.today() && (t === 'tous' || v.techId === t));
    if (retards.length) bas = '<h2 class="sous-titre">Visites à clôturer <span class="compte ko">' + retards.length + '</span></h2><div class="liste">' + retards.map((v) => creneau(v, false, true)).join('') + '</div>' + bas;

    return '<div class="page">' + tete('Agenda', sous, actions) + outils + corps + bas + '</div>';
  }


  /* Agenda sur téléphone : bandeau de la semaine, filtres en une ligne, liste du jour */
  function vAgendaMobile(r) {
    const q = r.q, T = U.today();
    const d = q.get('d') || T;
    const t = q.get('t') || (estTech() ? me.id : 'tous');
    const m = q.get('m') === 'semaine' ? 'semaine' : 'jour';
    const nav = (o) => lien('agenda', [], Object.assign({ d: d, t: t, m: m }, o));
    const filtre = (v) => v.statut !== 'annulee' && (t === 'tous' || v.techId === t);
    const lundi = U.monday(d);
    const jours = [0, 1, 2, 3, 4, 5, 6].map((i) => U.addDays(lundi, i)).filter((j, i) => i < 5 || db.visites.some((v) => v.date === j && filtre(v)));
    const strip = '<div class="sem-bande"><a class="sem-fl" href="' + esc(nav({ d: U.addDays(lundi, -7) })) + '" aria-label="Semaine précédente">' + I.retour + '</a>' +
      jours.map((j) => { const n = db.visites.filter((v) => v.date === j && filtre(v)).length, D = U.parse(j);
        return '<a class="sem-j' + (j === d && m === 'jour' ? ' on' : '') + (j === T ? ' auj' : '') + '" href="' + nav({ d: j, m: 'jour' }) + '"' + (j === d && m === 'jour' ? ' aria-current="date"' : '') + ' aria-label="' + U.frDate(j, 'jour') + ', ' + U.plural(n, 'visite') + '"><small>' + D.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '') + '</small><b>' + D.getDate() + '</b><i>' + (n ? '<em></em>'.repeat(Math.min(n, 3)) : '') + '</i></a>'; }).join('') +
      '<a class="sem-fl" href="' + esc(nav({ d: U.addDays(lundi, 7) })) + '" aria-label="Semaine suivante">' + I.suite + '</a></div>';
    const chips = '<div class="puces defile" role="group" aria-label="Technicien">' +
      (estTech() ? [[me.id, 'Mes visites'], ['tous', 'Toute l’équipe']] : [['tous', 'Toute l’équipe']].concat(techs().map((u) => [u.id, u.prenom]))).map((c) =>
        '<a class="puce" href="' + esc(nav({ t: c[0] })) + '"' + (t === c[0] ? ' aria-current="true"' : '') + '>' + esc(c[1]) + '</a>').join('') + '</div>';
    const seg = '<div class="seg petit" role="group" aria-label="Affichage"><a href="' + nav({ m: 'jour' }) + '"' + (m === 'jour' ? ' aria-current="true"' : '') + '>Jour</a><a href="' + nav({ m: 'semaine' }) + '"' + (m === 'semaine' ? ' aria-current="true"' : '') + '>Semaine</a></div>';
    const libJour = (j) => j === T ? 'Aujourd’hui' : j === U.addDays(T, 1) ? 'Demain' : j === U.addDays(T, -1) ? 'Hier' : U.frDate(j, 'jour').replace(/^./, (c) => c.toUpperCase());
    let corps = '';
    if (m === 'jour') {
      const vs = db.visites.filter((v) => v.date === d && filtre(v)).sort(ordreVis);
      corps = '<div class="ligne"><h2 class="sous-titre">' + libJour(d) + '</h2><span class="small">' + U.plural(vs.length, 'visite') + '</span></div>' +
        (vs.length ? '<div class="liste-creneaux">' + vs.map((v) => creneau(v, false)).join('') + '</div>' : '<div class="vide"><p>Aucune visite ce jour-là.</p></div>');
    } else {
      jours.forEach((j) => {
        const vs = db.visites.filter((v) => v.date === j && filtre(v)).sort(ordreVis);
        if (!vs.length) return;
        corps += '<h2 class="sous-titre jour-titre' + (j === T ? ' auj' : '') + '">' + libJour(j) + ' <span class="compte">' + vs.length + '</span></h2><div class="liste-creneaux">' + vs.map((v) => creneau(v, false)).join('') + '</div>';
      });
      if (!corps) corps = '<div class="vide"><p>Aucune visite cette semaine.</p></div>';
    }
    let bas = '';
    const retards = db.visites.filter((v) => (v.statut === 'encours' || v.statut === 'planifiee') && v.date < T && (t === 'tous' || v.techId === t));
    if (retards.length) bas += '<h2 class="sous-titre">Visites à clôturer <span class="compte ko">' + retards.length + '</span></h2><div class="liste">' + retards.map((v) => creneau(v, false, true)).join('') + '</div>';
    if (can('planifier')) {
      const ap = db.affaires.filter((a) => etat(a) === 'aplanifier');
      if (ap.length) bas += '<h2 class="sous-titre">Affaires à planifier <span class="compte">' + ap.length + '</span></h2><div class="liste">' + ap.map((a) =>
        '<div class="rang"><div class="rang-txt"><b>' + esc(a.residence) + '</b><small>' + esc(a.ref) + ', ' + esc(a.ville) + '</small></div>' + btn('Planifier', 'data-act="planifier" data-affaire="' + esc(a.id) + '"', 'secondaire petit') + '</div>').join('') + '</div>';
    }
    const fab = can('planifier') ? '<button type="button" class="fab" data-act="planifier" data-date="' + esc((d < T ? T : d)) + '"' + (t !== 'tous' ? ' data-tech="' + esc(t) + '"' : '') + '>' + I.plus + '<span>Planifier</span></button>' : '';
    return '<div class="page agenda-m"><div class="page-tete"><div class="page-titre"><div><h1>Agenda</h1><p class="sous">' + (m === 'jour' ? U.frDate(d, 'long').replace(/^./, (c) => c.toUpperCase()) : 'Semaine du ' + U.frDate(lundi, 'court') + ' au ' + U.frDate(U.addDays(lundi, 6), 'court')) + '</p></div>' + seg + '</div></div>' +
      strip + chips + corps + bas + fab + '</div>';
  }

  /* Cartes pour téléphone */
  function carteAffaire(a) {
    const u = user(a.techId), p = prochaine(a), e = ETATS[etat(a)];
    return '<a class="carte" href="' + lien('affaire', [a.id]) + '"><div class="carte-h"><div class="carte-t"><small>' + esc(a.ref) + ', ' + esc(modele(a).court) + '</small><b>' + esc(a.residence) + '</b><small>' + esc(a.ville) + '</small></div>' + tag(e.lib, e.ton) + '</div>' +
      fil(a) + '<div class="carte-b"><span>' + esc(p.txt) + '</span>' + (u ? '<span class="carte-u">' + avatar(u, 'mini') + esc(u.prenom) + '</span>' : '<span>Non affectée</span>') + '</div></a>';
  }
  function carteEtude(v) {
    const a = aff(v.affaireId), st = VSTAT[v.statut];
    const suite = v.envoyeeLe ? 'Envoyée le ' + U.frDate(U.dayOf(v.envoyeeLe), 'court') + ' par ' + nomU(v.envoyeeParId) : v.valideeLe ? 'Validée par ' + nomU(v.valideeParId) : 'Éditée le ' + U.frStamp(v.editeeLe);
    return '<a class="carte" href="' + lien('doc', [v.id]) + '"><div class="carte-h"><div class="carte-t"><small>' + esc(a.ref) + ', ' + esc(modele(a).nom) + '</small><b>' + esc(a.residence) + '</b></div><span class="carte-ind">' + ind(v.indice) + '</span></div>' +
      '<div class="carte-b"><span class="carte-u">' + avatar(user(v.editeeParId), 'mini') + esc(suite) + '</span>' + tag(st[0], st[1]) + '</div></a>';
  }
  function carteRapport(v) {
    const a = aff(v.affaireId), last = derniere(a.id);
    return '<a class="carte" href="' + lien('rapport', [v.id]) + '"><div class="carte-h"><div class="carte-t"><small>Compte rendu, ' + U.frDate(v.date, 'jour') + '</small><b>' + esc(a.residence) + '</b><small>' + U.hm(v.debut).replace(':', 'h') + ' à ' + U.hm(v.fin).replace(':', 'h') + (v.cr && v.cr.reserves ? ', avec réserves' : '') + '</small></div>' +
      (last ? tag(ind(last.indice) + ' ' + VSTAT[last.statut][0].toLowerCase(), VSTAT[last.statut][1]) : tag('À éditer', 'att')) + '</div>' +
      '<div class="carte-b"><span class="carte-u">' + avatar(user(v.realiseeParId), 'mini') + esc(nomU(v.realiseeParId)) + '</span></div></a>';
  }

  function creneau(v, compact, avecDate) {
    const a = aff(v.affaireId), u = user(v.techId), st = visEtat(v);
    const cible = canSaisir(a) && v.statut !== 'realisee' ? lien('saisie', [a.id]) : lien('affaire', [a.id]);
    if (compact) {
      return '<a class="bloc-vis s-' + st[1] + '" href="' + esc(cible) + '" style="--c:' + coul(u && u.couleur) + '"><b>' + hh(v.heure) + '</b><span>' + esc(a.residence) + '</span><small>' + esc(a.ville.replace(/^\d+\s/, '')) + ', ' + modele(a).court + '</small>' +
        (st[1] !== 'neutre' ? '<em class="t-' + st[1] + '">' + st[0] + '</em>' : '') + '</a>';
    }
    return '<a class="creneau s-' + st[1] + '" href="' + esc(cible) + '" style="--c:' + coul(u && u.couleur) + '">' +
      '<div class="creneau-h"><b>' + hh(v.heure) + '</b><span>' + hh(finHeure(v)) + '</span>' + (avecDate ? '<small>' + U.frDate(v.date, 'court') + '</small>' : '') + '</div>' +
      '<div class="creneau-c"><div class="ligne"><strong>' + esc(a.residence) + '</strong>' + tag(st[0], st[1]) + '</div>' +
      '<p class="small">' + I.lieu + ' ' + esc(a.adresse) + ', ' + esc(a.ville) + '</p>' +
      '<p class="meta"><span>' + esc(modele(a).nom) + '</span><span>' + esc(a.ref) + '</span><span>' + esc(modele(a).taille(a)) + '</span>' + (u ? '<span>' + avatar(u, 'mini') + esc(u.prenom + ' ' + u.nom) + '</span>' : '') + '</p></div>' +
      '<span class="creneau-go">' + I.suite + '</span></a>';
  }

  /* =====================================================================
     AFFAIRES
     ===================================================================== */
  const FILTRES = [
    ['', 'Toutes', null], ['aplanifier', 'À planifier', ['aplanifier']], ['visite', 'Visites', ['planifiee', 'encours', 'retard']],
    ['etude', 'Études à éditer', ['aediter', 'areprendre']], ['validation', 'En validation', ['avalider', 'validee']], ['envoyee', 'Envoyées', ['envoyee']]
  ];
  const URGENCE = ['retard', 'areprendre', 'avalider', 'aediter', 'encours', 'validee', 'planifiee', 'aplanifier', 'envoyee'];
  let rechAffaires = '';

  function affairesFiltrees(q) {
    const s = q.get('s') || '', y = q.get('y') || '', t = q.get('t') || (estTech() ? me.id : '');
    const f = FILTRES.find((x) => x[0] === s);
    const txt = rechAffaires.trim().toLowerCase();
    return db.affaires.filter((a) => {
      const e = etat(a);
      if (f && f[2] && f[2].indexOf(e) < 0) return false;
      if (y && a.type !== y) return false;
      if (t && t !== 'tous' && a.techId !== t) return false;
      if (txt && (a.ref + ' ' + a.residence + ' ' + a.ville + ' ' + a.adresse + ' ' + a.client + ' ' + nomU(a.techId) + ' ' + ETATS[e].lib).toLowerCase().indexOf(txt) < 0) return false;
      return true;
    }).sort((x, y2) => {
      const ex = etat(x), ey = etat(y2);
      const d = URGENCE.indexOf(ex) - URGENCE.indexOf(ey);
      if (d) return d;
      const px = prochaine(x), py = prochaine(y2);
      return ex === 'envoyee' ? (px.tri < py.tri ? 1 : -1) : (px.tri < py.tri ? -1 : 1);
    });
  }
  function prochaine(a) {
    const vs = visitesDe(a.id), e = etat(a), last = derniere(a.id);
    const vp = vs.find((v) => v.statut !== 'realisee');
    if (e === 'envoyee') return { txt: 'Envoyée le ' + U.frDate(U.dayOf(last.envoyeeLe), 'court'), tri: last.envoyeeLe };
    if (vp) return { txt: 'Visite le ' + U.frDate(vp.date, 'court') + ' à ' + hh(vp.heure), tri: vp.date + vp.heure };
    if (last) return { txt: ind(last.indice) + ' éditée le ' + U.frDate(U.dayOf(last.editeeLe), 'court'), tri: last.editeeLe };
    const vr = vs.slice(-1)[0];
    if (vr) return { txt: 'Visitée le ' + U.frDate(vr.date, 'court'), tri: vr.date };
    return { txt: a.ag ? 'AG le ' + U.frDate(a.ag, 'court') : 'Sans date', tri: a.ag || '9999' };
  }

  function lignesAffaires(list) {
    if (!list.length) return '<div class="vide"><p>Aucune affaire ne correspond à ces filtres.</p></div>';
    if (!mqDesk.matches) return '<p class="small compte-liste">' + U.plural(list.length, 'affaire') + '</p><div class="cartes">' + list.map(carteAffaire).join('') + '</div>';
    return '<table class="tableau affaires"><thead><tr><th>Affaire</th><th>Type</th><th>Technicien</th><th>Prochaine échéance</th><th>Avancement</th><th>Statut</th></tr></thead><tbody>' +
      list.map((a) => {
        const u = user(a.techId), p = prochaine(a);
        return '<tr data-go="' + lien('affaire', [a.id]) + '"><td class="c-aff"><a href="' + lien('affaire', [a.id]) + '"><b>' + esc(a.residence) + '</b></a><small>' + esc(a.ref) + ', ' + esc(a.ville) + '</small></td>' +
          '<td class="c-type">' + modele(a).court + '<small>' + esc(modele(a).taille(a)) + '</small></td>' +
          '<td class="c-tech">' + (u ? avatar(u, 'mini') + '<span>' + esc(u.prenom + ' ' + u.nom) + '</span>' : '<span class="small">Non affectée</span>') + '</td>' +
          '<td class="c-ech">' + esc(p.txt) + '</td><td class="c-fil">' + fil(a) + '</td><td class="c-stat">' + tagEtat(a) + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  function vAffaires(r) {
    const q = r.q;
    const s = q.get('s') || '', y = q.get('y') || '', t = q.get('t') || (estTech() ? me.id : '');
    const nav = (o) => lien('affaires', [], Object.assign({ s: s, y: y, t: t }, o));
    const list = affairesFiltrees(q);
    const base = db.affaires.filter((a) => (!y || a.type === y) && (!t || t === 'tous' || a.techId === t));
    const compte = (f) => (f[2] ? base.filter((a) => f[2].indexOf(etat(a)) >= 0).length : base.length);
    const importer = '<label class="btn ' + (mqDesk.matches ? 'secondaire' : 'discret petit') + '">' + I.telecharger + '<span>Importer une étude</span><input type="file" accept="application/json,.json" data-act="importer" hidden></label>';
    const actions = mqDesk.matches ? importer + (can('creer') ? btn('Nouvelle affaire', 'data-act="nouvelleAffaire"', 'primaire', I.plus) : '') : '';
    const mob = mqDesk.matches ? '' : '<div class="ligne">' + importer + '</div>' + (can('creer') ? '<button type="button" class="fab" data-act="nouvelleAffaire">' + I.plus + '<span>Nouvelle affaire</span></button>' : '');
    return '<div class="page">' + tete('Affaires', U.plural(db.affaires.length, 'affaire') + ' suivies, de la planification à l’envoi de l’étude', actions) +
      '<div class="barre-outils">' +
      '<label class="recherche"><span class="vh">Rechercher une affaire</span><input id="rech-affaires" type="search" placeholder="Rechercher une résidence, une ville, une référence…" value="' + esc(rechAffaires) + '" data-filtre="affaires" autocomplete="off"></label>' +
      '<label><span class="vh">Type d’étude</span><select data-nav="y"><option value="">Tous les types</option><option value="REA"' + (y === 'REA' ? ' selected' : '') + '>Études REA</option><option value="COL"' + (y === 'COL' ? ' selected' : '') + '>Études colonne</option><option value="RAC"' + (y === 'RAC' ? ' selected' : '') + '>Études raccordement</option></select></label>' +
      '<label><span class="vh">Technicien</span><select data-nav="t"><option value="tous">Tous les techniciens</option>' + techs().map((u) => '<option value="' + esc(u.id) + '"' + (t === u.id ? ' selected' : '') + '>' + esc(u.prenom + ' ' + u.nom) + (u.id === me.id ? ' (moi)' : '') + '</option>').join('') + '</select></label></div>' +
      '<div class="puces defile" role="group" aria-label="Filtrer par étape">' + FILTRES.map((f) => '<a class="puce" href="' + esc(nav({ s: f[0] })) + '"' + (s === f[0] ? ' aria-current="true"' : '') + '>' + f[1] + ' <span>' + compte(f) + '</span></a>').join('') + '</div>' +
      mob + '<div id="liste-affaires">' + lignesAffaires(list) + '</div></div>';
  }

  /* ---------- Fiche affaire ---------- */
  function vAffaire(r) {
    const a = aff(r.args[0]);
    if (!a) return introuvable('Cette affaire n’existe pas ou a été supprimée.');
    const e = etat(a), m = modele(a), u = user(a.techId);
    const vs = visitesDe(a.id), vers = versionsDe(a.id), last = vers.slice(-1)[0];
    let actions = '';
    if (canSaisir(a) && e !== 'envoyee') actions += btnLien(e === 'aediter' || e === 'areprendre' ? 'Éditer l’étude' : 'Ouvrir la saisie', lien('saisie', [a.id]), 'primaire');
    if (can('planifier') && ['aplanifier', 'retard', 'areprendre'].indexOf(e) >= 0) actions += btn(e === 'aplanifier' ? 'Planifier une visite' : 'Planifier une nouvelle visite', 'data-act="planifier" data-affaire="' + esc(a.id) + '"', e === 'aplanifier' ? 'primaire' : 'secondaire', I.plus);
    if (last) actions += btnLien('Voir l’étude ' + ind(last.indice), lien('doc', [last.id]), 'secondaire');
    actions += '<a class="btn secondaire" href="' + esc(itineraire(a)) + '" target="_blank" rel="noopener">' + I.itineraire + '<span>Itinéraire</span></a>';
    actions += btn('Partager l’étude', 'data-act="partager" data-affaire="' + esc(a.id) + '"', 'secondaire', I.televerser);
    const sous = '<span>' + esc(a.ref) + '</span><span>' + esc(a.adresse) + ', ' + esc(a.ville) + '</span>';

    const infos = '<section class="panneau"><h2 class="panneau-titre">Informations</h2><dl class="infos">' +
      '<div><dt>Type d’étude</dt><dd>' + esc(m.long) + '</dd></div><div><dt>Client</dt><dd>' + esc(a.client || '—') + '</dd></div>' +
      '<div><dt>Taille</dt><dd>' + esc(m.taille(a)) + '</dd></div>' +
      (a.type === 'REA' ? '<div><dt>Assemblée générale</dt><dd>' + U.frDate(a.ag) + (a.ag && a.ag >= U.today() ? ' <small>(dans ' + U.plural(U.diffDays(U.today(), a.ag), 'jour') + ')</small>' : '') + '</dd></div><div><dt>Préfinancement</dt><dd>' + (a.prefi ? 'Oui' : 'Non') + '</dd></div>' : '') +
      '<div><dt>Chargé d’affaires</dt><dd>' + esc(nomU(a.chargeId)) + '</dd></div><div><dt>Technicien</dt><dd>' + (u ? avatar(u, 'mini') + esc(u.prenom + ' ' + u.nom) : 'Non affecté') + '</dd></div>' +
      '<div><dt>Créée</dt><dd>' + U.frStamp(a.creeLe) + ' par ' + esc(nomU(a.creeParId)) + '</dd></div></dl></section>';

    const visites = '<section class="panneau"><h2 class="panneau-titre">Visites <span class="compte">' + vs.length + '</span></h2>' +
      (vs.length ? '<ul class="liste-simple">' + vs.slice().reverse().map((v) => {
        const st = visEtat(v);
        let act = '';
        if (v.statut === 'realisee') act = btnLien('Compte rendu', lien('rapport', [v.id]), 'discret petit');
        else if (can('planifier')) act = btn('Replanifier', 'data-act="planifier" data-visite="' + esc(v.id) + '"', 'discret petit') + btn('Annuler', 'data-act="annulerVisite" data-visite="' + esc(v.id) + '"', 'discret petit danger');
        return '<li><div class="rang-txt"><b>' + U.frDate(v.date, 'jour') + ' à ' + hh(v.heure) + '</b><small>' +
          (v.statut === 'realisee' ? 'Réalisée par ' + esc(nomU(v.realiseeParId)) + ', de ' + U.hm(v.debut).replace(':', 'h') + ' à ' + U.hm(v.fin).replace(':', 'h')
            : v.statut === 'encours' ? 'Démarrée à ' + U.hm(v.debut).replace(':', 'h') + ' par ' + esc(nomU(v.debutParId))
              : 'Avec ' + esc(nomU(v.techId)) + ', planifiée par ' + esc(nomU(v.planifieParId))) + '</small></div>' + tag(st[0], st[1]) + '<div class="rang-act">' + act + '</div></li>';
      }).join('') + '</ul>' : '<p class="small pad">Aucune visite pour le moment.</p>') + '</section>';

    const etudes = '<section class="panneau"><h2 class="panneau-titre">Études éditées <span class="compte">' + vers.length + '</span></h2>' +
      (vers.length ? '<ul class="liste-simple">' + vers.slice().reverse().map((v) => {
        const st = VSTAT[v.statut];
        return '<li><a class="rang-txt" href="' + lien('doc', [v.id]) + '"><b>Étude ' + ind(v.indice) + '</b><small>Éditée le ' + U.frStamp(v.editeeLe) + ' par ' + esc(nomU(v.editeeParId)) +
          (v.envoyeeLe ? ', envoyée le ' + U.frDate(U.dayOf(v.envoyeeLe), 'court') + ' par ' + esc(nomU(v.envoyeeParId)) : v.valideeLe ? ', validée par ' + esc(nomU(v.valideeParId)) : '') + '</small></a>' + tag(st[0], st[1]) + '</li>';
      }).join('') + '</ul>' : '<p class="small pad">Aucune étude éditée.</p>') + '</section>';

    const hist = db.journal.filter((j) => j.affaireId === a.id).slice().reverse();
    const historique = '<section class="panneau"><h2 class="panneau-titre">Qui a fait quoi</h2><ol class="historique">' + hist.slice(0, 14).map((j) => {
      const ju = user(j.userId);
      return '<li>' + avatar(ju, 'mini') + '<div><b>' + esc(j.txt) + '</b><small>' + esc(nomU(j.userId)) + ', ' + U.frStamp(j.at) + '</small></div></li>';
    }).join('') + '</ol>' + (hist.length > 14 ? '<p class="small pad">' + (hist.length - 14) + ' événements plus anciens.</p>' : '') + '</section>';

    return '<div class="page">' + tete(esc(a.residence) + ' ' + tagEtat(a), sous, actions, ['#/affaires', 'Affaires']) +
      '<section class="panneau fil-panneau">' + fil(a, true) + '</section>' +
      '<div class="grille-2"><div class="pile">' + infos + visites + '</div><div class="pile">' + etudes + historique + '</div></div></div>';
  }

  function introuvable(txt) { return '<div class="page">' + tete('Page introuvable', esc(txt), btnLien('Retour à l’agenda', '#/agenda', 'secondaire')) + '</div>'; }

  /* =====================================================================
     SAISIE DE L'ÉTUDE SUR SITE
     ===================================================================== */
  let saisieCtx = null;

  function getP(ctx, path) { return path.split('.').reduce((o, k) => (o == null ? o : o[k]), ctx); }
  function setP(ctx, path, v) { const k = path.split('.'); let o = ctx; for (let i = 0; i < k.length - 1; i++) o = o[k[i]]; o[k[k.length - 1]] = v; }
  const fid = (path) => 'f-' + path.replace(/\./g, '-');

  function champs(ctx, ro) {
    const dis = ro ? ' disabled' : '';
    return {
      stepper(path, label) {
        const v = getP(ctx, path);
        return '<div class="champ-ligne"><span>' + esc(label) + '</span><div class="compteur"><button type="button" aria-label="Retirer un, ' + esc(label) + '" data-act="step" data-path="' + esc(path) + '" data-d="-1"' + dis + '>−</button>' +
          '<input class="saisie num" id="' + esc(fid(path)) + '" type="number" inputmode="numeric" min="0" step="1" value="' + esc(v) + '" data-bind="' + esc(path) + '" data-type="num" aria-label="' + esc(label) + '"' + dis + '>' +
          '<button type="button" aria-label="Ajouter un, ' + esc(label) + '" data-act="step" data-path="' + esc(path) + '" data-d="1"' + dis + '>+</button></div></div>';
      },
      num(path, label, step, unit) {
        return '<label class="champ-ligne" for="' + esc(fid(path)) + '"><span>' + esc(label) + '</span><span class="avec-unite"><input class="saisie num" id="' + esc(fid(path)) + '" type="number" inputmode="decimal" min="0" step="' + esc((step || 1)) + '" value="' + esc(getP(ctx, path)) + '" data-bind="' + esc(path) + '" data-type="num"' + dis + '>' + (unit ? '<span>' + unit + '</span>' : '') + '</span></label>';
      },
      text(path, label, type) {
        return '<label class="champ" for="' + esc(fid(path)) + '"><span>' + esc(label) + '</span><input class="saisie" id="' + esc(fid(path)) + '" type="' + (type || 'text') + '" value="' + esc(getP(ctx, path)) + '" data-bind="' + esc(path) + '"' + dis + '></label>';
      },
      area(path, label, ph) {
        return '<label class="champ" for="' + esc(fid(path)) + '"><span>' + esc(label) + '</span><textarea class="saisie" id="' + esc(fid(path)) + '" rows="3" placeholder="' + esc(ph || '') + '" data-bind="' + esc(path) + '"' + dis + '>' + esc(getP(ctx, path)) + '</textarea></label>';
      },
      select(path, label, opts, numeric) {
        const v = String(getP(ctx, path));
        return '<label class="champ-ligne" for="' + esc(fid(path)) + '"><span>' + esc(label) + '</span><select class="saisie" id="' + esc(fid(path)) + '" data-bind="' + esc(path) + '"' + (numeric ? ' data-type="num"' : '') + dis + '>' +
          opts.map((o) => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></label>';
      },
      toggle(path, label) {
        return '<label class="case" for="' + esc(fid(path)) + '"><input type="checkbox" id="' + esc(fid(path)) + '" data-bind="' + esc(path) + '" data-type="bool"' + (getP(ctx, path) ? ' checked' : '') + dis + '><span>' + esc(label) + '</span></label>';
      },
      seg(path, opts) {
        const v = getP(ctx, path);
        return '<div class="seg plein" role="group">' + opts.map((o) => '<button type="button" data-act="set" data-path="' + esc(path) + '" data-v="' + esc(o[0]) + '" aria-pressed="' + esc((v === o[0])) + '"' + dis + '>' + esc(o[1]) + '</button>').join('') + '</div>';
      },
      calc(label, value, err) { return '<div class="calcul' + (err ? ' err' : '') + '"><span>' + label + '</span><strong>' + value + '</strong></div>'; }
    };
  }

  function photoDoc(d, rep) {
    const n = d.demoPhotos[rep] || 0;
    let h = '';
    (d.photos[rep] || []).forEach((id) => { if (db.photos[id]) h += '<img src="' + esc(db.photos[id]) + '" alt="Photo du repère ' + esc(rep) + '">'; });
    for (let i = 0; i < n; i++) h += '<span class="ph-demo" title="Photo de démonstration">Photo ' + (i + 1) + '</span>';
    return h || '<span class="ph-manque">Pas de photo</span>';
  }
  function bandePhotos(d, rep, ro) {
    let h = '';
    for (let i = 0; i < (d.demoPhotos[rep] || 0); i++) h += '<div class="ph ph-demo" title="Photo de démonstration">Photo ' + (i + 1) + '</div>';
    (d.photos[rep] || []).forEach((id) => {
      h += '<div class="ph"><img src="' + esc(db.photos[id] || '') + '" alt="Photo prise sur site, repère ' + esc(rep) + '">' +
        (ro ? '' : '<button type="button" class="ph-suppr" data-act="delPhoto" data-rep="' + esc(rep) + '" data-id="' + esc(id) + '" aria-label="Supprimer cette photo du repère ' + esc(rep) + '">' + I.poubelle + '</button>') + '</div>';
    });
    if (!ro) {
      const id = 'p-' + rep.replace(/[^A-Za-z0-9]/g, '');
      h += '<label class="ph-ajout" for="' + esc(id) + '">' + I.photo + '<span>Ajouter</span><input id="' + esc(id) + '" type="file" accept="image/*" capture="environment" multiple data-rep="' + esc(rep) + '" aria-label="Ajouter une photo, repère ' + esc(rep) + '"></label>';
    }
    return '<div class="photos">' + h + '</div>';
  }

  function sectionsSaisie(a) {
    const m = modele(a);
    if (m.sectionsCompletes) return m.sections;
    return [{ id: 'ident', titre: 'Identification' }, { id: 'acces', titre: 'Accès au site' }].concat(m.sections, [{ id: 'photos', titre: 'Photos par repère' }]);
  }
  function secStatut(K, sec) {
    if (sec === 'ident') return { lvl: 'ok', txt: 'Complet' };
    const c = K.checks.filter((x) => x.sec === sec);
    const e = c.filter((x) => x.lvl === 'err').length, w = c.filter((x) => x.lvl === 'warn').length;
    if (e) return { lvl: 'ko', txt: 'À corriger' };
    if (w) return { lvl: 'att', txt: U.plural(w, 'point') };
    return { lvl: 'ok', txt: 'Complet' };
  }
  function resumeSec(a, ctx, K, s) {
    if (s.id === 'ident') return a.ref + (a.type === 'REA' && a.ag ? ', AG du ' + U.frDate(a.ag) : '') + ', ' + U.plural(ctx.d.inter.length, 'intervenant');
    if (s.id === 'acces') { const x = ctx.d.acces; return [x.badge && 'badge', x.digicode && 'digicode', x.telecommande && 'télécommande', x.cle && 'clé'].filter(Boolean).join(', ') || 'à préciser'; }
    if (s.id === 'photos') return U.plural(K.photoCount, 'photo') + ', ' + (K.missing.length ? U.plural(K.missing.length, 'repère') + ' sans photo' : 'tous les repères couverts');
    return s.resume(ctx, K);
  }
  function visiteCourante(a) {
    const vs = visitesDe(a.id);
    return vs.find((v) => v.statut === 'encours') || vs.find((v) => v.statut === 'planifiee') || vs.filter((v) => v.statut === 'realisee').slice(-1)[0] || null;
  }
  function metaBrouillon(a) {
    const last = derniere(a.id);
    const n = last && last.statut === 'editee' ? last.indice : (last ? last.indice + 1 : 1);
    const v = visitesDe(a.id).filter((x) => x.statut !== 'planifiee').slice(-1)[0];
    return { indice: ind(n), etat: 'Brouillon', redacteur: me.prenom + ' ' + me.nom, date: U.frDate(U.today()), visite: v ? U.frDate(v.date) + ', ' + nomU(v.debutParId || v.techId) : '' };
  }

  function vSaisie(r) {
    const a = aff(r.args[0]);
    if (!a) return introuvable('Cette affaire n’existe pas ou a été supprimée.');
    const m = modele(a), ro = !canSaisir(a);
    const ctx = { a: a, d: a.data };
    saisieCtx = { a: a, ctx: ctx };
    const K = m.calc(ctx);
    const secs = sectionsSaisie(a);
    const sec = r.args[1] && secs.some((s) => s.id === r.args[1]) ? r.args[1] : null;
    const H = champs(ctx, ro);
    const last = derniere(a.id);
    const v = visiteCourante(a);
    const nextIdx = last && last.statut === 'editee' ? last.indice : (last ? last.indice + 1 : 1);
    const visOk = visitesDe(a.id).some((x) => x.statut === 'encours' || x.statut === 'realisee');

    /* Bandeau de visite */
    let band = '';
    if (!v) band = '<div class="bandeau"><p>' + I.horloge + ' Aucune visite planifiée pour cette affaire.</p>' + (can('planifier') ? btn('Planifier une visite', 'data-act="planifier" data-affaire="' + esc(a.id) + '"', 'secondaire petit') : '') + '</div>';
    else if (v.statut === 'planifiee') band = '<div class="bandeau"><p>' + I.horloge + ' Visite prévue le ' + U.frDate(v.date, 'jour') + ' à ' + hh(v.heure) + ' avec ' + esc(nomU(v.techId)) + '.</p>' + (ro ? '' : btn('Démarrer la visite', 'data-act="demarrer" data-visite="' + esc(v.id) + '"', 'primaire petit')) + '</div>';
    else if (v.statut === 'encours') band = '<div class="bandeau actif"><p><span class="pulse" aria-hidden="true"></span> Visite en cours depuis ' + U.hm(v.debut).replace(':', 'h') + (v.date < U.today() ? ' le ' + U.frDate(v.date, 'court') : '') + ', démarrée par ' + esc(nomU(v.debutParId)) + '.</p>' + (ro ? '' : btn('Clôturer la visite', 'data-act="cloturer" data-visite="' + esc(v.id) + '"', 'primaire petit')) + '</div>';
    else band = '<div class="bandeau fait"><p>' + I.check + ' Visite réalisée le ' + U.frDate(v.date, 'court') + ' par ' + esc(nomU(v.realiseeParId)) + '.</p>' + btnLien('Compte rendu', lien('rapport', [v.id]), 'discret petit') + '</div>';
    if (ro) band = '<div class="bandeau"><p>' + I.alerte + ' Lecture seule : cette affaire est confiée à ' + esc(nomU(a.techId)) + '.</p></div>' + band;
    if (last && last.statut === 'a_reprendre') {
      const rep = last.histo.filter((h) => h.action === 'Reprise demandée').slice(-1)[0];
      band += '<div class="bandeau ko"><p>' + I.alerte + ' Reprise demandée par ' + esc(nomU(rep && rep.userId)) + ' : « ' + esc(rep && rep.commentaire) + ' »</p></div>';
    }

    const boutonEdit = boutonEdition(a, K);

    const navSec = '<nav class="sec-nav" aria-label="Sections de l’étude">' +
      '<a class="sec-lien' + (!sec ? ' on' : '') + '" href="' + lien('saisie', [a.id]) + '"' + (!sec ? ' aria-current="page"' : '') + '><span class="n">' + I.check.replace('16', '14').replace('16', '14') + '</span><span class="sec-t">Vue d’ensemble</span></a>' +
      secs.map((s, i) => { const st = secStatut(K, s.id); return '<a class="sec-lien' + (sec === s.id ? ' on' : '') + '" href="' + lien('saisie', [a.id, s.id]) + '"' + (sec === s.id ? ' aria-current="page"' : '') + '><span class="n">' + (i + 1) + '</span><span class="sec-t">' + esc(s.titre) + '</span><i class="led l-' + st.lvl + '" title="' + esc(st.txt) + '"></i></a>'; }).join('') + '</nav>';

    let centre;
    if (!sec) {
      const ch = m.chiffres(ctx, K);
      const ok = secs.filter((s) => secStatut(K, s.id).lvl === 'ok').length;
      centre = '<div class="chiffres">' + ch.map((c) => '<div><b>' + c[0] + '</b><span>' + c[1] + '</span></div>').join('') + '</div>' +
        '<div class="ligne"><h2 class="sous-titre">Sections de l’étude</h2><span class="small">' + ok + ' sur ' + secs.length + ' complètes</span></div>' +
        '<div class="panneau sections">' + secs.map((s, i) => { const st = secStatut(K, s.id); return '<a class="section-rang" href="' + lien('saisie', [a.id, s.id]) + '"><span class="n">' + (i + 1) + '</span><span class="section-txt"><b>' + esc(s.titre) + '</b><small>' + esc(resumeSec(a, ctx, K, s)) + '</small></span>' + tag(st.txt, st.lvl) + I.suite + '</a>'; }).join('') + '</div>' +
        '<p class="small">Puissance, intensités, sections, équilibrage et matériel se recalculent à chaque saisie. Tout est enregistré automatiquement sur l’appareil.</p>' +
        (mqWide.matches ? '' : '<h2 class="sous-titre">Contrôles</h2>' + controles(K, a));
    } else {
      const idx = secs.findIndex((s) => s.id === sec);
      const titre = secs[idx].titre;
      let corps;
      if (sec === 'ident') {
        corps = '<section class="panneau pad">' + (can('creer') ? H.text('a.ref', 'N° d’affaire') : '<div class="champ"><span>N° d’affaire</span><div class="saisie fige">' + esc(a.ref) + '</div></div>') +
          H.text('a.residence', 'Résidence ou immeuble') + H.text('a.adresse', 'Adresse du chantier') + H.text('a.ville', 'Code postal et ville') + H.text('a.client', 'Client (syndic)') +
          (a.type === 'REA' ? H.text('a.ag', 'Date de l’assemblée générale', 'date') : '') + '</section>' +
          (a.type === 'REA' ? '<section class="panneau">' + H.toggle('a.prefi', 'Réseau électrique auto avec préfinancement') + '</section>' : '') +
          '<h3 class="sous-titre">Intervenants</h3><section class="panneau pad">' + ctx.d.inter.map((x, i) => H.text('d.inter.' + i + '.nom', x.role)).join('') +
          '<div class="champ"><span>Rédacteur de l’étude</span><div class="saisie fige">Renseigné automatiquement à l’édition (' + esc(me.prenom + ' ' + me.nom) + ')</div></div></section>';
      } else if (sec === 'acces') {
        const x = ctx.d.acces;
        corps = '<h3 class="sous-titre">Moyens d’accès</h3><div class="puces">' + [['badge', 'Badge Vigik'], ['digicode', 'Digicode'], ['telecommande', 'Télécommande parking'], ['cle', 'Clé']].map((o) =>
          '<label class="puce case-puce" for="' + fid('d.acces.' + o[0]) + '"><input type="checkbox" id="' + fid('d.acces.' + o[0]) + '" data-bind="d.acces.' + o[0] + '" data-type="bool"' + (x[o[0]] ? ' checked' : '') + (ro ? ' disabled' : '') + '>' + o[1] + '</label>').join('') + '</div>' +
          '<section class="panneau">' + H.toggle('d.acces.boite', 'Boîte à clés ou lecteur Vigik à installer par le client') + '</section>' +
          '<section class="panneau pad"><div class="ligne"><strong>Photos des accès</strong><span class="small">' + U.plural(S.nPhotos(ctx.d, 'Accès'), 'photo') + '</span></div>' + bandePhotos(ctx.d, 'Accès', ro) + '</section>' +
          '<section class="panneau pad">' + H.area('d.acces.note', 'Précisions', 'Exemple : sous-sol accessible par la rampe côté rue') + '</section>';
      } else if (sec === 'photos') {
        corps = '<p class="small">Chaque photo est rattachée à un repère du réseau et classée automatiquement dans l’étude.</p><div class="cols">' + K.reperes.map((rp) => {
          const n = S.nPhotos(ctx.d, rp);
          return '<section class="panneau pad"><div class="ligne"><strong>' + esc(rp) + '</strong>' + tag(n ? U.plural(n, 'photo') : 'À prendre', n ? 'ok' : 'att') + '</div>' + bandePhotos(ctx.d, rp, ro) + '</section>';
        }).join('') + '</div>';
      } else corps = m.vues[sec](ctx, K, H);
      const prevS = secs[idx - 1], nextS = secs[idx + 1];
      const puces = mqDesk.matches ? '' : '<nav class="puces defile sec-puces" aria-label="Sections de l’étude"><a class="puce" href="' + lien('saisie', [a.id]) + '">Vue d’ensemble</a>' +
        secs.map((x, k) => { const st = secStatut(K, x.id); return '<a class="puce' + (x.id === sec ? ' on' : '') + '" href="' + lien('saisie', [a.id, x.id]) + '"' + (x.id === sec ? ' aria-current="true"' : '') + '><i class="led l-' + st.lvl + '"></i>' + (k + 1) + '. ' + esc(x.titre) + '</a>'; }).join('') + '</nav>';
      centre = puces + '<div class="sec-tete"><span class="n">' + (idx + 1) + '</span><h2>' + esc(titre) + '</h2>' + tag(secStatut(K, sec).txt, secStatut(K, sec).lvl) + '</div>' +
        '<div class="formulaire">' + corps + '</div>' +
        '<div class="sec-pied">' + (prevS ? btnLien(esc(prevS.titre), lien('saisie', [a.id, prevS.id]), 'discret', I.retour) : '<span></span>') +
        (nextS ? btnLien('Section suivante : ' + esc(nextS.titre), lien('saisie', [a.id, nextS.id]), 'secondaire') : btnLien('Vue d’ensemble', lien('saisie', [a.id]), 'secondaire')) + '</div>';
    }

    const sousT = '<span>' + esc(m.nom) + '</span><span>' + esc(a.ref) + '</span><span>' + esc(a.ville) + '</span><span class="brouillon">' + ind(nextIdx) + ' brouillon</span>';
    const live = mqWide.matches ? '<aside class="apercu" id="apercu" aria-label="Aperçu en direct">' + apercu(a, ctx, K, boutonEdit) + '</aside>' : '';
    return '<div class="page page-saisie' + (live ? ' avec-apercu' : '') + '">' + tete(esc(a.residence), sousT, '', [lien('affaire', [a.id]), 'Fiche affaire']) + band +
      '<div class="saisie-grille">' + (mqDesk.matches ? navSec : '') + '<div class="saisie-centre">' + centre + '</div>' + live + '</div>' +
      (!live && !ro ? '<div class="barre-action">' + boutonEdit + '</div>' : '') + '</div>';
  }

  function controles(K, a) {
    return '<div class="panneau controles">' + K.checks.map((c) => '<a class="ctrl" href="' + lien('saisie', [a.id, c.sec]) + '"><span class="pt p-' + (c.lvl === 'err' ? 'ko' : c.lvl === 'warn' ? 'att' : 'ok') + '" aria-hidden="true">' + (c.lvl === 'ok' ? '✓' : '!') + '</span><span><span class="vh">' + (c.lvl === 'ok' ? 'Conforme : ' : c.lvl === 'err' ? 'Bloquant : ' : 'À vérifier : ') + '</span>' + esc(c.txt) + '</span></a>').join('') + '</div>';
  }
  function apercu(a, ctx, K, boutonEdit) {
    return boutonEdit + '<h2 class="sous-titre">Contrôles en direct</h2>' + controles(K, a) +
      '<h2 class="sous-titre">Aperçu du document</h2>' + modele(a).doc(ctx, K, metaBrouillon(a), photoDoc);
  }
  let apercuTimer = null;
  /* Bouton « Éditer l'étude » et sa raison, recalculés à chaque saisie */
  function boutonEdition(a, K) {
    if (!canSaisir(a)) return '';
    const last = derniere(a.id);
    const nextIdx = last && last.statut === 'editee' ? last.indice : (last ? last.indice + 1 : 1);
    const visOk = visitesDe(a.id).some((x) => x.statut === 'encours' || x.statut === 'realisee');
    const lblEdit = last && last.statut === 'editee' ? 'Mettre à jour l’étude ' + ind(nextIdx) : 'Éditer l’étude ' + ind(nextIdx);
    const raison = !visOk ? 'Démarrez la visite pour éditer l’étude' : K.errs ? U.plural(K.errs, 'point bloquant') + ' à corriger' : K.warns ? U.plural(K.warns, 'avertissement') + ', édition possible' : 'Tous les contrôles sont au vert';
    return '<div class="edition"><button type="button" class="btn primaire large" data-act="editer"' + (K.errs || !visOk ? ' disabled' : '') + '>' + lblEdit + '</button><small>' + raison + '</small></div>';
  }
  function rafraichirApercu() {
    clearTimeout(apercuTimer);
    apercuTimer = setTimeout(() => {
      if (!saisieCtx) return;
      const a = saisieCtx.a, K = modele(a).calc(saisieCtx.ctx);
      const btnHtml = boutonEdition(a, K);
      const barre = document.querySelector('.barre-action');
      if (barre) barre.innerHTML = btnHtml;
      const el = document.getElementById('apercu');
      if (!el) return;
      const y = el.scrollTop;
      el.innerHTML = apercu(a, saisieCtx.ctx, K, btnHtml);
      if (S.annot) S.annot.ajuster(el);
      el.scrollTop = y;
    }, 180);
  }

  /* =====================================================================
     ÉTUDES ET RAPPORTS
     ===================================================================== */
  function vEtudes(r) {
    const q = r.q;
    const o = q.get('o') || 'etudes';
    const s = q.get('s') || (can('valider') && db.versions.some((v) => v.statut === 'editee') ? 'editee' : '');
    const t = q.get('t') || (estTech() ? me.id : 'tous');
    const nav = (x) => lien('etudes', [], Object.assign({ o: o, s: s, t: t }, x));
    const deTech = (v) => t === 'tous' || (aff(v.affaireId) && aff(v.affaireId).techId === t);
    const vers = db.versions.filter(deTech);
    const rapports = db.visites.filter((v) => v.statut === 'realisee' && (t === 'tous' || v.techId === t)).sort((x, y) => (x.fin < y.fin ? 1 : -1));
    const SF = [['', 'Toutes'], ['editee', 'À valider'], ['a_reprendre', 'À reprendre'], ['validee', 'Validées'], ['envoyee', 'Envoyées']];
    const outils = '<div class="onglets-page" role="tablist"><a role="tab" href="' + nav({ o: 'etudes' }) + '" aria-selected="' + (o === 'etudes') + '">Études éditées <span>' + vers.length + '</span></a>' +
      '<a role="tab" href="' + nav({ o: 'rapports', s: '' }) + '" aria-selected="' + (o === 'rapports') + '">Rapports de visite <span>' + rapports.length + '</span></a></div>' +
      '<div class="barre-outils">' + (o === 'etudes' ? '<div class="puces defile" role="group" aria-label="Filtrer par statut">' + SF.map((f) => '<a class="puce" href="' + esc(nav({ s: f[0] })) + '"' + (s === f[0] ? ' aria-current="true"' : '') + '>' + f[1] + ' <span>' + (f[0] ? vers.filter((v) => v.statut === f[0]).length : vers.length) + '</span></a>').join('') + '</div>' : '') +
      '<label><span class="vh">Technicien</span><select data-nav="t"><option value="tous">Tous les techniciens</option>' + techs().map((u) => '<option value="' + esc(u.id) + '"' + (t === u.id ? ' selected' : '') + '>' + esc(u.prenom + ' ' + u.nom) + (u.id === me.id ? ' (moi)' : '') + '</option>').join('') + '</select></label></div>';
    let corps;
    if (o === 'etudes') {
      const l = vers.filter((v) => !s || v.statut === s).sort((x, y) => (x.editeeLe < y.editeeLe ? 1 : -1));
      if (!mqDesk.matches) corps = l.length ? '<div class="cartes">' + l.map(carteEtude).join('') + '</div>' : '<div class="vide"><p>Aucune étude ' + (s ? 'avec ce statut' : 'éditée') + ' pour le moment.</p></div>';
      else corps = l.length ? '<table class="tableau etudes"><thead><tr><th>Affaire</th><th>Indice</th><th>Éditée</th><th>Validation</th><th>Envoi à Enedis</th><th>Statut</th></tr></thead><tbody>' + l.map((v) => {
        const a = aff(v.affaireId), st = VSTAT[v.statut];
        return '<tr data-go="' + lien('doc', [v.id]) + '"><td class="c-aff"><a href="' + lien('doc', [v.id]) + '"><b>' + esc(a.residence) + '</b></a><small>' + esc(a.ref) + ', ' + modele(a).nom + '</small></td>' +
          '<td class="c-ind"><b>' + ind(v.indice) + '</b></td>' +
          '<td class="c-qui">' + avatar(user(v.editeeParId), 'mini') + '<span>' + esc(nomU(v.editeeParId)) + '<small>' + U.frStamp(v.editeeLe) + '</small></span></td>' +
          '<td class="c-qui">' + (v.valideeLe ? avatar(user(v.valideeParId), 'mini') + '<span>' + esc(nomU(v.valideeParId)) + '<small>' + U.frStamp(v.valideeLe) + '</small></span>' : '<span class="small">—</span>') + '</td>' +
          '<td class="c-qui">' + (v.envoyeeLe ? avatar(user(v.envoyeeParId), 'mini') + '<span>' + esc(nomU(v.envoyeeParId)) + '<small>' + U.frStamp(v.envoyeeLe) + '</small></span>' : '<span class="small">—</span>') + '</td>' +
          '<td class="c-stat">' + tag(st[0], st[1]) + '</td></tr>';
      }).join('') + '</tbody></table>' : '<div class="vide"><p>Aucune étude ' + (s ? 'avec ce statut' : 'éditée') + ' pour le moment.</p></div>';
    } else {
      if (!mqDesk.matches) corps = rapports.length ? '<div class="cartes">' + rapports.map(carteRapport).join('') + '</div>' : '<div class="vide"><p>Aucun rapport de visite pour le moment.</p></div>';
      else corps = rapports.length ? '<table class="tableau rapports"><thead><tr><th>Affaire</th><th>Date de visite</th><th>Réalisée par</th><th>Horaires</th><th>Réserves</th><th>Étude</th></tr></thead><tbody>' + rapports.map((v) => {
        const a = aff(v.affaireId), last = derniere(a.id), dur = Math.round((new Date(v.fin) - new Date(v.debut)) / 60000);
        return '<tr data-go="' + lien('rapport', [v.id]) + '"><td class="c-aff"><a href="' + lien('rapport', [v.id]) + '"><b>' + esc(a.residence) + '</b></a><small>' + esc(a.ref) + ', ' + esc(a.ville) + '</small></td>' +
          '<td>' + U.frDate(v.date, 'jour') + '</td><td class="c-qui">' + avatar(user(v.realiseeParId), 'mini') + '<span>' + esc(nomU(v.realiseeParId)) + '</span></td>' +
          '<td>' + U.hm(v.debut).replace(':', 'h') + ' à ' + U.hm(v.fin).replace(':', 'h') + '<small>' + Math.floor(dur / 60) + ' h ' + String(dur % 60).padStart(2, '0') + '</small></td>' +
          '<td>' + (v.cr && v.cr.reserves ? tag('Oui', 'att') : '<span class="small">Aucune</span>') + '</td>' +
          '<td>' + (last ? tag(ind(last.indice) + ' ' + VSTAT[last.statut][0].toLowerCase(), VSTAT[last.statut][1]) : tag('À éditer', 'att')) + '</td></tr>';
      }).join('') + '</tbody></table>' : '<div class="vide"><p>Aucun rapport de visite pour le moment.</p></div>';
    }
    return '<div class="page">' + tete('Études et rapports', 'Toutes les études éditées et les comptes rendus de visite, avec qui les a réalisés') + outils + corps + '</div>';
  }

  /* ---------- Document d'étude ---------- */
  function vDoc(r) {
    const ver = db.versions.find((v) => v.id === r.args[0]);
    if (!ver) return introuvable('Cette étude n’existe pas.');
    const a = aff(ver.affaireId), m = M[ver.type];
    const ctx = { a: ver.snap.a, d: ver.snap.d };
    const K = m.calc(ctx);
    const st = VSTAT[ver.statut];
    const vr = visitesDe(a.id).filter((v) => v.statut === 'realisee' && v.debut <= ver.editeeLe).slice(-1)[0];
    const meta = { indice: ind(ver.indice), etat: st[0], redacteur: nomU(ver.editeeParId), date: U.frStamp(ver.editeeLe), visite: vr ? U.frDate(vr.date) + ', ' + nomU(vr.realiseeParId) : '' };
    const estDerniere = derniere(a.id).id === ver.id;
    let actions = btn('Imprimer ou PDF', 'data-act="imprimer" data-titre="Etude ' + esc(a.ref) + ' ' + ind(ver.indice) + '"', 'secondaire', I.imprimer);
    if (estDerniere && can('valider') && ver.statut === 'editee') actions += btn('Demander une reprise', 'data-act="reprise" data-version="' + esc(ver.id) + '"', 'secondaire') + btn('Valider l’étude', 'data-act="valider" data-version="' + esc(ver.id) + '"', 'primaire', I.check);
    if (estDerniere && can('envoyer') && ver.statut === 'validee') actions += btn('Demander une reprise', 'data-act="reprise" data-version="' + esc(ver.id) + '"', 'secondaire') + btn('Envoyer à Enedis', 'data-act="envoyer" data-version="' + esc(ver.id) + '"', 'primaire', I.courriel);
    if (estDerniere && canSaisir(a) && (ver.statut === 'a_reprendre' || ver.statut === 'envoyee')) actions += btnLien('Préparer l’indice ' + ind(ver.indice + 1), lien('saisie', [a.id]), ver.statut === 'a_reprendre' ? 'primaire' : 'secondaire');
    if (ver.statut === 'envoyee') actions += btn('Préparer le courriel', 'data-act="courriel" data-version="' + esc(ver.id) + '"', 'discret', I.courriel);

    const trace = '<section class="panneau"><h2 class="panneau-titre">Traçabilité</h2><ol class="historique">' + ver.histo.slice().reverse().map((h) =>
      '<li>' + avatar(user(h.userId), 'mini') + '<div><b>' + esc(h.action) + '</b><small>' + esc(nomU(h.userId)) + ', ' + U.frStamp(h.at) + '</small>' + (h.commentaire ? '<p class="citation">« ' + esc(h.commentaire) + ' »</p>' : '') + '</div></li>').join('') + '</ol>' +
      (estDerniere ? '' : '<p class="small pad">Un indice plus récent existe : ' + btnLien('voir ' + ind(derniere(a.id).indice), lien('doc', [derniere(a.id).id]), 'discret petit') + '</p>') + '</section>';
    const ctrl = '<section class="panneau"><h2 class="panneau-titre">Contrôles au moment de l’édition</h2>' + controles(K, a).replace(/href="[^"]*"/g, 'href="' + lien('affaire', [a.id]) + '"') + '</section>';

    return '<div class="page doc-page">' + tete('Étude ' + ind(ver.indice) + ', ' + esc(a.residence) + ' ' + tag(st[0], st[1]), '<span>' + esc(m.nom) + '</span><span>' + esc(a.ref) + '</span><span>Éditée par ' + esc(nomU(ver.editeeParId)) + '</span>', actions, [lien('affaire', [a.id]), 'Fiche affaire']) +
      '<div class="doc-grille"><div class="doc-cote">' + trace + ctrl + '</div><div class="doc-papier imprimable">' + m.doc(ctx, K, meta, photoDoc) + '</div></div></div>';
  }

  /* ---------- Compte rendu de visite ---------- */
  function vRapport(r) {
    const v = db.visites.find((x) => x.id === r.args[0]);
    if (!v || v.statut !== 'realisee') return introuvable('Ce compte rendu n’existe pas.');
    const a = aff(v.affaireId), m = modele(a), cr = v.cr || {};
    const dur = Math.round((new Date(v.fin) - new Date(v.debut)) / 60000);
    const suite = versionsDe(a.id).filter((x) => x.editeeLe >= v.debut)[0];
    const photos = m.nbPhotos ? m.nbPhotos(a.data) : U.sum(Object.keys(a.data.photos), (k) => a.data.photos[k].length) + U.sum(Object.keys(a.data.demoPhotos), (k) => a.data.demoPhotos[k]);
    const doc = '<article class="papier">' +
      '<header class="doc-tete"><div class="doc-marques"><span class="doc-circet">CIRCET</span><span class="doc-by">Rapport établi avec JALON by Astridsen</span></div>' +
      '<div class="doc-titre"><div><p class="doc-type">Compte rendu de visite, ' + esc(m.nom.toLowerCase()) + '</p><h2>' + esc(a.residence) + '</h2><p class="doc-adr">' + esc(a.adresse) + ', ' + esc(a.ville) + '</p></div></div>' +
      '<dl class="doc-meta"><div><dt>Affaire</dt><dd>' + esc(a.ref) + '</dd></div><div><dt>Réalisée par</dt><dd>' + esc(nomU(v.realiseeParId)) + '</dd></div><div><dt>Date</dt><dd>' + U.frDate(v.date) + '</dd></div><div><dt>Horaires</dt><dd>' + U.hm(v.debut).replace(':', 'h') + ' à ' + U.hm(v.fin).replace(':', 'h') + '</dd></div></dl></header>' +
      '<section><div class="h"><b>1</b><span>Déroulé</span></div><table class="t"><tr><td>Planifiée par</td><td class="v">' + esc(nomU(v.planifieParId)) + ', le ' + U.frStamp(v.planifieLe) + '</td></tr>' +
      '<tr><td>Démarrée</td><td class="v">' + U.frStamp(v.debut) + ' par ' + esc(nomU(v.debutParId)) + '</td></tr><tr><td>Clôturée</td><td class="v">' + U.frStamp(v.fin) + ' par ' + esc(nomU(v.realiseeParId)) + '</td></tr>' +
      '<tr><td>Durée sur site</td><td class="v">' + Math.floor(dur / 60) + ' h ' + String(dur % 60).padStart(2, '0') + '</td></tr><tr><td>Accès</td><td class="v">' + (cr.accesOk ? 'Conformes à la demande' : 'Difficultés signalées') + '</td></tr></table></section>' +
      '<section><div class="h"><b>2</b><span>Personnes présentes</span></div><p>' + esc(cr.presents || 'Non renseigné') + '</p></section>' +
      '<section><div class="h"><b>3</b><span>Observations</span></div><p class="pre">' + esc(cr.observations || 'Aucune') + '</p></section>' +
      '<section><div class="h"><b>4</b><span>Réserves et points bloquants</span></div><p class="pre">' + esc(cr.reserves || 'Aucune réserve') + '</p></section>' +
      '<section><div class="h"><b>5</b><span>Suite donnée</span></div><p>' + U.plural(photos, 'photo') + ' prises sur site. ' +
      (suite ? 'Étude ' + ind(suite.indice) + ' éditée le ' + U.frStamp(suite.editeeLe) + ' par ' + esc(nomU(suite.editeeParId)) + '.' : 'Étude pas encore éditée.') + '</p></section></article>';
    return '<div class="page doc-page">' + tete('Compte rendu de visite, ' + esc(a.residence), '<span>' + U.frDate(v.date, 'jour') + '</span><span>' + esc(nomU(v.realiseeParId)) + '</span>',
      btn('Imprimer ou PDF', 'data-act="imprimer" data-titre="Compte rendu ' + esc(a.ref) + ' ' + v.date + '"', 'secondaire', I.imprimer) + (suite ? btnLien('Voir l’étude ' + ind(suite.indice), lien('doc', [suite.id]), 'secondaire') : ''), [lien('affaire', [a.id]), 'Fiche affaire']) +
      '<div class="doc-seul imprimable">' + doc + '</div></div>';
  }

  /* =====================================================================
     PILOTAGE
     ===================================================================== */
  function vPilotage(r) {
    const global = can('piloter');
    const t = global ? (r.q.get('t') || 'tous') : me.id;
    const T = U.today(), lundi = U.monday(T), il30 = U.addDays(T, -30);
    const mien = (a) => t === 'tous' || a.techId === t;
    const affs = db.affaires.filter(mien);
    const ids = new Set(affs.map((a) => a.id));
    const vis = db.visites.filter((v) => ids.has(v.affaireId) && v.statut !== 'annulee' && (t === 'tous' || v.techId === t));
    const vers = db.versions.filter((v) => ids.has(v.affaireId));
    /* Premier envoi de chaque affaire, rapporté à la visite */
    const envois = [];
    affs.forEach((a) => {
      const env = versionsDe(a.id).filter((v) => v.envoyeeLe);
      const vr = visitesDe(a.id).filter((v) => v.statut === 'realisee')[0];
      if (env.length && vr) envois.push({ a: a, v: vr, e: env[env.length - 1], premier: env[0], jours: (new Date(env[0].envoyeeLe) - new Date(vr.fin)) / 864e5, memeJour: U.dayOf(env[0].envoyeeLe) === vr.date });
    });
    const env30 = envois.filter((x) => U.dayOf(x.premier.envoyeeLe) >= il30);
    const delai = env30.length ? U.sum(env30, (x) => x.jours) / env30.length : 0;
    const taux = env30.length ? env30.filter((x) => x.memeJour).length / env30.length * 100 : 0;
    const semVis = vis.filter((v) => v.date >= lundi && v.date <= U.addDays(lundi, 6));
    const aValider = vers.filter((v) => v.statut === 'editee').length;
    const aEditer = affs.filter((a) => ['aediter', 'areprendre'].indexOf(etat(a)) >= 0).length;
    const enCours = affs.filter((a) => etat(a) !== 'envoyee').length;

    const kpi = (val, lib, href, ton) => '<a class="kpi' + (ton ? ' ' + ton : '') + '" href="' + esc(href) + '"><b>' + val + '</b><span>' + lib + '</span></a>';
    const kpis = '<div class="kpis">' +
      kpi(enCours, 'affaires en cours', lien('affaires', [], { t: t === 'tous' ? '' : t })) +
      kpi(semVis.filter((v) => v.statut === 'realisee').length + ' / ' + semVis.length, 'visites réalisées cette semaine', lien('agenda', [], { m: 'semaine', t: t })) +
      kpi(env30.length, 'études envoyées sur 30 jours', lien('etudes', [], { s: 'envoyee', t: t })) +
      kpi(fr(delai, 1) + ' j', 'délai moyen entre visite et envoi', lien('etudes', [], { s: 'envoyee', t: t })) +
      kpi(fr(taux, 0) + ' %', 'études envoyées le jour de la visite', lien('etudes', [], { s: 'envoyee', t: t }), taux >= 50 ? 'bon' : '') +
      (global ? kpi(aValider, 'études à valider', lien('etudes', [], { s: 'editee' }), aValider ? 'att' : '') : kpi(aEditer, 'études à éditer ou reprendre', lien('affaires', [], { s: 'etude' }), aEditer ? 'att' : '')) + '</div>';

    /* Études envoyées par semaine, 8 semaines */
    const sems = [];
    for (let i = 7; i >= 0; i--) { const d = U.addDays(lundi, -7 * i); sems.push({ d: d, n: envois.filter((x) => { const j = U.dayOf(x.premier.envoyeeLe); return j >= d && j <= U.addDays(d, 6); }).length }); }
    const max = Math.max(4, ...sems.map((s) => s.n));
    const W = 560, Hh = 200, g = 26, base = Hh - 26, pas = (W - g) / sems.length, bw = Math.min(38, pas * 0.6);
    let svgC = '<svg viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Études envoyées par semaine sur les 8 dernières semaines : ' + sems.map((s) => s.n).join(', ') + '">';
    for (let k = 0; k <= max; k += Math.ceil(max / 4)) { const y = base - k / max * (base - 14); svgC += '<line x1="' + esc(g) + '" x2="' + esc(W) + '" y1="' + esc(y) + '" y2="' + esc(y) + '" class="grille-l"/><text x="' + esc((g - 8)) + '" y="' + esc((y + 4)) + '" text-anchor="end">' + k + '</text>'; }
    sems.forEach((s, i) => {
      const h = s.n / max * (base - 14), cx = g + pas * i + pas / 2, y = base - h, cur = i === sems.length - 1;
      if (s.n) svgC += '<rect x="' + esc((cx - bw / 2)) + '" y="' + esc(y) + '" width="' + esc(bw) + '" height="' + esc(h) + '" rx="3" class="' + (cur ? 'g-cur' : 'g-barre') + '"><title>Semaine du ' + U.frDate(s.d, 'court') + ' : ' + s.n + '</title></rect><text x="' + esc(cx) + '" y="' + esc((y - 6)) + '" text-anchor="middle" class="val">' + s.n + '</text>';
      svgC += '<text x="' + esc(cx) + '" y="' + esc((Hh - 8)) + '" text-anchor="middle">' + U.frDate(s.d, 'court') + '</text>';
    });
    svgC += '</svg>';

    const repart = repartition(affs, t);

    /* Par technicien */
    let parTech = '';
    if (global) {
      parTech = '<section class="panneau"><h2 class="panneau-titre">Activité par technicien <small>sur 30 jours</small></h2><div class="defil"><table class="tableau compact"><thead><tr><th>Technicien</th><th class="r">Visites à venir</th><th class="r">Visites réalisées</th><th class="r">Études éditées</th><th class="r">Délai visite à édition</th><th class="r">Envoyées le jour même</th><th class="r">À reprendre</th></tr></thead><tbody>' +
        techs().map((u) => {
          const vu = db.visites.filter((v) => v.techId === u.id);
          const avenir = vu.filter((v) => v.statut === 'planifiee' && v.date >= T).length;
          const real = vu.filter((v) => v.statut === 'realisee' && v.date >= il30);
          const ed = db.versions.filter((v) => v.editeeParId === u.id && U.dayOf(v.editeeLe) >= il30);
          const dl = real.map((v) => { const e = versionsDe(v.affaireId)[0]; return e ? (new Date(e.editeeLe) - new Date(v.fin)) / 36e5 : null; }).filter((x) => x != null);
          const en = envois.filter((x) => x.v.realiseeParId === u.id && U.dayOf(x.premier.envoyeeLe) >= il30);
          const rep = db.affaires.filter((a) => a.techId === u.id && etat(a) === 'areprendre').length;
          const moy = dl.length ? U.sum(dl) / dl.length : null;
          return '<tr data-go="' + lien('pilotage', [], { t: u.id }) + '"><td class="c-qui">' + avatar(u, 'mini') + '<span>' + esc(u.prenom + ' ' + u.nom) + '</span></td><td class="r">' + avenir + '</td><td class="r">' + real.length + '</td><td class="r">' + ed.length + '</td>' +
            '<td class="r">' + (moy == null ? '—' : moy < 24 ? fr(moy, 0) + ' h' : fr(moy / 24, 1) + ' j') + '</td><td class="r">' + (en.length ? fr(en.filter((x) => x.memeJour).length / en.length * 100, 0) + ' %' : '—') + '</td><td class="r">' + (rep ? tag(String(rep), 'ko') : '0') + '</td></tr>';
        }).join('') + '</tbody></table></div></section>';
    }

    const pts = pointsAttention(affs, global);
    const attention = '<section class="panneau"><h2 class="panneau-titre">Points d’attention <span class="compte">' + pts.length + '</span></h2>' + listeAlertes(pts) + '</section>';

    const outils = global ? '<div class="barre-outils"><label><span class="vh">Périmètre</span><select data-nav="t"><option value="tous">Toute l’agence</option>' + techs().map((u) => '<option value="' + esc(u.id) + '"' + (t === u.id ? ' selected' : '') + '>' + esc(u.prenom + ' ' + u.nom) + '</option>').join('') + '</select></label></div>' : '';
    return '<div class="page">' + tete(global ? 'Pilotage' : 'Mon activité', global ? (t === 'tous' ? 'Activité de l’agence, mise à jour en temps réel' : 'Activité de ' + esc(nomU(t))) : 'Vos visites et vos études, mises à jour en temps réel') + outils + kpis +
      '<div class="grille-2"><section class="panneau"><h2 class="panneau-titre">Études envoyées par semaine</h2><div class="graphe">' + svgC + '</div></section>' +
      '<div class="pile"><section class="panneau"><h2 class="panneau-titre">Où en sont les affaires</h2>' + repart + '</section>' + attention + '</div></div>' + parTech + '</div>';
  }

  /* =====================================================================
     BOÎTES DE DIALOGUE
     ===================================================================== */
  let dlgSubmit = null;
  function ouvrirDlg(titre, corps, submitLabel, onSubmit, opts) {
    opts = opts || {};
    dlg.innerHTML = '<form method="dialog" class="dlg-form" novalidate><div class="dlg-tete"><h2>' + titre + '</h2><button type="button" class="btn icone discret" data-act="fermerDlg" aria-label="Fermer">✕</button></div>' +
      '<div class="dlg-corps">' + corps + '<p class="dlg-err" role="alert" hidden></p></div>' +
      '<div class="dlg-pied"><button type="button" class="btn discret" data-act="fermerDlg">Annuler</button><button type="submit" class="btn ' + (opts.danger ? 'danger-plein' : 'primaire') + '">' + submitLabel + '</button></div></form>';
    dlgSubmit = onSubmit;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    const f = dlg.querySelector('input:not([type=hidden]):not([disabled]), select, textarea');
    if (f) setTimeout(() => f.focus(), 30);
    if (opts.onInput) { dlg.querySelector('form').addEventListener('input', opts.onInput); dlg.querySelector('form').addEventListener('change', opts.onInput); opts.onInput(); }
  }
  function fermerDlg() { if (dlg.open) dlg.close(); dlg.removeAttribute('open'); dlgSubmit = null; }
  function dlgErreur(msg) { const p = dlg.querySelector('.dlg-err'); p.textContent = msg; p.hidden = false; }
  dlg.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!dlgSubmit) return;
    const fd = new FormData(e.target);
    const res = dlgSubmit(fd, e.target);
    if (res === false) return;
    fermerDlg();
    persist();
    render();
  });
  dlg.addEventListener('close', () => { dlgSubmit = null; });

  function dlgPlanifier(o) {
    const v = o.visite ? db.visites.find((x) => x.id === o.visite) : null;
    const aFixe = v ? aff(v.affaireId) : o.affaire ? aff(o.affaire) : null;
    const choix = db.affaires.filter((a) => ['aplanifier', 'retard', 'areprendre', 'planifiee'].indexOf(etat(a)) >= 0);
    const date = v ? v.date : (o.date || prochainOuvre());
    const tech = v ? v.techId : (o.tech || (aFixe && aFixe.techId) || techs()[0].id);
    const corps = (aFixe ? '<div class="champ"><span>Affaire</span><div class="saisie fige"><b>' + esc(aFixe.residence) + '</b>, ' + esc(aFixe.ref) + '</div><input type="hidden" name="affaire" value="' + esc(aFixe.id) + '"></div>'
      : '<label class="champ"><span>Affaire</span><select class="saisie" name="affaire" required><option value="">Choisir une affaire…</option>' + choix.map((a) => '<option value="' + esc(a.id) + '">' + esc(a.residence) + ' (' + esc(a.ref) + ', ' + ETATS[etat(a)].lib.toLowerCase() + ')</option>').join('') + '</select></label>') +
      '<div class="cols-form"><label class="champ"><span>Date de visite</span><input class="saisie" type="date" name="date" value="' + esc(date) + '" required></label>' +
      '<label class="champ"><span>Heure</span><input class="saisie" type="time" name="heure" value="' + esc(v ? v.heure : '09:00') + '" step="900" required></label></div>' +
      '<div class="cols-form"><label class="champ"><span>Technicien</span><select class="saisie" name="tech">' + techs().map((u) => '<option value="' + esc(u.id) + '"' + (u.id === tech ? ' selected' : '') + '>' + esc(u.prenom + ' ' + u.nom) + ', ' + esc(u.secteur) + '</option>').join('') + '</select></label>' +
      '<label class="champ"><span>Durée prévue</span><select class="saisie" name="duree">' + [[60, '1 h'], [90, '1 h 30'], [120, '2 h'], [180, '3 h']].map((d) => '<option value="' + esc(d[0]) + '"' + ((v ? v.duree : 90) === d[0] ? ' selected' : '') + '>' + d[1] + '</option>').join('') + '</select></label></div>' +
      '<div class="conflit" aria-live="polite"></div>';
    ouvrirDlg(v ? 'Replanifier la visite' : 'Planifier une visite', corps, v ? 'Replanifier' : 'Planifier la visite', (fd) => {
      const aId = fd.get('affaire'), d = fd.get('date'), h = fd.get('heure'), t = fd.get('tech'), du = Number(fd.get('duree'));
      if (!aId) return dlgErreur('Choisissez l’affaire à visiter.'), false;
      if (!d || !h) return dlgErreur('Indiquez la date et l’heure de la visite.'), false;
      const a = aff(aId);
      if (v) {
        const avant = U.frDate(v.date, 'court') + ' à ' + hh(v.heure);
        const chTech = v.techId !== t;
        Object.assign(v, { date: d, heure: h, techId: t, duree: du, statut: 'planifiee' });
        journal(a.id, 'Visite reportée du ' + avant + ' au ' + U.frDate(d, 'court') + ' à ' + hh(h) + (chTech ? ', confiée à ' + nomU(t) : ''));
        toast('Visite replanifiée le ' + U.frDate(d, 'jour') + ' à ' + hh(h) + '.');
      } else {
        visitesDe(a.id).filter((x) => x.statut === 'planifiee' || x.statut === 'encours').forEach((x) => { x.statut = 'annulee'; journal(a.id, 'Visite du ' + U.frDate(x.date, 'court') + ' annulée et remplacée'); });
        db.visites.push({ id: U.uid('v'), affaireId: a.id, techId: t, date: d, heure: h, duree: du, statut: 'planifiee', planifieLe: U.now(), planifieParId: me.id });
        journal(a.id, 'Visite planifiée le ' + U.frDate(d) + ' à ' + hh(h) + ' avec ' + nomU(t));
        toast('Visite planifiée le ' + U.frDate(d, 'jour') + ' à ' + hh(h) + ' avec ' + nomU(t) + '.');
      }
      a.techId = t;
    }, {
      onInput() {
        const f = dlg.querySelector('form'); if (!f) return;
        const el = (n) => f.elements.namedItem(n); const d = el('date').value, h = el('heure').value, t = el('tech').value, du = Number(el('duree').value);
        const z = dlg.querySelector('.conflit');
        if (!d || !h) { z.innerHTML = ''; return; }
        const deb = (x) => { const p = x.split(':').map(Number); return p[0] * 60 + p[1]; };
        const s0 = deb(h), s1 = s0 + du;
        const autres = db.visites.filter((x) => x.techId === t && x.date === d && x.statut !== 'annulee' && (!v || x.id !== v.id));
        const conf = autres.filter((x) => { const b0 = deb(x.heure), b1 = b0 + (x.duree || 60); return s0 < b1 && b0 < s1; });
        const jourS = U.parse(d).getDay();
        let msg = '';
        if (d < U.today()) msg += '<p class="avert">' + I.alerte + ' Cette date est passée.</p>';
        if (jourS === 0 || jourS === 6) msg += '<p class="avert">' + I.alerte + ' Cette date tombe un week-end.</p>';
        if (conf.length) msg += '<p class="avert ko">' + I.alerte + ' Chevauchement avec ' + conf.map((x) => esc(aff(x.affaireId).residence) + ' à ' + hh(x.heure)).join(', ') + '.</p>';
        msg += '<p class="small">' + esc(nomU(t)) + ' a ' + U.plural(autres.length, 'autre visite') + ' ce jour-là' + (autres.length ? ' : ' + autres.sort(ordreVis).map((x) => hh(x.heure) + ' ' + esc(aff(x.affaireId).residence)).join(', ') : '') + '.</p>';
        z.innerHTML = msg;
      }
    });
  }
  function prochainOuvre() { let d = U.addDays(U.today(), 1); while ([0, 6].indexOf(U.parse(d).getDay()) >= 0) d = U.addDays(d, 1); return d; }

  function dlgNouvelleAffaire() {
    const corps = '<fieldset class="champ"><legend>Type d’étude</legend><div class="seg plein"><label><input type="radio" name="type" value="REA" checked> Étude REA (IRVE)</label><label><input type="radio" name="type" value="COL"> Étude colonne</label><label><input type="radio" name="type" value="RAC"> Raccordement</label></div></fieldset>' +
      '<div class="cols-form"><label class="champ"><span>N° d’affaire</span><input class="saisie" name="ref" required placeholder="IRVE-77-0450"></label>' +
      '<label class="champ"><span>Client (syndic)</span><input class="saisie" name="client" placeholder="Cabinet, syndic bénévole…"></label></div>' +
      '<label class="champ"><span>Résidence ou immeuble</span><input class="saisie" name="residence" required></label>' +
      '<div class="cols-form"><label class="champ"><span>Adresse</span><input class="saisie" name="adresse" required></label><label class="champ"><span>Code postal et ville</span><input class="saisie" name="ville" required placeholder="77000 Melun"></label></div>' +
      '<div class="si-rea cols-form"><label class="champ"><span>Places intérieures</span><input class="saisie" type="number" min="0" name="int" value="0"></label><label class="champ"><span>Places extérieures</span><input class="saisie" type="number" min="0" name="ext" value="0"></label></div>' +
      '<div class="si-rea cols-form"><label class="champ"><span>Assemblée générale</span><input class="saisie" type="date" name="ag"></label><label class="case"><input type="checkbox" name="prefi" checked><span>Avec préfinancement</span></label></div>' +
      '<div class="si-rac" hidden><label class="champ"><span>Demande client</span><input class="saisie" name="demande" placeholder="Passage de C5 triphasé en C4 400A"></label></div>' +
      '<div class="si-col cols-form" hidden><label class="champ"><span>Niveaux</span><input class="saisie" type="number" min="0" name="niveaux" value="5"></label><label class="champ"><span>Logements</span><input class="saisie" type="number" min="0" name="logements" value="15"></label></div>';
    ouvrirDlg('Nouvelle affaire', corps, 'Créer l’affaire', (fd) => {
      const type = fd.get('type');
      const champsReq = ['ref', 'residence', 'adresse', 'ville'];
      if (champsReq.some((k) => !String(fd.get(k) || '').trim())) return dlgErreur('Renseignez le numéro d’affaire, la résidence, l’adresse et la ville.'), false;
      if (db.affaires.some((a) => a.ref.toLowerCase() === String(fd.get('ref')).trim().toLowerCase())) return dlgErreur('Ce numéro d’affaire existe déjà.'), false;
      const a = {
        id: U.uid('a'), ref: String(fd.get('ref')).trim(), type: type, residence: String(fd.get('residence')).trim(), adresse: String(fd.get('adresse')).trim(), ville: String(fd.get('ville')).trim(),
        client: String(fd.get('client') || '').trim(), chargeId: me.id, techId: null, prefi: type === 'REA' && !!fd.get('prefi'), ag: type === 'REA' ? String(fd.get('ag') || '') : '',
        creeLe: U.now(), creeParId: me.id,
        data: S.store.nouvelleEtude(type, { client: String(fd.get('client') || ''), int: Number(fd.get('int')) || 0, ext: Number(fd.get('ext')) || 0, niveaux: Number(fd.get('niveaux')) || 0, logements: Number(fd.get('logements')) || 0, demande: String(fd.get('demande') || '') })
      };
      db.affaires.push(a);
      journal(a.id, 'Affaire créée');
      toast('Affaire ' + a.ref + ' créée. Planifiez maintenant la visite.');
      setTimeout(() => go(lien('affaire', [a.id])), 0);
    }, {
      onInput() {
        const f = dlg.querySelector('form'); if (!f) return;
        const ty = f.elements.namedItem('type').value;
        dlg.querySelectorAll('.si-rea').forEach((x) => { x.hidden = ty !== 'REA'; });
        dlg.querySelectorAll('.si-col').forEach((x) => { x.hidden = ty !== 'COL'; });
        dlg.querySelectorAll('.si-rac').forEach((x) => { x.hidden = ty !== 'RAC'; });
      }
    });
  }

  function dlgCloturer(vId) {
    const v = db.visites.find((x) => x.id === vId);
    const deb = v.debut ? U.hm(v.debut) : v.heure;
    const now = new Date(); const fin = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const corps = '<p class="small">Le compte rendu est horodaté et signé à votre nom (' + esc(me.prenom + ' ' + me.nom) + ').</p>' +
      '<div class="cols-form"><label class="champ"><span>Arrivée sur site</span><input class="saisie" type="time" name="debut" value="' + esc(deb) + '" required></label>' +
      '<label class="champ"><span>Départ</span><input class="saisie" type="time" name="fin" value="' + esc((v.date === U.today() ? fin : finHeure(v))) + '" required></label></div>' +
      '<label class="champ"><span>Personnes présentes</span><input class="saisie" name="presents" placeholder="Gardien, membre du conseil syndical…"></label>' +
      '<label class="champ"><span>Observations</span><textarea class="saisie" name="observations" rows="3" required placeholder="Ce qui a été relevé, cheminements validés…"></textarea></label>' +
      '<label class="champ"><span>Réserves ou points bloquants</span><textarea class="saisie" name="reserves" rows="2" placeholder="Laisser vide s’il n’y en a pas"></textarea></label>' +
      '<label class="case"><input type="checkbox" name="accesOk" checked><span>Accès conformes à la demande</span></label>';
    ouvrirDlg('Clôturer la visite', corps, 'Clôturer et enregistrer', (fd) => {
      if (!String(fd.get('observations') || '').trim()) return dlgErreur('Ajoutez au moins une observation.'), false;
      if (fd.get('fin') <= fd.get('debut')) return dlgErreur('L’heure de départ doit suivre l’heure d’arrivée.'), false;
      v.debut = U.stamp(v.date, fd.get('debut')); v.debutParId = v.debutParId || me.id;
      v.fin = U.stamp(v.date, fd.get('fin'));
      v.statut = 'realisee'; v.realiseeParId = me.id;
      v.cr = { presents: String(fd.get('presents') || '').trim(), observations: String(fd.get('observations')).trim(), reserves: String(fd.get('reserves') || '').trim(), accesOk: !!fd.get('accesOk') };
      journal(v.affaireId, 'Visite clôturée, compte rendu enregistré');
      toast('Visite clôturée. Le compte rendu est disponible dans Études et rapports.');
    });
  }

  function dlgReprise(verId) {
    const ver = db.versions.find((x) => x.id === verId);
    ouvrirDlg('Demander une reprise', '<p class="small">Le technicien verra votre commentaire en ouvrant la saisie. Il éditera ensuite l’indice ' + ind(ver.indice + 1) + '.</p><label class="champ"><span>Ce qu’il faut reprendre</span><textarea class="saisie" name="com" rows="4" required></textarea></label>', 'Demander la reprise', (fd) => {
      const c = String(fd.get('com') || '').trim();
      if (!c) return dlgErreur('Précisez ce qu’il faut reprendre.'), false;
      ver.statut = 'a_reprendre';
      ver.histo.push({ at: U.now(), userId: me.id, action: 'Reprise demandée', commentaire: c });
      journal(ver.affaireId, 'Reprise de l’étude ' + ind(ver.indice) + ' demandée');
      toast('Reprise demandée à ' + nomU(aff(ver.affaireId).techId) + '.');
    });
  }
  function confirmer(titre, texte, label, fn, danger) { ouvrirDlg(titre, '<p>' + texte + '</p>', label, fn, { danger: danger }); }

  /* ---------- Actions métier ---------- */
  function editer() {
    const a = saisieCtx.a, m = modele(a), K = m.calc(saisieCtx.ctx);
    if (K.errs) { toast('Corrigez d’abord ' + U.plural(K.errs, 'point bloquant') + '.', 'ko'); return; }
    const vs = versionsDe(a.id), last = vs.slice(-1)[0];
    let ver;
    if (last && last.statut === 'editee') {
      ver = last; ver.editeeLe = U.now(); ver.editeeParId = me.id;
      ver.histo.push({ at: ver.editeeLe, userId: me.id, action: 'Mise à jour avant validation' });
      journal(a.id, 'Étude ' + ind(ver.indice) + ' mise à jour');
    } else {
      ver = { id: U.uid('e'), affaireId: a.id, type: a.type, indice: (last ? last.indice : 0) + 1, statut: 'editee', editeeLe: U.now(), editeeParId: me.id, histo: [] };
      ver.histo.push({ at: ver.editeeLe, userId: me.id, action: 'Éditée' });
      db.versions.push(ver);
      journal(a.id, 'Étude ' + ind(ver.indice) + ' éditée');
    }
    ver.snap = { a: S.store.identite(a), d: U.clone(a.data) };
    persist();
    const enc = visitesDe(a.id).find((v) => v.statut === 'encours');
    toast('Étude ' + ind(ver.indice) + ' éditée et transmise pour validation.' + (enc ? ' Pensez à clôturer la visite.' : ''));
    go(lien('doc', [ver.id]));
  }

  function compresser(file, maxPx) {
    return new Promise((res, rej) => {
      const rd = new FileReader();
      rd.onerror = () => rej(new Error('Lecture impossible'));
      rd.onload = () => {
        const img = new Image();
        img.onerror = () => rej(new Error('Image illisible'));
        img.onload = () => {
          const max = maxPx || 1280, k = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res({ url: c.toDataURL('image/jpeg', 0.74), ratio: c.height / c.width });
        };
        img.src = rd.result;
      };
      rd.readAsDataURL(file);
    });
  }

  function telecharger(nom, contenu, type) {
    const b = new Blob([contenu], { type: type });
    const u = URL.createObjectURL(b);
    const l = document.createElement('a'); l.href = u; l.download = nom; document.body.appendChild(l); l.click(); l.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
  }

  function courriel(ver) {
    const a = aff(ver.affaireId);
    const sujet = 'Étude ' + modele(a).nom.replace('Étude ', '') + ' ' + ind(ver.indice) + ', ' + a.ref + ', ' + a.residence;
    const corps = 'Bonjour,\n\nVeuillez trouver ci-joint l’étude ' + ind(ver.indice) + ' de l’affaire ' + a.ref + ' (' + a.residence + ', ' + a.adresse + ', ' + a.ville + ').\n\n' +
      'Étude rédigée par ' + nomU(ver.editeeParId) + ' et validée par ' + nomU(ver.valideeParId || me.id) + '.\n\nCordialement,\n' + me.prenom + ' ' + me.nom + '\n' + me.fonction + ', CIRCET';
    window.location.href = 'mailto:?subject=' + encodeURIComponent(sujet) + '&body=' + encodeURIComponent(corps);
  }

  /* ---------- Partage d'une étude entre téléphone et ordinateur ---------- */
  function paquetAffaire(a) {
    const vis = db.visites.filter((v) => v.affaireId === a.id), vers = db.versions.filter((v) => v.affaireId === a.id), jr = db.journal.filter((j) => j.affaireId === a.id);
    const photos = {};
    (JSON.stringify([a.data, vers.map((v) => v.snap)]).match(/ph-[a-z0-9-]+/g) || []).forEach((id) => { if (db.photos[id]) photos[id] = db.photos[id]; });
    return { type: 'sonde-affaire', version: 3, exporteLe: U.now(), exporteParId: me.id, affaire: a, visites: vis, versions: vers, journal: jr, photos: photos };
  }
  async function partager(a) {
    journal(a.id, 'Étude partagée'); persist(); S.store.flush();
    const nom = 'JALON-' + a.ref.replace(/[^A-Za-z0-9-]+/g, '_') + '.json';
    const json = JSON.stringify(paquetAffaire(a));
    try {
      const f = new File([json], nom, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        await navigator.share({ files: [f], title: 'Étude ' + a.ref, text: 'Étude ' + a.ref + ', ' + a.residence + ' : à ouvrir dans JALON (Affaires, Importer une étude).' });
        toast('Étude partagée.'); return;
      }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    telecharger(nom, json, 'application/json');
    toast('Fichier de l’étude téléchargé : envoyez-le sur l’autre appareil puis importez-le dans Affaires.');
  }
  function importerAffaire(obj, taille) {
    try { S.store.controler(obj, 'etude', taille); } catch (err) { toast(err.message, 'ko'); return; }
    const a = obj.affaire;
    if (!a || !a.id || !a.data || !M[a.type]) { toast('Ce fichier d’étude est incomplet.', 'ko'); return; }
    /* Seules les photos utilisées par cette étude sont reprises, sans remplacer celles déjà présentes */
    const utiles = new Set(JSON.stringify([a.data, (obj.versions || []).map((v) => v.snap)]).match(/ph-[A-Za-z0-9_-]+/g) || []);
    const photos = {}; Object.keys(obj.photos || {}).forEach((k) => { if (utiles.has(k) && !db.photos[k]) photos[k] = obj.photos[k]; });
    obj.photos = photos;
    if (a.type === 'RAC') { S.store.normRac(a.data); (obj.versions || []).forEach((v) => { if (v.snap) S.store.normRac(v.snap.d); }); }
    const ex = db.affaires.find((x) => x.id === a.id || x.ref === a.ref);
    const fusion = () => {
      if (ex) {
        db.affaires.splice(db.affaires.indexOf(ex), 1);
        db.visites = db.visites.filter((v) => v.affaireId !== ex.id);
        db.versions = db.versions.filter((v) => v.affaireId !== ex.id);
        db.journal.forEach((j) => { if (j.affaireId === ex.id) j.affaireId = a.id; });
      }
      db.affaires.push(a);
      db.visites.push(...(obj.visites || []));
      db.versions.push(...(obj.versions || []));
      const vus = new Set(db.journal.map((j) => j.id));
      (obj.journal || []).forEach((j) => { if (!vus.has(j.id)) db.journal.push(j); });
      db.journal.sort((x, y) => (x.at < y.at ? -1 : 1));
      Object.assign(db.photos, obj.photos || {});
      journal(a.id, 'Étude importée sur cet appareil');
      persist(); toast('Étude ' + a.ref + ' importée.');
      setTimeout(() => go(lien('affaire', [a.id])), 0);
    };
    if (ex) confirmer('Remplacer l’étude', 'L’affaire ' + esc(a.ref) + ' existe déjà sur cet appareil' + (ex.modifieLe ? ' (modifiée le ' + U.frStamp(ex.modifieLe) + ')' : '') + '. Elle sera remplacée par la version reçue' + (a.modifieLe ? ', modifiée le ' + U.frStamp(a.modifieLe) : '') + '.', 'Remplacer par la version reçue', fusion);
    else { fusion(); render(); }
  }
  function imageLogo(file) {
    return new Promise((res, rej) => {
      const rd = new FileReader();
      rd.onerror = rej;
      rd.onload = () => { const img = new Image(); img.onerror = rej; img.onload = () => { const k = Math.min(1, 600 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/png')); }; img.src = rd.result; };
      rd.readAsDataURL(file);
    });
  }

  /* =====================================================================
     RENDU ET ÉVÉNEMENTS
     ===================================================================== */
  const VUES = { accueil: vAccueil, agenda: vAgenda, affaires: vAffaires, affaire: vAffaire, saisie: vSaisie, etudes: vEtudes, doc: vDoc, rapport: vRapport, pilotage: vPilotage, profil: vProfil };
  const TITRES = { accueil: 'Accueil', agenda: 'Agenda', affaires: 'Affaires', affaire: 'Affaire', saisie: 'Saisie', etudes: 'Études et rapports', doc: 'Étude', rapport: 'Compte rendu', pilotage: 'Pilotage', profil: 'Profil' };

  function render() {
    if (VITRINE) return;
    const r = route();
    document.body.classList.toggle('desk', mqDesk.matches);
    if (!me) { app.innerHTML = vConnexion(); document.title = 'JALON by Astridsen'; if (ENCADRE) window.parent.postMessage({ jalon: 'hash', hash: location.hash }, '*'); return; }
    if (r.name !== 'saisie') saisieCtx = null;
    let html;
    try { html = (VUES[r.name] || vAccueil)(r); }
    catch (e) { console.error(e); html = '<div class="page">' + tete('Une erreur est survenue', 'Rechargez la page. Si le problème persiste, exportez vos données depuis votre profil.', btnLien('Retour à l’agenda', '#/agenda', 'secondaire')) + '</div>'; }
    app.innerHTML = shell(r, html);
    if (S.annot) S.annot.ajuster(app);
    const pon = app.querySelector('.sec-puces .on'); if (pon) { const nv = pon.parentNode; nv.scrollLeft = pon.getBoundingClientRect().left - nv.getBoundingClientRect().left + nv.scrollLeft - 16; }
    document.title = (TITRES[r.name] || 'Accueil') + ' · JALON by Astridsen';
    if (ENCADRE) window.parent.postMessage({ jalon: 'hash', hash: location.hash }, '*');
  }
  function renderKeep() {
    setTimeout(() => {
      const ae = document.activeElement, id = ae && ae.id, y = window.scrollY;
      const ap = document.getElementById('apercu'), ys = ap ? ap.scrollTop : 0;
      render();
      if (id) { const el = document.getElementById(id); if (el) el.focus({ preventScroll: true }); }
      window.scrollTo(0, y);
      const ap2 = document.getElementById('apercu'); if (ap2) ap2.scrollTop = ys;
    }, 0);
  }

  let toastT = null;
  function toast(msg, ton) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.className = 'toast' + (ton ? ' ' + ton : ''); t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 4200);
  }
  S.store.onError(() => toast('La mémoire de l’appareil est pleine : exportez une sauvegarde puis supprimez des photos.', 'ko'));

  document.addEventListener('click', (e) => {
    const goEl = e.target.closest('tr[data-go]');
    if (goEl && !e.target.closest('a,button')) { go(goEl.dataset.go); return; }
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled || b.tagName === 'INPUT') return;
    const act = b.dataset.act;
    if (act === 'fermerDlg') { fermerDlg(); return; }
    if (act === 'guide') { lancerGuide(b.dataset.g); return; }
    if (act === 'format') { if (b.getAttribute('aria-pressed') !== 'true') changerFormat(b.dataset.f, VITRINE ? vitrineHash : null); return; }
    if (act === 'vitrineGuide') { const f = document.getElementById('tel-app'); if (f && f.contentWindow) f.contentWindow.postMessage({ jalon: 'guide', g: b.dataset.g }, '*'); return; }
    if (act === 'connexion') { me = user(b.dataset.id); S.store.setUser(me.id); if (!location.hash || location.hash === '#/profil') location.hash = '#/accueil'; render(); window.scrollTo(0, 0); toast('Connecté en tant que ' + me.prenom + ' ' + me.nom + '.'); return; }
    if (act === 'deconnexion') { me = null; S.store.setUser(null); render(); return; }
    if (act === 'planifier') { dlgPlanifier({ affaire: b.dataset.affaire, visite: b.dataset.visite, date: b.dataset.date, tech: b.dataset.tech }); return; }
    if (act === 'nouvelleAffaire') { dlgNouvelleAffaire(); return; }
    if (act === 'annulerVisite') {
      const v = db.visites.find((x) => x.id === b.dataset.visite);
      confirmer('Annuler la visite', 'La visite du ' + U.frDate(v.date, 'jour') + ' à ' + hh(v.heure) + ' sera retirée de l’agenda de ' + esc(nomU(v.techId)) + '.', 'Annuler la visite', () => { v.statut = 'annulee'; journal(v.affaireId, 'Visite du ' + U.frDate(v.date, 'court') + ' annulée'); toast('Visite annulée.'); }, true);
      return;
    }
    if (act === 'demarrer') {
      const v = db.visites.find((x) => x.id === b.dataset.visite);
      v.statut = 'encours'; v.debut = U.now(); v.debutParId = me.id;
      if (v.date !== U.today()) { journal(v.affaireId, 'Visite avancée au ' + U.frDate(U.today(), 'court')); v.date = U.today(); }
      journal(v.affaireId, 'Visite démarrée'); persist(); render(); toast('Visite démarrée à ' + U.hm(v.debut).replace(':', 'h') + '.');
      return;
    }
    if (act === 'cloturer') { dlgCloturer(b.dataset.visite); return; }
    if (act === 'editer') { editer(); return; }
    if (act === 'valider' || act === 'envoyer') {
      const ver = db.versions.find((x) => x.id === b.dataset.version);
      if (act === 'valider') {
        ver.statut = 'validee'; ver.valideeLe = U.now(); ver.valideeParId = me.id; ver.histo.push({ at: ver.valideeLe, userId: me.id, action: 'Validée' });
        journal(ver.affaireId, 'Étude ' + ind(ver.indice) + ' validée'); persist(); render(); toast('Étude ' + ind(ver.indice) + ' validée. Elle peut partir chez Enedis.');
      } else {
        confirmer('Envoyer à Enedis', 'L’étude ' + ind(ver.indice) + ' sera marquée comme envoyée, à votre nom. Votre messagerie s’ouvre ensuite avec un message prêt : joignez-y le PDF (bouton Imprimer ou PDF).', 'Marquer comme envoyée', () => {
          ver.statut = 'envoyee'; ver.envoyeeLe = U.now(); ver.envoyeeParId = me.id; ver.histo.push({ at: ver.envoyeeLe, userId: me.id, action: 'Envoyée à Enedis' });
          journal(ver.affaireId, 'Étude ' + ind(ver.indice) + ' envoyée à Enedis'); toast('Étude ' + ind(ver.indice) + ' envoyée.');
          setTimeout(() => courriel(ver), 300);
        });
      }
      return;
    }
    if (act === 'reprise') { dlgReprise(b.dataset.version); return; }
    if (act === 'courriel') { courriel(db.versions.find((x) => x.id === b.dataset.version)); return; }
    if (act === 'imprimer') { const t0 = document.title; document.title = b.dataset.titre || t0; window.print(); setTimeout(() => { document.title = t0; }, 500); return; }
    if (act === 'exporter') { S.store.flush(); telecharger('JALON-sauvegarde-' + U.today() + '.json', JSON.stringify(db), 'application/json'); toast('Sauvegarde exportée.'); return; }
    if (act === 'reinit') { confirmer('Remettre la démo à zéro', 'Toutes les affaires, visites, études et photos de cet appareil seront remplacées par le jeu de démonstration.', 'Tout remettre à zéro', () => { db = S.store.reset(); toast('Démo remise à zéro.'); illustrations(); }, true); return; }

    if (act === 'partager') { partager(aff(b.dataset.affaire)); return; }
    if (act === 'vuNouveau') { try { localStorage.setItem('jalon.nouveau.2.7', '1'); } catch (e) { /* ignoré */ } render(); return; }
    if (act === 'delLogo') { delete db.reglages[b.dataset.k]; persist(); render(); return; }

    /* Actions de saisie */
    if (!saisieCtx) return;
    const ctx = saisieCtx.ctx, m = modele(saisieCtx.a);
    if (!canSaisir(saisieCtx.a)) return;
    if (act === 'step') { const v = Number(getP(ctx, b.dataset.path)) + Number(b.dataset.d); setP(ctx, b.dataset.path, Math.max(0, v)); persist(); renderKeep(); return; }
    if (act === 'set') { setP(ctx, b.dataset.path, b.dataset.v); persist(); renderKeep(); return; }
    if (act === 'annoter') {
      const o = getP(ctx, b.dataset.path), a = saisieCtx.a, schema = b.dataset.mode === 'schema' || !!b.dataset.schema || !o.photo;
      S.annot.ouvrir({
        titre: b.dataset.titre || 'Annoter', src: o.photo ? db.photos[o.photo] : null, ratio: o.ratio, annots: o.annots, schema: schema,
        mode: b.dataset.mode || (schema ? 'schema' : 'projete'), etat: b.dataset.etat || 'projete',
        onSave: (res) => { o.annots = res; journal(a.id, (schema ? 'Schéma dessiné' : 'Photo annotée') + (b.dataset.titre ? ' (' + b.dataset.titre + ')' : '')); persist(); renderKeep(); toast('Annotations enregistrées.'); }
      });
      return;
    }
    if (act === 'signer') {
      const k = b.dataset.k, a = saisieCtx.a, lib = b.dataset.lib;
      S.annot.signer({
        titre: 'Signature, ' + lib, nom: k === 'be' ? me.prenom + ' ' + me.nom : '',
        onSave: (url, nom) => { ctx.d.signatures[k] = { img: rangerImage(url), nom: nom, at: U.now() }; journal(a.id, 'Signature ajoutée (' + lib + (nom ? ', ' + nom : '') + ')'); persist(); renderKeep(); toast('Signature enregistrée.'); }
      });
      return;
    }
    if (act === 'delPhoto') {
      const l = ctx.d.photos[b.dataset.rep] || []; const i = l.indexOf(b.dataset.id);
      if (i >= 0) l.splice(i, 1);
      journal(saisieCtx.a.id, 'Photo supprimée (' + b.dataset.rep + ')'); persist(); renderKeep(); return;
    }
    if (m.actions[act]) { m.actions[act](ctx, b); persist(); renderKeep(); }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset && t.dataset.filtre === 'affaires') {
      rechAffaires = t.value;
      const l = document.getElementById('liste-affaires');
      if (l) l.innerHTML = lignesAffaires(affairesFiltrees(route().q));
      return;
    }
    if (!saisieCtx || !t.dataset || !t.dataset.bind || t.dataset.type || t.tagName === 'SELECT') return;
    if (!canSaisir(saisieCtx.a)) return;
    setP(saisieCtx.ctx, t.dataset.bind, t.value);
    persist();
    rafraichirApercu();
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset && t.dataset.nav) {
      const r = route(); const q = {}; r.q.forEach((v, k) => { q[k] = v; }); q[t.dataset.nav] = t.value;
      go(lien(r.name, r.args, q)); return;
    }
    if (t.dataset && t.dataset.act === 'importer' && t.files && t.files[0]) {
      const taille = t.files[0].size;
      if (taille > 300 * 1024 * 1024) { toast('Fichier refusé : trop volumineux.', 'ko'); t.value = ''; return; }
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const obj = JSON.parse(rd.result);
          if (obj && obj.type === 'sonde-affaire') { importerAffaire(obj, taille); return; }
          db = S.store.importer(obj, taille); S.store.save(db); me = user(me.id) || db.users[0]; S.store.setUser(me.id); render(); toast('Sauvegarde importée.');
        } catch (err) { toast(err.message && err.message.indexOf('JSON') < 0 ? err.message : 'Ce fichier n’est pas une étude ou une sauvegarde JALON.', 'ko'); }
        t.value = '';
      };
      rd.readAsText(t.files[0]);
      return;
    }
    if (t.dataset && t.dataset.logo && t.files && t.files[0]) {
      imageLogo(t.files[0]).then((url) => { db.reglages = db.reglages || {}; db.reglages[t.dataset.logo] = rangerImage(url); persist(); render(); toast('Logo enregistré.'); }).catch(() => toast('Image illisible.', 'ko'));
      return;
    }
    if (!saisieCtx || !canSaisir(saisieCtx.a)) return;
    if (t.dataset && t.dataset.photo && t.files && t.files.length) {
      const ctx = saisieCtx.ctx, path = t.dataset.path, mode = t.dataset.photo, a = saisieCtx.a, fichiers = Array.from(t.files);
      toast(fichiers.length > 1 ? 'Préparation de ' + fichiers.length + ' photos…' : 'Préparation de la photo…');
      Promise.all(fichiers.map((f) => compresser(f, 1600))).then((res) => {
        res.forEach((r) => {
          const id = U.uid('ph'); db.photos[id] = r.url;
          if (mode === 'set') { const o = getP(ctx, path); o.photo = id; o.ratio = r.ratio; o.annots = o.annots || []; return; }
          const L = getP(ctx, path), premiere = /existant$/.test(path) && !L.length;
          L.push({ id: U.uid('vu'), photo: id, ratio: r.ratio, lieu: '', annots: [], adresse: premiere, demande: premiere, bandeau: '', pleine: false, nouvellePage: false });
        });
        t.value = '';
        journal(a.id, U.plural(res.length, 'photo') + ' ajoutée' + (res.length > 1 ? 's' : '') + (/existant$/.test(path) ? ' (existant)' : /projete$/.test(path) ? ' (projeté)' : ''));
        persist(); renderKeep();
        toast(/existant$/.test(path) ? U.plural(res.length, 'photo') + ' ajoutée' + (res.length > 1 ? 's' : '') + '. Touchez « Écrire et dessiner » pour identifier l’existant.' : U.plural(res.length, 'photo') + ' ajoutée' + (res.length > 1 ? 's' : '') + '. Touchez « Dessiner câbles et coffrets » pour tracer les travaux.');
      }).catch((err) => toast('Photo non ajoutée : ' + err.message, 'ko'));
      return;
    }
    if (t.dataset && t.dataset.rep && t.files && t.files.length) {
      const rep = t.dataset.rep, d = saisieCtx.ctx.d, a = saisieCtx.a;
      Promise.all(Array.from(t.files).map(compresser)).then((urls) => {
        urls.forEach((u) => { const id = U.uid('ph'); db.photos[id] = u.url; (d.photos[rep] = d.photos[rep] || []).push(id); });
        journal(a.id, U.plural(urls.length, 'photo') + ' ajoutée' + (urls.length > 1 ? 's' : '') + ' (' + rep + ')');
        persist(); renderKeep(); toast(U.plural(urls.length, 'photo') + ' ajoutée' + (urls.length > 1 ? 's' : '') + ' au repère ' + rep + '.');
      }).catch((err) => toast('Photo non ajoutée : ' + err.message, 'ko'));
      return;
    }
    if (!t.dataset || !t.dataset.bind) return;
    const ctx = saisieCtx.ctx;
    if (t.dataset.type === 'bool') setP(ctx, t.dataset.bind, t.checked);
    else if (t.dataset.type === 'num') { const x = parseFloat(String(t.value).replace(',', '.')); setP(ctx, t.dataset.bind, isNaN(x) || x < 0 ? 0 : x); }
    else { setP(ctx, t.dataset.bind, t.value); if (t.tagName !== 'SELECT') { persist(); rafraichirApercu(); return; } }
    persist();
    renderKeep();
  });

  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); const c = document.getElementById('contenu'); if (c) c.focus({ preventScroll: true }); });
  const onMq = () => render();
  [mqDesk, mqWide].forEach((mq) => { if (mq.addEventListener) mq.addEventListener('change', onMq); else mq.addListener(onMq); });
  window.addEventListener('pagehide', () => S.store.flush());
  window.addEventListener('beforeprint', () => document.querySelectorAll('.papier details').forEach((d) => { d.open = true; }));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') S.store.flush(); });

  /* Démarrage */
  const uid0 = S.store.getUser();
  me = uid0 ? user(uid0) : null;
  /* Demande au navigateur de ne pas effacer les photos quand l'appareil manque de place */
  try { if (!VITRINE && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* ignoré */ }
  if (VITRINE) vitrine();
  else {
    app.innerHTML = '<p class="chargement">Chargement de JALON…</p>';
    S.store.pret(db).then(render, render).then(() => { if (S.store.alerte()) toast(S.store.alerte(), 'ko'); illustrations(); });
  }
  /* Illustrations de la démo chargées en arrière-plan : l'écran est réaffiché quand elles arrivent,
     sauf pendant un dessin ou une visite guidée (elles apparaîtront à l'écran suivant) */
  function illustrations() {
    const base = db;
    S.store.imagesDemo(base).then((n) => {
      if (!n || base !== db) return;
      S.store.save(db);
      if (!document.querySelector('.annot') && !(S.guide && S.guide.actif())) renderKeep();
    }, () => {});
  }
  /* Un autre onglet a enregistré : on reprend ses données plutôt que de les écraser */
  window.addEventListener('storage', (e) => {
    if (VITRINE || e.key !== S.store.KEY || e.newValue == null) return;
    if (document.querySelector('.annot') || (S.guide && S.guide.actif())) return;
    db = S.store.recharger();
    S.store.pret(db, true).then(() => { if (me) me = user(me.id); renderKeep(); });
  });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) && !ENCADRE) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }
})();
