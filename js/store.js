/* store.js — modèle du support, sauvegarde automatique et fichiers .json. */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'pictool.support.courant';
  var CLE_JOURS = 'pictool.jours';   // couleurs des jours, d'un support à l'autre
  var JOURS = 7;
  var MAX_STEPS = 16;          // étapes d'un séquentiel
  /* Les supports en grille (planning, calendrier, TLA) dépassent largement
     16 cases : un mois en compte 31, un TLA jusqu'à 48. Sans ce second
     plafond, rouvrir un fichier enregistré en perdait le contenu. */
  var MAX_CELLS = 56;
  var PHOTO_MAX_PX = 1200;        // les photos sont réduites avant stockage
  var PHOTO_QUALITY = 0.82;

  var listeners = [];
  var saveTimer = null;
  var state = null;

  function uid() {
    return 'e' + Math.random().toString(36).slice(2, 9);
  }

  /* `time` ne sert qu'aux cartes de planning journalier (« 9h30 »),
     `category` qu'aux cases d'un TLA (pronom, verbe…). */
  function makeStep() {
    return { id: uid(), label: '', pictoId: null, pictoKeyword: '', photo: null,
             time: '', category: '' };
  }

  /* Nombre d'activités par demi-journée, un nombre par jour. `valeur` peut
     être un seul nombre, qui vaut alors pour toute la semaine : c'est ainsi
     que les supports enregistrés avant la version 13 le notaient. */
  function parJour(valeur, defaut) {
    var out = [];
    for (var j = 0; j < JOURS; j++) {
      out.push(clampInt(Array.isArray(valeur) ? valeur[j] : valeur, 0, 4,
        Array.isArray(defaut) ? defaut[j] : defaut));
    }
    return out;
  }

  /* Couleur de chaque jour : une teinte de la palette, ou '' pour garder
     celle de départ. */
  function couleursJours(valeurs) {
    var out = [];
    for (var j = 0; j < JOURS; j++) {
      out.push(Layout.couleurNormalisee(Array.isArray(valeurs) ? valeurs[j] : ''));
    }
    return out;
  }

  /* Le code couleur des jours est celui d'un lieu, pas d'un support : on le
     règle une fois, les supports suivants le reprennent. */
  function joursMemorises() {
    var lus = null;
    try { lus = JSON.parse(localStorage.getItem(CLE_JOURS)); } catch (err) { lus = null; }
    return couleursJours(lus);
  }

  /* Champs propres au planning hebdomadaire. */
  function weekDefaults() {
    return {
      dayCount: 5,
      rowsMorning: parJour(1),
      rowsAfternoon: parJour(2),
      dayColors: joursMemorises(),
      showMeal: true,
      mealLabel: 'REPAS',
      mealPictoId: null,
      photo: null            // photo du jeune, en en-tête
    };
  }

  function defaults(kind) {
    if (kind === 'week') return weekSupport();
    if (kind === 'month') return monthSupport();
    if (kind === 'cards') return cardsSupport();
    if (kind === 'tla') return tlaSupport();

    var doc = {
      version: 1,
      kind: 'sequence',
      title: '',
      subtitle: '',
      titleColor: '',
      orientation: 'horizontal',
      format: 'A4',
      paper: 'landscape',
      cols: 0,                    // 0 = automatique
      labelPosition: 'below',     // below | above | left | right | none
      textSize: 'm',
      font: 'arial',
      showNumbers: true,
      showArrows: true,
      uppercase: false,
      borders: true,
      titleBox: true,
      endBox: true,
      nocolor: false,
      steps: []
    };
    for (var i = 0; i < 6; i++) doc.steps.push(makeStep());
    return doc;
  }

  /* Planning hebdomadaire : les cartes d'activité sont rangées à plat dans
     `steps`, jour après jour, ce qui permet de réutiliser tel quel tout
     l'outillage d'édition du séquentiel. Layout.weekPlace() dit à quel jour
     et à quelle demi-journée appartient une carte. */
  function weekSupport() {
    var doc = {
      version: 1,
      kind: 'week',
      title: '',
      subtitle: '',
      titleColor: '',
      format: 'A4',
      paper: 'landscape',
      textSize: 'm',
      font: 'arial',
      uppercase: true,
      borders: true,
      nocolor: false,
      steps: []
    };
    var extra = weekDefaults();
    Object.keys(extra).forEach(function (k) { doc[k] = extra[k]; });

    var total = Layout.weekOffset(doc, doc.dayCount);
    for (var i = 0; i < total; i++) doc.steps.push(makeStep());
    return doc;
  }

  /* Calendrier mensuel : une carte par jour du mois, indexée jour − 1.
     Les cases vides avant et après le mois sont dessinées, pas stockées. */
  function monthSupport() {
    var now = new Date();
    var doc = {
      version: 1,
      kind: 'month',
      title: '',
      subtitle: '',
      titleColor: '',
      format: 'A4',
      paper: 'portrait',
      textSize: 's',
      font: 'arial',
      uppercase: true,
      borders: true,
      nocolor: false,
      photo: null,
      dayColors: joursMemorises(),
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      steps: []
    };
    doc.title = Layout.monthTitle(doc.year, doc.month);
    fitMonthSteps(doc);
    return doc;
  }

  /* Planche de cartes à découper. Les réglages de départ correspondent à
     l'usage le plus fréquent : 4 copies du même pictogramme sur une A4.
     Les options avancées (numéro, heure, pastille du jour) servent à
     reconstituer les cartes d'un planning journalier. */
  function cardsSupport() {
    var doc = {
      version: 1,
      kind: 'cards',
      title: '',
      subtitle: '',
      titleColor: '',
      format: 'A4',
      paper: 'portrait',
      textSize: 'l',
      font: 'arial',
      uppercase: true,
      borders: true,
      nocolor: false,
      cardCols: 2,
      cardRows: 2,
      repeat: true,          // le même pictogramme sur toutes les cartes
      band: 'none',          // none, ou une teinte de Layout.PALETTE
      showNumbers: false,
      showTime: false,
      showDay: false,
      dayIndex: 0,
      dayColors: joursMemorises(),
      steps: []
    };
    fitCardSteps(doc);
    return doc;
  }


  /* Tableau de langage assisté. Contrairement aux autres supports, les cases
     portent une catégorie grammaticale qui décide de leur couleur, et
     l'agencement est proposé d'office : c'est ce qui rend ce support
     utilisable sans formation préalable. */
  function tlaSupport() {
    var doc = {
      version: 1,
      kind: 'tla',
      title: '',
      subtitle: '',
      titleColor: '',
      format: 'A4',
      paper: 'landscape',
      textSize: 's',
      font: 'arial',
      uppercase: false,
      borders: true,
      nocolor: false,
      tlaCols: 6,
      tlaRows: 4,
      showStrip: true,       // bande de phrase, en haut
      showLegend: true,      // rappel des couleurs, en bas
      steps: []
    };
    fitTlaSteps(doc);
    applyTlaLayout(doc);
    return doc;
  }

  function fitTlaSteps(doc) {
    var n = Math.max(1, doc.tlaCols * doc.tlaRows);
    while (doc.steps.length < n) doc.steps.push(makeStep());
    if (doc.steps.length > n) doc.steps.length = n;
  }

  /* Écrit la catégorie suggérée dans chaque case. Appelé à la création et à
     chaque changement de grille : la répartition des couleurs dépend du
     nombre de colonnes, elle ne peut pas survivre telle quelle à un
     redimensionnement. */
  function applyTlaLayout(doc) {
    var plan = Layout.tlaLayout(doc.tlaCols, doc.tlaRows);
    for (var i = 0; i < doc.steps.length; i++) {
      doc.steps[i].category = plan[i] || 'divers';
    }
  }

  /* Ajuste le nombre de cartes à la grille choisie. */
  function fitCardSteps(doc) {
    var n = Math.max(1, doc.cardCols * doc.cardRows);
    while (doc.steps.length < n) doc.steps.push(makeStep());
    if (doc.steps.length > n) doc.steps.length = n;
  }

  /* Ajuste le nombre de cartes au nombre de jours du mois. */
  function fitMonthSteps(doc) {
    var n = Layout.daysInMonth(doc.year, doc.month);
    while (doc.steps.length < n) doc.steps.push(makeStep());
    if (doc.steps.length > n) doc.steps.length = n;
  }

  /* Réglages de grille demandés, complétés par ceux du planning en cours. */
  function formeSemaine(doc, patch) {
    return {
      dayCount: clampInt(patch.dayCount, 1, JOURS, doc.dayCount),
      rowsMorning: parJour(patch.rowsMorning, doc.rowsMorning),
      rowsAfternoon: parJour(patch.rowsAfternoon, doc.rowsAfternoon)
    };
  }

  /* Les cartes du planning redistribuées dans une autre grille. Chaque
     demi-journée garde les siennes : ajouter une activité le matin ne fait
     pas glisser celles de l'après-midi. */
  function redistribuer(doc, forme) {
    var next = [];
    function demi(jour, combien, avant, debut) {
      for (var s = 0; s < combien; s++) {
        var gardee = jour < doc.dayCount && s < avant ? doc.steps[debut + s] : null;
        next.push(gardee || makeStep());
      }
    }
    for (var j = 0; j < forme.dayCount; j++) {
      var debut = Layout.weekOffset(doc, j);
      demi(j, forme.rowsMorning[j], doc.rowsMorning[j], debut);
      demi(j, forme.rowsAfternoon[j], doc.rowsAfternoon[j], debut + doc.rowsMorning[j]);
    }
    return next;
  }

  /* Cartes que ces réglages feraient disparaître : l'interface demande avant
     d'en supprimer une qui est remplie. */
  function cartesRetirees(patch) {
    var gardees = redistribuer(state, formeSemaine(state, patch));
    return state.steps.filter(function (s) { return gardees.indexOf(s) < 0; });
  }

  /* Complète un document venant du disque avec les valeurs par défaut,
     pour rester compatible avec les fichiers plus anciens. */
  function normalize(raw) {
    var kind = 'sequence';
    if (raw && ['week', 'month', 'cards', 'tla'].indexOf(raw.kind) >= 0) kind = raw.kind;
    var base = defaults(kind);
    if (!raw || typeof raw !== 'object') return base;

    Object.keys(base).forEach(function (k) {
      if (k === 'steps') return;
      if (typeof raw[k] !== 'undefined' && raw[k] !== null) base[k] = raw[k];
    });

    if (Array.isArray(raw.steps) && raw.steps.length) {
      base.steps = raw.steps.slice(0, MAX_CELLS).map(function (s) {
        var step = makeStep();
        if (!s || typeof s !== 'object') return step;
        step.label = typeof s.label === 'string' ? s.label : '';
        step.pictoId = typeof s.pictoId === 'number' ? s.pictoId : null;
        step.pictoKeyword = typeof s.pictoKeyword === 'string' ? s.pictoKeyword : '';
        step.photo = typeof s.photo === 'string' ? s.photo : null;
        step.time = typeof s.time === 'string' ? s.time : '';
        step.category = typeof s.category === 'string' ? s.category : '';
        return step;
      });
    }

    if (base.format !== 'A3') base.format = 'A4';
    if (base.paper !== 'portrait') base.paper = 'landscape';
    if (['s', 'm', 'l', 'xl'].indexOf(base.textSize) < 0) base.textSize = 'm';
    if (!Layout.FONTS[base.font]) base.font = 'arial';
    /* Couleur de l'encadré du titre : une teinte de la palette, ou rien.
       Commune aux cinq types de support. */
    base.titleColor = Layout.couleurNormalisee(base.titleColor);
    /* Couleurs des jours : celles du fichier, jamais celles mémorisées ici.
       Un support ancien n'en porte pas et garde ses couleurs de départ. */
    if (base.dayColors) base.dayColors = couleursJours(raw.dayColors);

    if (base.kind === 'tla') {
      base.tlaCols = clampInt(base.tlaCols, 2, 8, 6);
      base.tlaRows = clampInt(base.tlaRows, 2, 6, 4);
      fitTlaSteps(base);
      /* Un fichier ancien, ou bricolé à la main, peut ne pas porter de
         catégories : on retombe sur l'agencement suggéré. */
      var plan = Layout.tlaLayout(base.tlaCols, base.tlaRows);
      for (var t = 0; t < base.steps.length; t++) {
        if (!base.steps[t].category) base.steps[t].category = plan[t] || 'divers';
      }
      return base;
    }

    if (base.kind === 'cards') {
      base.cardCols = clampInt(base.cardCols, 1, 4, 2);
      base.cardRows = clampInt(base.cardRows, 1, 4, 2);
      base.dayIndex = clampInt(base.dayIndex, 0, 6, 0);
      /* Le bandeau prend une couleur de la palette, ou rien. Les anciens noms
         anglais sont convertis au passage. */
      base.band = Layout.couleurNormalisee(base.band) || 'none';
      base.repeat = !!base.repeat;
      fitCardSteps(base);
      return base;
    }

    if (base.kind === 'month') {
      base.year = clampInt(base.year, 2000, 2100, new Date().getFullYear());
      base.month = clampInt(base.month, 1, 12, new Date().getMonth() + 1);
      fitMonthSteps(base);
      return base;
    }

    if (base.kind === 'week') {
      base.dayCount = clampInt(base.dayCount, 1, JOURS, 5);
      base.rowsMorning = parJour(base.rowsMorning, 1);
      base.rowsAfternoon = parJour(base.rowsAfternoon, 2);
      if (Layout.weekOffset(base, base.dayCount) < 1) base.rowsAfternoon = parJour(1);
      /* On refabrique la grille à la bonne taille sans perdre les cartes. */
      base.steps = redistribuer(base, base);
      return base;
    }

    if (base.orientation !== 'vertical') base.orientation = 'horizontal';
    /* « beside » (ancienne valeur) devient « texte à gauche », disposition
       utilisée par les séquentiels existants de l'IME. */
    if (base.labelPosition === 'beside') base.labelPosition = 'left';
    if (['below', 'above', 'left', 'right', 'none'].indexOf(base.labelPosition) < 0) base.labelPosition = 'below';
    base.cols = Math.max(0, Math.min(8, parseInt(base.cols, 10) || 0));
    return base;
  }

  function clampInt(value, min, max, fallback) {
    var n = parseInt(value, 10);
    if (isNaN(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function notify() {
    for (var i = 0; i < listeners.length; i++) listeners[i](state);
  }

  function autosave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 400);
  }
  function flush() {
    if (!saveTimer) return;
    clearTimeout(saveTimer);
    saveTimer = null;
    // Le bandeau reste visible jusqu'à la prochaine écriture réussie.
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      if (etatSauvegarde) etatSauvegarde(false);
      return;
    }
    if (etatSauvegarde) etatSauvegarde(true);
  }
  var etatSauvegarde = null;
  if (global.addEventListener) global.addEventListener("pagehide", flush);

  var errorHandler = null;
  function notifyError(msg) { if (errorHandler) errorHandler(msg); }

  function commit() { notify(); autosave(); }

  /* ─────────────── API publique ─────────────── */

  function init() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch (err) { raw = null; }
    state = normalize(raw);
    notify();
    return state;
  }

  function get() { return state; }

  function patch(obj) {
    Object.keys(obj).forEach(function (k) { state[k] = obj[k]; });
    commit();
  }

  /* Changer l'orientation de la séquence ajuste le sens du papier et la
     disposition du texte selon les usages de l'IME (vertical : texte à
     gauche, image à droite). Les deux restent ensuite modifiables. */
  function setOrientation(value) {
    state.orientation = value === 'vertical' ? 'vertical' : 'horizontal';
    state.paper = state.orientation === 'vertical' ? 'portrait' : 'landscape';
    state.labelPosition = state.orientation === 'vertical' ? 'left' : 'below';
    commit();
  }

  /* Change de type de support en gardant ce qui a du sens d'un type à l'autre. */
  function setKind(kind) {
    if (state.kind === kind) return;
    var keep = {
      title: state.title,
      subtitle: state.subtitle,
      format: state.format,
      textSize: state.textSize,
      font: state.font,
      nocolor: state.nocolor
    };
    var jours = state.dayColors;
    state = defaults(kind);
    Object.keys(keep).forEach(function (k) { state[k] = keep[k]; });
    if (jours && state.dayColors) state.dayColors = jours;
    /* Le calendrier porte le nom du mois : on ne garde pas l'ancien titre. */
    if (state.kind === 'month') state.title = Layout.monthTitle(state.year, state.month);
    commit();
  }

  /* Change de mois : les cartes sont ajustées au nombre de jours. */
  function setMonth(year, month) {
    state.year = clampInt(year, 2000, 2100, state.year);
    state.month = clampInt(month, 1, 12, state.month);
    fitMonthSteps(state);
    state.title = Layout.monthTitle(state.year, state.month);
    commit();
  }

  /* Réglages de grille du planning : le contenu déjà saisi est conservé.
     `rowsMorning` et `rowsAfternoon` acceptent un nombre, pour toute la
     semaine, ou un tableau d'un nombre par jour. */
  function setWeek(patch) {
    var forme = formeSemaine(state, patch);
    if (Layout.weekOffset(forme, forme.dayCount) < 1) {
      notifyError('Le planning doit comporter au moins une activité.');
      return;
    }
    state.steps = redistribuer(state, forme);
    Object.keys(forme).forEach(function (k) { state[k] = forme[k]; });
    commit();
  }

  /* Couleur d'un jour ; sans argument, tous reprennent celle de départ. */
  function setDayColor(jour, id) {
    if (!state.dayColors) return;
    var couleurs = couleursJours(typeof jour === 'number' ? state.dayColors : null);
    if (typeof jour === 'number') couleurs[jour] = Layout.couleurNormalisee(id);
    state.dayColors = couleurs;
    try { localStorage.setItem(CLE_JOURS, JSON.stringify(couleurs)); } catch (err) { /* mémoire pleine */ }
    commit();
  }

  /* Grille des cartes : le contenu déjà saisi est conservé, dans l'ordre. */
  function setCards(patch) {
    state.cardCols = clampInt(patch.cardCols, 1, 4, state.cardCols);
    state.cardRows = clampInt(patch.cardRows, 1, 4, state.cardRows);
    fitCardSteps(state);
    commit();
  }

  /* Grille du TLA. Changer le nombre de colonnes redistribue les couleurs :
     l'agencement suggéré est donc réappliqué, le contenu des cases est
     conservé. */
  function setTla(patch) {
    state.tlaCols = clampInt(patch.tlaCols, 2, 8, state.tlaCols);
    state.tlaRows = clampInt(patch.tlaRows, 2, 6, state.tlaRows);
    fitTlaSteps(state);
    applyTlaLayout(state);
    commit();
  }

  /* Catégorie d'une case, modifiable à la main par-dessus la suggestion. */
  function setCategory(index, category) {
    var step = state.steps[index];
    if (!step) return;
    step.category = Layout.tlaCategory(category).id;
    commit();
  }

  /* Repose l'agencement suggéré et les mots du vocabulaire de base.
     `withWords` à false ne remet que les couleurs. */
  function suggestTla(withWords) {
    applyTlaLayout(state);
    if (withWords) {
      var mots = Layout.tlaVocabulary(Layout.tlaLayout(state.tlaCols, state.tlaRows));
      for (var i = 0; i < state.steps.length; i++) {
        state.steps[i].label = mots[i] || '';
        state.steps[i].pictoId = null;
        state.steps[i].pictoKeyword = '';
        state.steps[i].photo = null;
      }
    }
    commit();
  }

  function patchStep(index, obj) {
    var step = state.steps[index];
    if (!step) return;
    Object.keys(obj).forEach(function (k) { step[k] = obj[k]; });
    commit();
  }

  function setCount(n) {
    n = Math.max(1, Math.min(MAX_STEPS, parseInt(n, 10) || 1));
    while (state.steps.length < n) state.steps.push(makeStep());
    if (state.steps.length > n) state.steps.length = n;
    if (state.cols > n) state.cols = 0;
    commit();
  }

  function addStep(at) {
    if (state.steps.length >= MAX_STEPS) {
      notifyError('Un support est limité à ' + MAX_STEPS + ' étapes.');
      return -1;
    }
    var i = (typeof at === 'number') ? Math.max(0, Math.min(state.steps.length, at)) : state.steps.length;
    state.steps.splice(i, 0, makeStep());
    commit();
    return i;
  }

  function removeStep(index) {
    if (state.steps.length <= 1) {
      notifyError('Il faut au moins une étape.');
      return;
    }
    state.steps.splice(index, 1);
    commit();
  }

  function moveStep(from, to) {
    if (from === to || from < 0 || to < 0) return;
    if (from >= state.steps.length || to >= state.steps.length) return;
    var step = state.steps.splice(from, 1)[0];
    state.steps.splice(to, 0, step);
    commit();
  }

  function clearStep(index) {
    patchStep(index, { label: '', pictoId: null, pictoKeyword: '', photo: null });
  }

  function reset(kind) {
    state = defaults(kind);
    commit();
  }

  function verifierFichier(raw) {
    if (!raw || !Array.isArray(raw.steps) || !raw.steps.length ||
        raw.steps.length > MAX_CELLS ||
        (raw.kind !== undefined && !['sequence','week','month','tla','cards'].includes(raw.kind)) ||
        raw.steps.some(function (s) {
          return !s || typeof s !== 'object' ||
            !('label' in s || 'pictoId' in s || 'photo' in s) ||
            (s.label != null && typeof s.label !== 'string') ||
            (s.photo && (typeof s.photo !== 'string' || !s.photo.startsWith('data:image/')));
        }) || (raw.photo && (typeof raw.photo !== 'string' || !raw.photo.startsWith('data:image/')))) {
      throw new Error('Support non reconnu');
    }
    var doc = normalize(raw);
    if (doc.steps.length < raw.steps.length) throw new Error('Des cases seraient perdues');
    return doc;
  }

  function loadFrom(raw) {
    state = verifierFichier(raw);
    commit();
  }

  function toJSONString() {
    return JSON.stringify(state, null, 2);
  }

  /* Réduit et recadre une photo choisie par l'utilisateur.
     Rien n'est envoyé sur Internet : la conversion est locale au navigateur. */
  async function readPhoto(file) {
    var source = null;
    var objectUrl = null;
    var w = 0, h = 0;

    if (global.createImageBitmap) {
      try {
        source = await createImageBitmap(file, { imageOrientation: 'from-image' });
        w = source.width;
        h = source.height;
      } catch (err) { source = null; }
    }
    if (!source) {
      objectUrl = URL.createObjectURL(file);
      source = await global.Arasaac.loadImage(objectUrl, false);
      w = source.naturalWidth;
      h = source.naturalHeight;
    }
    if (!w || !h) throw new Error('Image illisible.');

    var scale = Math.min(1, PHOTO_MAX_PX / Math.max(w, h));
    var canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);

    if (objectUrl) URL.revokeObjectURL(objectUrl);
    if (source.close) source.close();

    return canvas.toDataURL('image/jpeg', PHOTO_QUALITY);
  }

  global.Store = {
    MAX_STEPS: MAX_STEPS,
    init: init,
    get: get,
    on: function (fn) { listeners.push(fn); },
    onSave: function (fn) { etatSauvegarde = fn; },
    onError: function (fn) { errorHandler = fn; },
    patch: patch,
    setKind: setKind,
    setWeek: setWeek,
    cartesRetirees: cartesRetirees,
    setDayColor: setDayColor,
    setMonth: setMonth,
    setCards: setCards,
    setTla: setTla,
    setCategory: setCategory,
    suggestTla: suggestTla,
    setOrientation: setOrientation,
    patchStep: patchStep,
    setCount: setCount,
    addStep: addStep,
    removeStep: removeStep,
    moveStep: moveStep,
    clearStep: clearStep,
    reset: reset,
    verifierFichier: verifierFichier,
    loadFrom: loadFrom,
    toJSONString: toJSONString,
    readPhoto: readPhoto
  };
})(window);
