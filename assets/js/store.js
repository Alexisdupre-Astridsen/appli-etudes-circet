/* SONDE by Astridsen : données, persistance et jeu de démonstration.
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
    const db = { version: 2, creeLe: U.now(), users: U.clone(USERS), affaires: [], visites: [], versions: [], journal: [], photos: {} };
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

    L.forEach((r, i) => {
      const [type, ref, residence, adresse, ville, client, tech, etape, decal, heure, o] = r;
      const dateVis = ouvre(U.addDays(T, decal), decal);
      const a = {
        id: 'a' + (i + 1), ref: ref, type: type, residence: residence, adresse: adresse, ville: ville, client: client,
        chargeId: 'sd', techId: tech, prefi: type === 'REA' ? i % 4 !== 3 : false,
        ag: type === 'REA' ? U.addDays(T, 20 + ((i * 13) % 70)) : '',
        creeLe: U.stamp(U.addDays(dateVis, -14 - (i % 6)), '09:10'), creeParId: 'sd',
        data: type === 'REA' ? reaData(Object.assign({ client: client }, o)) : colData(Object.assign({ client: client }, o))
      };
      if (i === 11) a.ag = U.addDays(T, 12);
      db.affaires.push(a);
      log(a.creeLe, 'sd', a.id, 'Affaire créée');
      if (!tech) return;

      const v = { id: 'v' + (i + 1), affaireId: a.id, techId: tech, date: dateVis, heure: heure, duree: type === 'REA' ? 90 : 60,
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
        const ver = { id: 'e' + (i + 1) + '-' + k, affaireId: a.id, type: type, indice: k, statut: 'editee', editeeLe: edite, editeeParId: tech, histo: [] };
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
    });
    db.journal.sort((x, y) => (x.at < y.at ? -1 : 1));
    return db;
  }

  function identite(a) {
    return { ref: a.ref, type: a.type, residence: a.residence, adresse: a.adresse, ville: a.ville, client: a.client, prefi: a.prefi, ag: a.ag };
  }
  /* Copie figée des données d'étude au moment de l'édition (les photos sont référencées, pas dupliquées) */
  function snapData(db, d) { return U.clone(d); }

  /* ---------- Persistance ---------- */
  const KEY = 'sonde.db.v2', KEY_USER = 'sonde.utilisateur';
  let memo = null, saveTimer = null, onError = null;

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) { const db = JSON.parse(raw); if (db && db.version === 2) return db; }
    } catch (e) { /* stockage indisponible : on travaille en mémoire */ }
    const db = seed();
    write(db);
    return db;
  }
  function write(db) {
    try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
    catch (e) { if (onError) onError(e); return false; }
  }
  function save(db) { memo = db; clearTimeout(saveTimer); saveTimer = setTimeout(() => { gcPhotos(memo); write(memo); }, 250); }
  function flush() { if (memo) { clearTimeout(saveTimer); gcPhotos(memo); write(memo); } }
  /* Supprime les photos qui ne sont plus utilisées ni par une saisie ni par une étude éditée */
  function gcPhotos(db) {
    const used = new Set();
    const scan = (d) => { if (d && d.photos) Object.keys(d.photos).forEach((r) => (d.photos[r] || []).forEach((id) => used.add(id))); };
    db.affaires.forEach((a) => scan(a.data));
    db.versions.forEach((v) => v.snap && scan(v.snap.d));
    Object.keys(db.photos).forEach((id) => { if (!used.has(id)) delete db.photos[id]; });
  }
  function reset() { const db = seed(); write(db); return db; }
  function getUser() { try { return localStorage.getItem(KEY_USER); } catch (e) { return null; } }
  function setUser(id) { try { if (id) localStorage.setItem(KEY_USER, id); else localStorage.removeItem(KEY_USER); } catch (e) { /* ignoré */ } }
  function usage() { try { return (localStorage.getItem(KEY) || '').length; } catch (e) { return 0; } }

  /* Données vierges pour une nouvelle affaire */
  function nouvelleEtude(type, o) {
    return type === 'REA'
      ? reaData({ client: o.client || '', int: [o.int || 0, o.int || 0, 0], ext: [o.ext || 0, o.ext || 0], complet: false })
      : colData({ client: o.client || '', niveaux: o.niveaux || 0, logements: o.logements || 0, complet: false });
  }
  function importer(obj) {
    if (!obj || obj.version !== 2 || !Array.isArray(obj.affaires) || !Array.isArray(obj.users)) throw new Error('Fichier non reconnu : ce n’est pas une sauvegarde SONDE.');
    ['visites', 'versions', 'journal'].forEach((k) => { if (!Array.isArray(obj[k])) obj[k] = []; });
    obj.photos = obj.photos || {};
    write(obj);
    return obj;
  }

  SONDE.store = { load, save, flush, reset, getUser, setUser, usage, identite, snapData, nouvelleEtude, importer, onError: (f) => { onError = f; }, KEY };
})();
