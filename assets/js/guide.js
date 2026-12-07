/* © 2026 Astridsen. Tous droits réservés. Logiciel confidentiel, toute copie, modification, diffusion ou rétro-ingénierie est interdite sans accord écrit d'Astridsen. */
/* JALON by Astridsen : visites guidées.
   « presentation » : tour rapide de l'outil pour une démonstration (change d'écran et de profil tout seul).
   « technicien » : accompagne un technicien pas à pas pour éditer sa première étude raccordement. */
(function () {
  'use strict';
  const S = window.SONDE, esc = S.util.esc;
  let G = null;

  /* ---------- Les deux parcours ---------- */
  function presentation(A) {
    const db = A.db();
    const envoyee = db.versions.find((v) => v.statut === 'envoyee');
    const affEnv = envoyee ? envoyee.affaireId : (db.affaires[0] || {}).id;
    const rac = db.affaires.find((a) => a.type === 'RAC' && a.techId === 'kb') || db.affaires.find((a) => a.type === 'RAC');
    const etapes = [
      { user: 'sd', route: '#/accueil', titre: 'JALON by Astridsen', texte: 'L’outil d’études terrain de vos équipes : de la planification de la visite à l’envoi de l’étude à Enedis, sur téléphone comme sur PC. Deux minutes pour en faire le tour.' },
      { user: 'sd', route: '#/accueil', cible: '.groupe', titre: 'Un accueil par profil', texte: 'Chaque profil voit d’abord ce qu’il a à faire. Ici la chargée d’affaires : planifier, valider, envoyer, avec une pastille dès que quelque chose attend.' },
      { user: 'sd', route: '#/agenda', cible: '.semaine, .sem-bande', titre: 'L’agenda des techniciens', texte: 'Les visites de chaque technicien, au jour ou à la semaine. On planifie une visite avec sa date, son heure et son technicien ; JALON signale les chevauchements.' },
      { user: 'sd', route: affEnv ? '#/affaire/' + affEnv : '#/affaires', cible: '.fil-panneau', titre: 'Le fil de chaque affaire', texte: 'Planification, visite, étude, validation, envoi : on voit où en est chaque affaire et, plus bas, qui a fait quoi et quand.' },
      { user: 'kb', route: '#/accueil', cible: '.groupe', titre: 'Côté technicien', texte: 'Le technicien retrouve sa prochaine visite, l’itinéraire et la photo chantier en un geste. JALON fonctionne aussi sans réseau, en sous-sol.' }
    ];
    if (rac) {
      etapes.push({ user: 'kb', route: '#/saisie/' + rac.id + '/existant', cible: '.trombone', titre: 'Les photos, avec le trombone', texte: 'Le technicien ajoute autant de photos qu’il veut. La première porte automatiquement le numéro d’affaire et l’adresse du projet ; il écrit et dessine ensuite sur chaque photo.' });
      etapes.push({ user: 'kb', route: '#/saisie/' + rac.id + '/schemas', ouvrir: '[data-act="annoter"][data-etat="projete"]', cible: '.annot-outils', editeur: true, titre: 'Le synoptique, dessiné au doigt', texte: 'Symboles (S35, SPCM, CCPC, Linky, C4, ECP…), câbles avec leur type et leur longueur, textes, traits, ronds et carrés. Ce qui est « à poser » remplit seul la sortie matériel avec les codes SERVAL.' });
    }
    if (envoyee) etapes.push({ user: 'sd', route: '#/doc/' + envoyee.id, cible: '.doc-papier', titre: 'L’étude générée', texte: 'L’étude sort au format attendu, prête à imprimer en PDF. Elle est validée par la chargée d’affaires puis envoyée à Enedis, souvent le jour même de la visite.' });
    etapes.push({ user: 'sd', route: '#/pilotage', cible: '.kpis', titre: 'Le pilotage en temps réel', texte: 'Délai entre visite et envoi, part des études envoyées le jour de la visite, activité par technicien et points d’attention.' });
    etapes.push({ user: 'sd', route: '#/accueil', titre: 'À vous de jouer', texte: 'Pour former un technicien, lancez le guide « Ma première étude » : il l’accompagne pas à pas sur sa propre étude.', fin: true });
    return etapes;
  }

  function technicien(A) {
    const db = A.db(), moi = A.me();
    const ouverte = (a) => a.type === 'RAC' && ['envoyee', 'avalider', 'validee'].indexOf(A.etat(a)) < 0;
    const neuve = (a) => ouverte(a) && A.versionsDe(a.id).length === 0;
    const tech = (u) => u && u.role === 'tech';
    /* On prend de préférence une étude jamais éditée du technicien connecté, sinon celle d'un autre technicien (le guide se connecte alors à son nom) */
    const rac = (tech(moi) && (db.affaires.find((a) => a.techId === moi.id && neuve(a)) || db.affaires.find((a) => a.techId === moi.id && ouverte(a)))) ||
      db.affaires.find((a) => a.techId === 'kb' && neuve(a)) || db.affaires.find(neuve) || db.affaires.find(ouverte);
    if (!rac) { A.toast('Toutes les études raccordement de la démo sont éditées. Remettez la démo à zéro depuis votre profil pour relancer le guide.', 'ko'); return null; }
    const uid = rac.techId, id = rac.id, nv0 = A.versionsDe(id).length;
    const d = () => (A.db().affaires.find((a) => a.id === id) || {}).data || { existant: [], projete: [] };
    const visite = () => A.visitesDe(id).find((v) => v.statut === 'encours' || v.statut === 'realisee');
    const editeur = () => !!document.querySelector('.annot:not(.signature)');
    const dessins = () => document.querySelectorAll('#annot-svg .calque [data-i]').length > 0;
    const photoEx = () => d().existant.length > 0, photoPr = () => d().projete.length > 0;
    const sansPhoto = 'Il n’y a pas encore de photo : touchez d’abord le trombone pour en ajouter une.';
    return [
      { user: uid, route: '#/accueil', titre: 'Votre première étude', texte: 'Nous allons éditer ensemble l’étude raccordement « ' + esc(rac.residence) + ' ». Faites chaque geste : le guide avance tout seul quand c’est fait. « Passer » permet d’avancer sans le faire.' },
      { user: uid, route: '#/saisie/' + id, cible: '[data-act="demarrer"], .bandeau.actif, .bandeau.fait', titre: 'Démarrer la visite', texte: 'Arrivé sur place, touchez « Démarrer la visite ». L’heure d’arrivée est enregistrée à votre nom.', attendre: () => !!visite(), aFaire: 'Touchez « Démarrer la visite ».' },
      { user: uid, route: '#/saisie/' + id + '/garde', cible: '#f-a-adresse', titre: 'Vérifier le dossier', texte: 'Contrôlez le numéro d’affaire, l’adresse et les intervenants. Ils sont repris automatiquement dans toute l’étude.' },
      { user: uid, route: '#/saisie/' + id + '/existant', cible: '.trombone', titre: 'Photographier l’existant', texte: 'Touchez le trombone : prenez d’abord la façade, puis les équipements existants (colonne, coffrets, comptage). Vous pouvez en ajouter autant que vous voulez.', attendre: photoEx, aFaire: 'Ajoutez au moins une photo avec le trombone.' },
      { user: uid, route: '#/saisie/' + id + '/existant', cible: () => photoEx() ? '[data-act="annoter"][data-mode="existant"]' : '.trombone', titre: 'Écrire sur la photo', texte: () => photoEx() ? 'Touchez « Écrire et dessiner » sous une photo pour l’annoter.' : sansPhoto, attendre: editeur, aFaire: () => photoEx() ? 'Touchez « Écrire et dessiner ».' : 'Ajoutez une photo avec le trombone.' },
      { editeur: true, route: '#/saisie/' + id + '/existant', ouvrir: '[data-act="annoter"][data-mode="existant"]', cible: '[data-outil="legende"]', titre: 'Nommer les équipements', texte: () => photoEx() ? 'Avec l’outil « Écrire », touchez la photo et écrivez ce que vous voyez. Pour une flèche, partez de l’équipement et glissez jusqu’à l’endroit du texte.' : sansPhoto, attendre: dessins, aFaire: () => photoEx() ? 'Touchez la photo et écrivez « SPCM 400A ».' : 'Revenez en arrière avec « Précédent » et ajoutez une photo.' },
      { editeur: true, route: '#/saisie/' + id + '/existant', ouvrir: '[data-act="annoter"][data-mode="existant"]', cible: '[data-outil="rond"]', titre: 'Entourer, souligner', texte: () => photoEx() ? 'Rond, carré, trait, flèche, repère numéroté : entourez ce qui compte et choisissez la couleur en bas.' : sansPhoto, attendre: () => photoEx() && !editeur(), aFaire: 'Entourez un équipement, puis touchez « Terminer » en haut.' },
      { user: uid, route: '#/saisie/' + id + '/existant', cible: () => photoEx() ? '[data-act="versProjete"]' : '.trombone', titre: 'Préparer le projeté', texte: () => photoEx() ? 'Pour dessiner les travaux, reprenez une photo de l’existant en projeté : elle est recopiée sans vos textes. Vous pouvez aussi ajouter de nouvelles photos dans « Photos projeté ».' : sansPhoto, attendre: photoPr, aFaire: () => photoEx() ? 'Touchez « Reprendre en projeté ».' : 'Ajoutez une photo avec le trombone.' },
      { user: uid, route: '#/saisie/' + id + '/projete', cible: () => photoPr() ? '[data-act="annoter"][data-mode="projete"]' : '.trombone', titre: 'Dessiner les travaux', texte: 'Sur le projeté : câbles en rouge au trait, coffrets à poser avec le bouton « Coffrets », croix sur ce qui est déposé, repères numérotés. La case libre, en bas, reçoit toutes vos informations.' },
      { user: uid, route: '#/saisie/' + id + '/schemas', cible: '[data-act="annoter"][data-etat="projete"]', titre: 'Le synoptique', texte: 'Dessinez le synoptique projeté : « Symboles » pour les équipements, « Câble » pour les liaisons (type et longueur). Ce qui est « à poser » remplit la sortie matériel.' },
      { user: uid, route: '#/saisie/' + id + '/materiel', cible: '.materiel', titre: 'La sortie matériel', texte: 'Les quantités « auto » viennent de votre synoptique, avec leurs codes SERVAL. Ajoutez au besoin une quantité à la main.' },
      { user: uid, route: '#/saisie/' + id + '/signatures', cible: '[data-act="signer"][data-k="be"]', titre: 'Signer', texte: 'Signez avec le doigt au nom du bureau d’études. Le client et Enedis peuvent signer sur votre téléphone s’ils sont présents.' },
      { user: uid, route: '#/saisie/' + id, cible: () => visite() ? '.barre-action [data-act="editer"], #apercu [data-act="editer"]' : '[data-act="demarrer"]', titre: 'Éditer l’étude',
        texte: () => visite() ? 'Touchez « Éditer l’étude » : elle part en validation chez votre chargé d’affaires. S’il manque quelque chose d’obligatoire, le bouton vous l’indique.' : 'La visite n’est pas démarrée : touchez d’abord « Démarrer la visite », le bouton « Éditer l’étude » s’activera ensuite.',
        attendre: () => A.versionsDe(id).length > nv0, aFaire: () => visite() ? 'Touchez « Éditer l’étude ».' : 'Touchez « Démarrer la visite », puis « Éditer l’étude ».' },
      { user: uid, route: '#/affaire/' + id, cible: '.page-titre .actions', titre: 'Bravo, c’est fait', texte: 'Pensez à clôturer la visite avant de partir. « Partager l’étude » l’envoie sur votre PC pour la reprendre au bureau si besoin.', fin: true }
    ];
  }

  /* ---------- Moteur ---------- */
  const val = (x) => (typeof x === 'function' ? x() : x);
  function lancer(nom) {
    const A = S.app;
    if (G) quitter();
    const etapes = nom === 'presentation' ? presentation(A) : technicien(A);
    if (!etapes || !etapes.length) return;
    G = { nom: nom, etapes: etapes, i: 0, userInit: A.me() ? A.me().id : null, el: null, tick: null, attente: null, minuteurs: [], transition: false, jeton: 0 };
    G.el = document.createElement('div');
    G.el.id = 'guide'; G.el.className = 'guide';
    G.el.innerHTML = '<div class="guide-voile"></div><div class="guide-spot"></div><div class="guide-bulle" role="dialog" aria-live="polite"></div>';
    document.body.appendChild(G.el);
    G.el.querySelector('.guide-bulle').addEventListener('click', clic);
    document.addEventListener('keydown', clavier);
    aller(0);
  }
  function plusTard(f, ms) { const g = G, t = setTimeout(() => { if (G === g) f(); }, ms); G.minuteurs.push(t); }
  function arreter() { if (!G) return; clearInterval(G.tick); clearInterval(G.attente); G.minuteurs.forEach(clearTimeout); G.minuteurs = []; }
  const editeurOuvert = () => !!document.querySelector('.annot:not(.signature)');
  /* Ferme l'éditeur sans question : on garde les dessins du technicien, rien n'est enregistré pendant la présentation */
  function fermerEditeur() {
    if (!editeurOuvert() || !S.annot.fermerAuto) return Promise.resolve(false);
    return S.annot.fermerAuto(G.nom !== 'presentation');
  }
  function aller(i) {
    if (!G) return;
    const A = S.app;
    arreter();
    G.i = Math.max(0, Math.min(G.etapes.length - 1, i));
    G.transition = true;
    const e = G.etapes[G.i], jeton = ++G.jeton, g = G;
    bulle(e, false, true);
    const ok = () => G === g && G.jeton === jeton;
    const fermer = !e.editeur || (e.ouvrir && !document.querySelector(e.ouvrir) && editeurOuvert()) ? fermerEditeur() : Promise.resolve(false);
    fermer.then(() => {
      if (!ok()) return;
      let delai = 60;
      if (e.user && (!A.me() || A.me().id !== e.user)) { A.setUser(e.user); delai += 250; }
      if (e.route && location.hash !== e.route && !(e.editeur && editeurOuvert())) {
        /* replace : la visite guidée ne remplit pas l'historique du navigateur */
        location.replace(e.route); delai += 350;
      }
      plusTard(() => {
        if (e.ouvrir && !editeurOuvert()) { const b = document.querySelector(e.ouvrir); if (b) { b.click(); plusTard(afficher, 350); return; } }
        afficher();
      }, delai);
    });
  }
  function cible(e) {
    const sels = val(e.cible);
    if (!sels) return null;
    /* Les sélecteurs sont essayés dans l'ordre où ils sont écrits */
    const visible = (n) => { const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    for (const sel of sels.split(',')) { const n = Array.from(document.querySelectorAll(sel.trim())).find(visible); if (n) return n; }
    return null;
  }
  function afficher() {
    if (!G) return;
    G.transition = false;
    const e = G.etapes[G.i], c = cible(e);
    if (c && !e.editeur) c.scrollIntoView({ block: c.getBoundingClientRect().height > window.innerHeight * 0.5 ? 'start' : 'center' });
    const fait = !!(e.attendre && e.attendre());
    bulle(e, fait);
    placer();
    G.tick = setInterval(placer, 150);
    if (e.attendre && !fait) {
      let dernier = '';
      G.attente = setInterval(() => {
        if (!G || G.etapes[G.i] !== e) return;
        if (e.attendre()) { clearInterval(G.attente); bulle(e, true); plusTard(() => aller(G.i + 1), 1100); return; }
        /* Le texte peut dépendre de ce qui a été fait (photo ajoutée, visite démarrée…) */
        const t = val(e.aFaire) + val(e.texte);
        if (dernier && t !== dernier) bulle(e, false);
        dernier = t;
      }, 400);
    }
  }
  function bulle(e, fait, attente) {
    const b = G.el.querySelector('.guide-bulle'), n = G.etapes.length, i = G.i;
    const titreGuide = G.nom === 'presentation' ? 'Visite guidée' : 'Ma première étude';
    const aFaire = val(e.aFaire);
    b.classList.toggle('compacte', !!e.editeur);
    b.classList.toggle('attente', !!attente);
    b.classList.toggle('geste', !!aFaire);
    b.innerHTML = '<div class="guide-tete"><span>' + titreGuide + ', ' + (i + 1) + ' sur ' + n + '</span><button type="button" class="guide-x" data-g="quitter" aria-label="Quitter la visite guidée">✕</button></div>' +
      '<div class="guide-prog"><i style="width:' + Math.round((i + 1) / n * 100) + '%"></i></div>' +
      '<h3>' + e.titre + '</h3><p class="guide-texte">' + val(e.texte) + '</p>' +
      (aFaire ? '<p class="guide-afaire' + (fait ? ' fait' : '') + '">' + (fait ? '✓ C’est fait' : 'À vous : ' + esc(aFaire)) + '</p>' : '') +
      '<div class="guide-b">' + (i > 0 ? '<button type="button" class="btn discret petit" data-g="prec">Précédent</button>' : '<span></span>') +
      (e.fin && G.nom === 'presentation' ? '<button type="button" class="btn secondaire petit" data-g="tech">Guide technicien</button>' : '') +
      '<button type="button" class="btn primaire petit" data-g="suiv">' + (i === n - 1 ? 'Terminer' : (e.attendre && !fait ? 'Passer' : 'Suivant')) + '</button></div>';
  }
  function placer() {
    if (!G) return;
    const e = G.etapes[G.i], c = cible(e), spot = G.el.querySelector('.guide-spot'), voile = G.el.querySelector('.guide-voile'), b = G.el.querySelector('.guide-bulle');
    const mobile = window.innerWidth < 1024, ed = !!document.querySelector('.annot');
    G.el.classList.toggle('sur-editeur', ed);
    /* Le guide s'efface pendant qu'on écrit un texte, qu'on signe ou qu'une fenêtre est ouverte */
    const masque = !!document.querySelector('.annot-saisie, .annot.signature, dialog[open]');
    G.el.classList.toggle('masque', masque);
    if (masque) return;
    if (c) {
      const r = c.getBoundingClientRect(), m = 8, H = window.innerHeight;
      /* Le cadre reste dans l'écran même pour un élément très haut (document, liste de matériel) */
      const top = Math.max(4, r.top - m), bas = Math.min(H - 4, r.bottom + m);
      spot.style.display = bas - top > 8 ? 'block' : 'none'; voile.style.display = bas - top > 8 ? 'none' : 'block';
      spot.style.left = (r.left - m) + 'px'; spot.style.top = top + 'px'; spot.style.width = (r.width + 2 * m) + 'px'; spot.style.height = Math.max(0, bas - top) + 'px';
      const haut = (top + bas) / 2 < H / 2, grand = bas - top > H * 0.55;
      if (mobile || ed) {
        if (mobile) { b.style.left = '12px'; b.style.right = '12px'; b.style.width = 'auto'; }
        else { const w = 560; b.style.width = w + 'px'; b.style.right = 'auto'; b.style.left = Math.round((window.innerWidth - w) / 2) + 'px'; }
        if (ed) { b.style.top = '64px'; b.style.bottom = 'auto'; }
        else if (haut || grand) { b.style.top = 'auto'; b.style.bottom = (mobile ? 84 : 16) + 'px'; } else { b.style.bottom = 'auto'; b.style.top = '72px'; }
      } else {
        const w = 400, bh = b.offsetHeight || 220;
        b.style.width = w + 'px'; b.style.right = 'auto'; b.style.bottom = 'auto';
        if (grand) { b.style.left = Math.max(16, Math.min(window.innerWidth - w - 16, r.right + 24 + w < window.innerWidth ? r.right + 24 : window.innerWidth - w - 24)) + 'px'; b.style.top = Math.max(84, (H - bh) / 2) + 'px'; }
        else {
          b.style.left = Math.max(16, Math.min(window.innerWidth - w - 16, r.left)) + 'px';
          const dessous = bas + 16 + bh < H;
          b.style.top = (dessous ? bas + 16 : Math.max(16, top - bh - 16)) + 'px';
        }
      }
    } else {
      spot.style.display = 'none'; voile.style.display = ed ? 'none' : 'block';
      if (ed) {
        b.style.top = '64px'; b.style.bottom = 'auto';
        if (mobile) { b.style.left = '12px'; b.style.right = '12px'; b.style.width = 'auto'; } else { b.style.width = '560px'; b.style.right = 'auto'; b.style.left = Math.round((window.innerWidth - 560) / 2) + 'px'; }
      } else {
        b.style.left = '50%'; b.style.right = 'auto'; b.style.bottom = 'auto'; b.style.top = '50%';
        b.style.width = Math.min(440, window.innerWidth - 24) + 'px';
        b.style.transform = 'translate(-50%, -50%)';
        return;
      }
    }
    b.style.transform = 'none';
  }
  function clic(ev) {
    const t = ev.target.closest('[data-g]'); if (!t || !G) return;
    const a = t.dataset.g;
    if (a === 'quitter') return quitter();
    /* Un double clic ne saute pas d'étape : on attend que l'étape soit affichée */
    if (G.transition) return;
    if (a === 'prec') return aller(G.i - 1);
    if (a === 'tech') { quitter(true); return lancer('technicien'); }
    if (a === 'suiv') { if (G.i >= G.etapes.length - 1) return quitter(); return aller(G.i + 1); }
  }
  function clavier(ev) {
    if (!G) return;
    /* Échap ou les flèches dans une fenêtre, l'éditeur ou un champ ne concernent pas la visite guidée */
    if (document.querySelector('.annot, dialog[open]') || /input|textarea|select/i.test(ev.target.tagName)) return;
    if (ev.key === 'Escape') quitter();
    else if (G.transition) return;
    else if (ev.key === 'ArrowRight') { if (G.i >= G.etapes.length - 1) quitter(); else aller(G.i + 1); }
    else if (ev.key === 'ArrowLeft') aller(G.i - 1);
  }
  function quitter(garderProfil) {
    if (!G) return;
    arreter();
    document.removeEventListener('keydown', clavier);
    const g = G; G = null;
    g.el.remove();
    const retablir = () => { if (!garderProfil && g.userInit && S.app.me() && S.app.me().id !== g.userInit) S.app.setUser(g.userInit); };
    if (editeurOuvert() && S.annot.fermerAuto) S.annot.fermerAuto(g.nom !== 'presentation').then(retablir);
    else retablir();
  }

  S.guide = { lancer: lancer, quitter: quitter, actif: () => !!G };
})();
