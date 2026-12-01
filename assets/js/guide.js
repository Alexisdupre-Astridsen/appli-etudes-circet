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
    const db = A.db();
    let me = A.me();
    if (!me || me.role !== 'tech') me = db.users.find((u) => u.id === 'kb') || db.users.find((u) => u.role === 'tech');
    const ouvertes = (a) => ['envoyee', 'avalider', 'validee'].indexOf(A.etat(a)) < 0;
    const rac = db.affaires.find((a) => a.type === 'RAC' && a.techId === me.id && ouvertes(a)) || db.affaires.find((a) => a.type === 'RAC' && ouvertes(a));
    if (!rac) { A.toast('Aucune étude raccordement à éditer : demandez à votre chargé d’affaires d’en planifier une.', 'ko'); return null; }
    const id = rac.id, d = () => (A.db().affaires.find((a) => a.id === id) || {}).data || { existant: [], projete: [] };
    const visite = () => A.visitesDe(id).find((v) => v.statut === 'encours' || v.statut === 'realisee');
    const editeur = () => !!document.querySelector('.annot:not(.signature)');
    const dessins = () => document.querySelectorAll('#annot-svg .calque [data-i]').length > 0;
    return [
      { user: me.id, route: '#/accueil', titre: 'Votre première étude', texte: 'Nous allons éditer ensemble l’étude raccordement « ' + esc(rac.residence) + ' ». Comptez une dizaine d’étapes : faites chaque geste, le guide avance tout seul quand c’est fait.' },
      { user: me.id, route: '#/saisie/' + id, cible: '[data-act="demarrer"], .bandeau.actif, .bandeau.fait', titre: 'Démarrer la visite', texte: 'Arrivé sur place, touchez « Démarrer la visite ». L’heure d’arrivée est enregistrée à votre nom.', attendre: () => !!visite(), aFaire: 'Touchez « Démarrer la visite ».' },
      { user: me.id, route: '#/saisie/' + id + '/garde', cible: '#f-a-adresse', titre: 'Vérifier le dossier', texte: 'Contrôlez le numéro d’affaire, l’adresse et les intervenants. Ils sont repris automatiquement dans toute l’étude.' },
      { user: me.id, route: '#/saisie/' + id + '/existant', cible: '.trombone', titre: 'Photographier l’existant', texte: 'Touchez le trombone : prenez d’abord la façade, puis les équipements existants (colonne, coffrets, comptage). Vous pouvez en ajouter autant que vous voulez.', attendre: () => d().existant.length > 0, aFaire: 'Ajoutez au moins une photo avec le trombone.' },
      { user: me.id, route: '#/saisie/' + id + '/existant', cible: '[data-act="annoter"][data-mode="existant"]', titre: 'Écrire sur la photo', texte: 'Touchez « Écrire et dessiner » sous une photo pour l’annoter.', attendre: editeur, aFaire: 'Touchez « Écrire et dessiner ».' },
      { editeur: true, cible: '[data-outil="legende"]', titre: 'Nommer les équipements', texte: 'Avec l’outil « Écrire », touchez la photo et écrivez ce que vous voyez, par exemple « SPCM 400A ». Pour une flèche, partez de l’équipement et glissez jusqu’à l’endroit du texte.', attendre: dessins, aFaire: 'Écrivez un premier texte sur la photo.' },
      { editeur: true, cible: '[data-outil="rond"]', titre: 'Entourer, souligner', texte: 'Rond, carré, trait, flèche, repère numéroté : entourez ce qui compte. Choisissez la couleur en bas. Touchez ensuite « Terminer » en haut à droite.', attendre: () => !editeur(), aFaire: 'Touchez « Terminer » quand c’est fini.' },
      { user: me.id, route: '#/saisie/' + id + '/existant', cible: '[data-act="versProjete"]', titre: 'Préparer le projeté', texte: 'Pour dessiner les travaux, reprenez une photo de l’existant en projeté : elle est recopiée sans vos textes. Vous pouvez aussi ajouter de nouvelles photos dans « Photos projeté ».', attendre: () => d().projete.length > 0, aFaire: 'Touchez « Reprendre en projeté ».' },
      { user: me.id, route: '#/saisie/' + id + '/projete', cible: '[data-act="annoter"][data-mode="projete"]', titre: 'Dessiner les travaux', texte: 'Sur le projeté : câbles en rouge au trait, coffrets à poser avec le bouton « Coffrets », croix sur ce qui est déposé, repères numérotés. La case libre, en bas, reçoit toutes vos informations.' },
      { user: me.id, route: '#/saisie/' + id + '/schemas', cible: '[data-act="annoter"][data-etat="projete"]', titre: 'Le synoptique', texte: 'Dessinez le synoptique projeté : « Symboles » pour les équipements, « Câble » pour les liaisons (type et longueur). Ce qui est « à poser » remplit la sortie matériel.' },
      { user: me.id, route: '#/saisie/' + id + '/materiel', cible: '.materiel', titre: 'La sortie matériel', texte: 'Les quantités « auto » viennent de votre synoptique, avec leurs codes SERVAL. Ajoutez au besoin une quantité à la main.' },
      { user: me.id, route: '#/saisie/' + id + '/signatures', cible: '[data-act="signer"][data-k="be"]', titre: 'Signer', texte: 'Signez avec le doigt au nom du bureau d’études. Le client et Enedis peuvent signer sur votre téléphone s’ils sont présents.' },
      { user: me.id, route: '#/saisie/' + id, cible: '.barre-action [data-act="editer"], #apercu [data-act="editer"], .bandeau.actif', titre: 'Éditer l’étude', texte: 'Touchez « Éditer l’étude » : elle part en validation chez votre chargé d’affaires. S’il manque quelque chose d’obligatoire, le bouton vous l’indique.', attendre: () => A.versionsDe(id).length > 0, aFaire: 'Touchez « Éditer l’étude ».' },
      { user: me.id, route: '#/affaire/' + id, cible: '.page-titre .actions', titre: 'Bravo, c’est fait', texte: 'Pensez à clôturer la visite avant de partir. « Partager l’étude » l’envoie sur votre PC pour la reprendre au bureau si besoin.', fin: true }
    ];
  }

  /* ---------- Moteur ---------- */
  function lancer(nom) {
    const A = S.app;
    if (G) quitter();
    const etapes = nom === 'presentation' ? presentation(A) : technicien(A);
    if (!etapes || !etapes.length) return;
    G = { nom: nom, etapes: etapes, i: 0, userInit: A.me() ? A.me().id : null, el: null, tick: null, attente: null };
    G.el = document.createElement('div');
    G.el.id = 'guide'; G.el.className = 'guide';
    G.el.innerHTML = '<div class="guide-voile"></div><div class="guide-spot"></div><div class="guide-bulle" role="dialog" aria-live="polite"></div>';
    document.body.appendChild(G.el);
    G.el.querySelector('.guide-bulle').addEventListener('click', clic);
    document.addEventListener('keydown', clavier);
    aller(0);
  }
  function fermerEditeur() {
    const ed = document.querySelector('.annot:not(.signature)');
    if (!ed) return false;
    const b = ed.querySelector(G && G.nom === 'presentation' ? '[data-a="annuler"]' : '[data-a="terminer"]');
    if (b) b.click();
    return true;
  }
  function aller(i) {
    const A = S.app;
    clearInterval(G.tick); clearInterval(G.attente);
    G.i = Math.max(0, Math.min(G.etapes.length - 1, i));
    const e = G.etapes[G.i];
    /* L'éditeur revient en arrière dans l'historique en se fermant : on attend avant de changer d'écran */
    const attenteEditeur = !e.editeur && fermerEditeur() ? 400 : 0;
    let delai = 80 + attenteEditeur;
    setTimeout(() => {
      if (!G) return;
      if (e.user && (!A.me() || A.me().id !== e.user)) A.setUser(e.user);
      if (e.route && location.hash !== e.route) location.hash = e.route;
    }, attenteEditeur);
    if (e.user && (!A.me() || A.me().id !== e.user)) delai += 350;
    if (e.route && location.hash !== e.route) delai += 450;
    setTimeout(() => {
      if (!G) return;
      if (e.ouvrir && !document.querySelector('.annot')) { const b = document.querySelector(e.ouvrir); if (b) b.click(); }
      setTimeout(afficher, e.ouvrir ? 350 : 0);
    }, delai);
  }
  function cible(e) {
    if (!e.cible) return null;
    /* Les sélecteurs sont essayés dans l'ordre où ils sont écrits */
    const visible = (n) => { const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    for (const sel of e.cible.split(',')) { const n = Array.from(document.querySelectorAll(sel.trim())).find(visible); if (n) return n; }
    return null;
  }
  function afficher() {
    if (!G) return;
    const e = G.etapes[G.i], c = cible(e);
    if (c && !e.editeur) c.scrollIntoView({ block: 'center' });
    bulle(e, false);
    placer();
    G.tick = setInterval(placer, 150);
    if (e.attendre) {
      if (e.attendre()) bulle(e, true);
      else G.attente = setInterval(() => { if (!G || G.etapes[G.i] !== e) return; if (e.attendre()) { clearInterval(G.attente); bulle(e, true); setTimeout(() => { if (G && G.etapes[G.i] === e) aller(G.i + 1); }, 1100); } }, 400);
    }
  }
  function bulle(e, fait) {
    const b = G.el.querySelector('.guide-bulle'), n = G.etapes.length, i = G.i;
    const titreGuide = G.nom === 'presentation' ? 'Visite guidée' : 'Ma première étude';
    b.classList.toggle('compacte', !!e.editeur);
    b.innerHTML = '<div class="guide-tete"><span>' + titreGuide + ', ' + (i + 1) + ' sur ' + n + '</span><button type="button" class="guide-x" data-g="quitter" aria-label="Quitter la visite guidée">✕</button></div>' +
      '<div class="guide-prog"><i style="width:' + Math.round((i + 1) / n * 100) + '%"></i></div>' +
      '<h3>' + e.titre + '</h3><p>' + e.texte + '</p>' +
      (e.aFaire ? '<p class="guide-afaire' + (fait ? ' fait' : '') + '">' + (fait ? '✓ C’est fait' : 'À vous : ' + esc(e.aFaire)) + '</p>' : '') +
      '<div class="guide-b">' + (i > 0 ? '<button type="button" class="btn discret petit" data-g="prec">Précédent</button>' : '<span></span>') +
      (e.fin && G.nom === 'presentation' ? '<button type="button" class="btn secondaire petit" data-g="tech">Guide technicien</button>' : '') +
      '<button type="button" class="btn primaire petit" data-g="suiv">' + (i === n - 1 ? 'Terminer' : (e.attendre && !fait ? 'Passer' : 'Suivant')) + '</button></div>';
  }
  function placer() {
    if (!G) return;
    const e = G.etapes[G.i], c = cible(e), spot = G.el.querySelector('.guide-spot'), voile = G.el.querySelector('.guide-voile'), b = G.el.querySelector('.guide-bulle');
    const mobile = window.innerWidth < 1024, ed = !!document.querySelector('.annot');
    G.el.classList.toggle('sur-editeur', ed);
    /* Le guide s'efface pendant qu'on écrit un texte ou qu'on signe */
    const masque = !!document.querySelector('.annot-saisie, .annot.signature, dialog[open]');
    G.el.classList.toggle('masque', masque);
    if (masque) return;
    if (c) {
      const r = c.getBoundingClientRect(), m = 8;
      spot.style.display = 'block'; voile.style.display = 'none';
      spot.style.left = (r.left - m) + 'px'; spot.style.top = (r.top - m) + 'px'; spot.style.width = (r.width + 2 * m) + 'px'; spot.style.height = (r.height + 2 * m) + 'px';
      const haut = r.top + r.height / 2 < window.innerHeight / 2;
      if (mobile || ed) {
        if (mobile) { b.style.left = '12px'; b.style.right = '12px'; b.style.width = 'auto'; }
        else { const w = 560; b.style.width = w + 'px'; b.style.right = 'auto'; b.style.left = Math.round((window.innerWidth - w) / 2) + 'px'; }
        if (haut) { b.style.top = 'auto'; b.style.bottom = (ed ? 12 : 84) + 'px'; } else { b.style.bottom = 'auto'; b.style.top = (ed ? 64 : 72) + 'px'; }
      } else {
        const w = 400, bh = b.offsetHeight || 220;
        b.style.width = w + 'px'; b.style.right = 'auto'; b.style.bottom = 'auto';
        b.style.left = Math.max(16, Math.min(window.innerWidth - w - 16, r.left)) + 'px';
        const dessous = r.bottom + 16 + bh < window.innerHeight;
        b.style.top = (dessous ? r.bottom + 16 : Math.max(16, r.top - bh - 16)) + 'px';
      }
    } else {
      spot.style.display = 'none'; voile.style.display = 'block';
      b.style.left = '50%'; b.style.right = 'auto'; b.style.bottom = 'auto'; b.style.top = '50%';
      b.style.width = Math.min(440, window.innerWidth - 24) + 'px';
      b.style.transform = 'translate(-50%, -50%)';
      return;
    }
    b.style.transform = 'none';
  }
  function clic(ev) {
    const t = ev.target.closest('[data-g]'); if (!t || !G) return;
    const a = t.dataset.g;
    if (a === 'quitter') return quitter();
    if (a === 'prec') return aller(G.i - 1);
    if (a === 'tech') { quitter(true); return lancer('technicien'); }
    if (a === 'suiv') { if (G.i >= G.etapes.length - 1) return quitter(); return aller(G.i + 1); }
  }
  function clavier(ev) {
    if (!G) return;
    if (ev.key === 'Escape' && !document.querySelector('.annot')) quitter();
    if (ev.key === 'ArrowRight' && !/input|textarea|select/i.test(ev.target.tagName)) aller(G.i + 1);
    if (ev.key === 'ArrowLeft' && !/input|textarea|select/i.test(ev.target.tagName)) aller(G.i - 1);
  }
  function quitter(garderProfil) {
    if (!G) return;
    clearInterval(G.tick); clearInterval(G.attente);
    document.removeEventListener('keydown', clavier);
    const g = G; G = null;
    if (g.nom === 'presentation') {
      const ed = document.querySelector('.annot:not(.signature) [data-a="annuler"]'); if (ed) ed.click();
      if (!garderProfil && g.userInit && S.app.me() && S.app.me().id !== g.userInit) S.app.setUser(g.userInit);
    }
    g.el.remove();
  }

  S.guide = { lancer: lancer, quitter: quitter, actif: () => !!G };
})();
