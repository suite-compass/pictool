/* app.js — assemblage de l'interface. */
(function (global) {
  'use strict';

  var el = {};
  var lastResults = [];
  var recherche = 0;
  var noms = {};
  var usages = {
    sequence: 'Décomposer une activité en étapes',
    cards: 'Créer des pictogrammes individuels',
    tla: 'Communiquer avec des images',
    week: 'Organiser la semaine',
    month: 'Se repérer dans le mois'
  };
  var photoTarget = -1;
  var toastTimer = null;

  /* Cases à cocher : identifiant du contrôle → champ du document.
     Deux contrôles peuvent viser le même champ (la numérotation est proposée
     dans le panneau du séquentiel comme dans celui des cartes). */
  var CHECKS = {
    'opt-meal': 'showMeal',
    'opt-numbers': 'showNumbers',
    'opt-arrows': 'showArrows',
    'opt-uppercase': 'uppercase',
    'opt-borders': 'borders',
    'opt-titlebox': 'titleBox',
    'opt-endbox': 'endBox',
    'opt-nocolor': 'nocolor',
    'opt-cards-numbers': 'showNumbers',
    'opt-cards-time': 'showTime',
    'opt-cards-day': 'showDay',
    'opt-tla-strip': 'showStrip',
    'opt-tla-legend': 'showLegend'
  };

  function $(id) { return document.getElementById(id); }

  function toast(message, tone) {
    el.toast.textContent = message;
    if (tone) el.toast.dataset.tone = tone; else delete el.toast.dataset.tone;
    el.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.classList.remove('is-visible');
    }, tone === 'error' ? 6000 : 3600);
  }

  /* ─────────────── recherche ARASAAC ─────────────── */

  function renderResults(results) {
    var doc = Store.get();
    el.searchResults.innerHTML = '';
    var fragment = document.createDocumentFragment();

    results.forEach(function (picto) {
      var tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'picto-tile';
      tile.draggable = true;
      tile.title = picto.keyword || ('Pictogramme ' + picto.id);
      tile.dataset.payload = JSON.stringify({ id: picto.id, keyword: picto.keyword });

      var img = document.createElement('img');
      img.src = Arasaac.thumbUrl(picto.id, doc.nocolor);
      img.alt = '';
      tile.setAttribute('aria-label', 'Ajouter ' + (picto.keyword || picto.id));
      img.loading = 'lazy';
      img.draggable = false;

      var caption = document.createElement('span');
      caption.textContent = picto.keyword || ('#' + picto.id);

      tile.appendChild(img);
      tile.appendChild(caption);
      fragment.appendChild(tile);
    });

    el.searchResults.appendChild(fragment);
  }

  async function runSearch(word) {
    var numero = ++recherche;
    var query = (word || '').trim();
    if (!query) return;
    lastResults = [];
    el.searchStatus.textContent = 'Recherche…';
    delete el.searchStatus.dataset.tone;
    el.searchResults.innerHTML = '';

    try {
      var results = await Arasaac.search(query);
      if (numero !== recherche) return;
      lastResults = results;
      if (!results.length) {
        el.searchStatus.textContent = 'Aucun pictogramme pour « ' + query +' ». Essayez un synonyme ou le singulier.';
        return;
      }
      el.searchStatus.textContent = results.length + ' pictogramme' + (results.length > 1 ? 's' : '');
      renderResults(results);
    } catch (err) {
      if (numero !== recherche) return;
      lastResults = [];
      el.searchStatus.dataset.tone = 'error';
      el.searchStatus.textContent = err.message;
    }
  }

  function effacerResultats() {
    recherche++;    // ignorer une réponse arrivée après une nouvelle saisie
    lastResults = [];
    el.searchStatus.textContent = '';
    el.searchResults.replaceChildren();
    $('vider-recherche').hidden = !el.searchInput.value;
  }

  function bindSearch() {
    el.searchInput.addEventListener('input', effacerResultats);
    $('vider-recherche').addEventListener('click', function () {
      el.searchInput.value = '';
      effacerResultats();
      el.searchInput.focus();
    });
    el.searchForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (window.matchMedia('(pointer: coarse)').matches) el.searchInput.blur();
      runSearch(el.searchInput.value);
    });

    el.searchResults.addEventListener('click', function (ev) {
      var tile = ev.target.closest('.picto-tile');
      if (!tile) return;
      var picto = JSON.parse(tile.dataset.payload);
      var index = Editor.getSelected();
      Editor.applyPicto(index, picto);
      Editor.selectNextEmpty();
      // La coche ne désactive pas le dessin. Il peut servir plusieurs fois.
      var avant = el.searchResults.querySelector('.place');
      if (avant) avant.classList.remove('place');
      tile.classList.add('place');
      el.searchStatus.textContent = '✓ ' + repere(Store.get(), index) + ' · ' + (picto.keyword || 'Pictogramme ajouté');
    });

    el.searchResults.addEventListener('dragstart', function (ev) {
      var tile = ev.target.closest('.picto-tile');
      if (!tile) return;
      ev.dataTransfer.setData(Editor.PICTO_MIME, tile.dataset.payload);
      ev.dataTransfer.effectAllowed = 'copy';
    });
  }

  // Le même repère sert sur la planche, dans la recherche et au lecteur d'écran.
  function repere(doc, i) {
    var position = (i + 1) + ' sur ' + doc.steps.length;
    if (doc.kind === 'week') {
      var p = Layout.weekPlace(doc, i);
      if (p) return Layout.dayLabel(p.jour) + (p.matin ? ' matin' : ' après-midi')
        + (p.total > 1 ? ' · ' + (p.rang + 1) : '');
    }
    if (doc.kind === 'month') return (i + 1) + ' ' + Layout.MONTHS[doc.month - 1].toLowerCase();
    if (doc.kind === 'cards') return doc.repeat ? 'Toutes les cartes' : 'Carte ' + position;
    return (doc.kind === 'tla' ? 'Case ' : 'Étape ') + position;
  }

  /* Sur téléphone, la planche n'est pas à l'écran pendant qu'on enchaîne les
     recherches : ce bandeau dit où ira le prochain pictogramme choisi et
     montre ce que l'étape contient déjà. Il complète le message de
     confirmation, qui lui s'efface au bout de quelques secondes. */
  function syncEtapeCourante(doc) {
    var zone = $('mini-planche');
    if (!zone || !doc || !doc.steps) return;
    var selected = Editor.getSelected();
    var destination = repere(doc, selected);
    if ($('destination').textContent !== destination) $('destination').textContent = destination;
    // La mini-planche ne sert que sur l’onglet de recherche.
    if (document.body.dataset.view !== 'search' || window.matchMedia('(min-width: 901px)').matches) return;
    var steps = doc.kind === 'cards' && doc.repeat ? doc.steps.slice(0, 1) : doc.steps;

    /* Les cases sont réutilisées d'un appel à l'autre : on n'en recrée que
       s'il en manque, sinon le défilement sauterait à chaque pictogramme posé. */
    while (zone.children.length > steps.length) zone.removeChild(zone.lastChild);
    while (zone.children.length < steps.length) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mini-case';
      btn.innerHTML = '<span class="mini-num"></span><img alt="" hidden>';
      zone.appendChild(btn);
    }

    steps.forEach(function (step, i) {
      var cse = zone.children[i];
      var img = cse.querySelector('img');
      var src = '';
      if (step.photo) src = step.photo;
      else if (step.pictoId) src = Arasaac.imageUrl(step.pictoId, 500, doc.nocolor);

      cse.dataset.index = i;
      cse.classList.toggle('is-selected', i === selected);
      if (i === selected) cse.setAttribute('aria-current', 'true');
      else cse.removeAttribute('aria-current');
      cse.querySelector('.mini-num').textContent = String(i + 1);
      cse.setAttribute('aria-label',
        repere(doc, i) + ', ' + (step.label || step.pictoKeyword || 'vide'));

      if (src) {
        if (img.getAttribute('src') !== src) img.setAttribute('src', src);
        img.hidden = false;
      } else {
        img.hidden = true;
        img.removeAttribute('src');
      }
    });

    /* L'étape visée reste à l'écran même quand la bande défile. */
    var active = zone.children[selected];
    if (active) {
      var delta = active.getBoundingClientRect().left - zone.getBoundingClientRect().left;
      if (delta < 0) zone.scrollLeft += delta;
      else if (delta + active.offsetWidth > zone.clientWidth) zone.scrollLeft += delta + active.offsetWidth - zone.clientWidth;
    }
  }

  /* Onglets de navigation (petit écran) : un panneau à la fois. */
  function setView(view) {
    document.body.dataset.view = view;
    $('plier-titre').setAttribute('aria-expanded', 'false');
    document.querySelectorAll('.viewtab').forEach(function (tab) {
      tab.setAttribute('aria-current', tab.dataset.view === view ? 'true' : 'false');
    });
    if (!Store.get()) return;
    if (view === 'stage') Editor.render(Store.get());
    if (view === 'search') syncEtapeCourante(Store.get());
  }

  function bindViewTabs() {
    var tabs = document.querySelectorAll('.viewtab');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () { setView(tab.dataset.view); });
    });
    $('etape-voir').addEventListener('click', function () { setView('stage'); });

    /* Viser une autre étape depuis l'onglet des pictogrammes, sans aller-retour. */
    $('mini-planche').addEventListener('click', function (ev) {
      var cse = ev.target.closest('.mini-case');
      if (cse) Editor.select(parseInt(cse.dataset.index, 10));
    });
    setView(document.body.dataset.view || 'stage');
  }

  /* ─────────────── réglages ─────────────── */

  /* ─────────────── pastilles de couleur ───────────────
     Une rangée par réglage de couleur, fabriquée à partir de Layout.PALETTE.
     Le champ du document à écrire est donné par `data-couleur`, et
     `data-aucune` ajoute en tête un choix « sans couleur ». */

  function construirePastilles() {
    document.querySelectorAll('.pastilles[data-couleur]').forEach(function (rangee) {
      var champ = rangee.dataset.couleur;
      var vide = champ === 'band' ? 'none' : '';
      rangee.innerHTML = '';

      if (rangee.dataset.aucune) {
        var sans = document.createElement('button');
        sans.type = 'button';
        sans.className = 'pastille pastille-aucune';
        sans.dataset.valeur = vide;
        sans.setAttribute('role', 'radio');
        sans.title = rangee.dataset.aucune;
        sans.setAttribute('aria-label', rangee.dataset.aucune);
        rangee.appendChild(sans);
      }

      Layout.PALETTE.forEach(function (c) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'pastille';
        b.dataset.valeur = c.id;
        b.style.setProperty('--teinte', c.fill);
        b.setAttribute('role', 'radio');
        b.title = c.nom;
        b.setAttribute('aria-label', c.nom);
        rangee.appendChild(b);
      });

      rangee.addEventListener('click', function (ev) {
        var b = ev.target.closest('.pastille');
        if (!b) return;
        /* La couleur d'un jour s'applique au jour choisi juste au-dessus. */
        if (champ === 'dayColors') { Store.setDayColor(jourChoisi, b.dataset.valeur); return; }
        var patch = {};
        patch[champ] = b.dataset.valeur;
        Store.patch(patch);
      });
    });
  }

  function syncPastilles(doc) {
    syncJours(doc);
    document.querySelectorAll('.pastilles[data-couleur]').forEach(function (rangee) {
      var champ = rangee.dataset.couleur;
      var valeur = champ === 'dayColors' ? (doc.dayColors || [])[jourChoisi] : doc[champ];
      valeur = String(valeur || (champ === 'band' ? 'none' : ''));
      rangee.querySelectorAll('.pastille').forEach(function (b) {
        b.setAttribute('aria-checked', b.dataset.valeur === valeur ? 'true' : 'false');
      });
    });
  }

  /* ─────────────── couleur des jours ───────────────
     Un seul réglage pour le planning, le calendrier et la pastille du jour
     des cartes : c'est le même code couleur partout. */

  var jourChoisi = 0;

  function construireJours() {
    Layout.DAYS.forEach(function (jour, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'jour';
      b.dataset.jour = i;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-label', Layout.dayLabel(i));
      b.title = Layout.dayLabel(i);
      b.textContent = Layout.dayLabel(i).slice(0, 2);
      $('choix-jour').appendChild(b);
    });
    $('choix-jour').addEventListener('click', function (ev) {
      var b = ev.target.closest('.jour');
      if (!b) return;
      jourChoisi = parseInt(b.dataset.jour, 10);
      syncPastilles(Store.get());
    });
    $('btn-jours-depart').addEventListener('click', function () { Store.setDayColor(); });
  }

  function syncJours(doc) {
    var cartes = doc.kind === 'cards';
    $('opt-jours').hidden = !doc.dayColors || (cartes && !doc.showDay);
    if ($('opt-jours').hidden) return;

    /* Une planche de cartes n'affiche qu'un jour, un planning en montre cinq
       à sept : on ne propose que les jours visibles sur la feuille. */
    var visibles = doc.kind === 'week' ? doc.dayCount : 7;
    if (cartes) jourChoisi = doc.dayIndex;
    else if (jourChoisi >= visibles) jourChoisi = 0;

    $('choix-jour').querySelectorAll('.jour').forEach(function (b, i) {
      var teinte = Layout.dayColor(doc, i);
      b.style.setProperty('--jour-fond', teinte.fill);
      b.style.setProperty('--jour-encre', teinte.sur);
      b.hidden = cartes ? i !== doc.dayIndex : i >= visibles;
      b.setAttribute('aria-checked', i === jourChoisi ? 'true' : 'false');
    });
    $('btn-jours-depart').hidden = !doc.dayColors.some(Boolean);
  }

  /* ─────────────── activités par demi-journée ───────────────
     Une ligne par jour, plus une première ligne qui règle toute la semaine
     d'un coup. */

  var DEMIS = { rowsMorning: 'matin', rowsAfternoon: 'après-midi' };

  function construireSemaine() {
    for (var jour = -1; jour < 7; jour++) {
      var ligne = document.createElement('tr');
      var tete = document.createElement('th');
      var nom = document.createElement('span');
      tete.scope = 'row';
      nom.textContent = jour < 0 ? 'Tous' : Layout.dayLabel(jour);
      tete.appendChild(nom);
      ligne.appendChild(tete);
      if (jour < 0) ligne.className = 'semaine-tous';

      Object.keys(DEMIS).forEach(function (champ) {
        var choix = document.createElement('select');
        choix.className = 'select';
        choix.dataset.demi = champ;
        choix.dataset.jour = jour;
        choix.setAttribute('aria-label', 'Nombre d’activités, '
          + (jour < 0 ? 'tous les jours' : Layout.dayLabel(jour)) + ' ' + DEMIS[champ]);
        /* « – » : les jours diffèrent. Ce n'est pas un choix, juste un état. */
        if (jour < 0) choix.add(new Option('–', '', false, false));
        for (var n = 0; n <= 3; n++) choix.add(new Option(String(n), String(n)));
        if (jour < 0) choix.options[0].disabled = choix.options[0].hidden = true;

        var cellule = document.createElement('td');
        cellule.appendChild(choix);
        ligne.appendChild(cellule);
      });
      $('semaine-activites').appendChild(ligne);
    }

    $('semaine-activites').addEventListener('change', function (ev) {
      var champ = ev.target.dataset.demi;
      var jour = parseInt(ev.target.dataset.jour, 10);
      var n = parseInt(ev.target.value, 10);
      var patch = {};
      patch[champ] = Store.get()[champ].map(function (avant, j) {
        return jour < 0 || j === jour ? n : avant;
      });
      changerSemaine(patch);
    });
  }

  function syncSemaine(doc) {
    if (doc.kind !== 'week') return;
    $('semaine-activites').querySelectorAll('tr').forEach(function (ligne, i) {
      var jour = i - 1;
      ligne.hidden = jour >= doc.dayCount;
      if (jour >= 0) ligne.style.setProperty('--jour-fond', Layout.dayColor(doc, jour).fill);
      ligne.querySelectorAll('select').forEach(function (choix) {
        var valeurs = doc[choix.dataset.demi].slice(0, doc.dayCount);
        var pareil = valeurs.every(function (v) { return v === valeurs[0]; });
        choix.value = jour >= 0 ? String(valeurs[jour]) : (pareil ? String(valeurs[0]) : '');
      });
    });
  }

  /* Change la grille du planning, sans supprimer une carte remplie à l'insu
     de l'utilisateur, et sans perdre de vue la carte qu'il avait choisie. */
  function changerSemaine(patch) {
    proteger(Store.cartesRetirees(patch).some(remplie), function () {
      var choisie = Store.get().steps[Editor.getSelected()];
      Store.setWeek(patch);
      syncControls(Store.get());
      Editor.select(Math.max(0, Store.get().steps.indexOf(choisie)));
    });
  }

  function remplie(s) { return s.label || s.pictoId || s.photo || s.time; }

  // On demande avant de supprimer du contenu, jamais pour une case vide.
  function proteger(perte, suite) {
    if (!perte) { suite(); return; }
    var dlg = $('proteger');
    if (dlg.open) return;
    dlg.returnValue = '';
    dlg.addEventListener('close', function () {
      if (dlg.returnValue === 'continuer') suite();
      else {
        syncControls(Store.get());
        el.stepsCount.value = Store.get().steps.length;
        if (Store.get().kind === 'month') el.year.value = Store.get().year;
      }
    }, { once: true });
    dlg.showModal();
  }

  function changerType(type) {
    var doc = Store.get();
    proteger(type !== doc.kind && !supportVierge(doc), function () {
      if (doc.kind !== type) {
        Store.setKind(type);
        nouveauContexte();
      }
    });
  }

  function reduire(n, suite) {
    proteger(Store.get().steps.slice(n).some(remplie), suite);
  }

  function changerNombre(valeur) {
    var n = Math.max(1, parseInt(valeur, 10) || 1);
    reduire(n, function () { Store.setCount(n); el.stepsCount.value = Store.get().steps.length; });
  }

  function changerMois(an, mois) {
    var d = Store.get();
    an = Math.max(2000, Math.min(2100, parseInt(an,10) || d.year));
    reduire(Layout.daysInMonth(an, mois), function () { Store.setMonth(an, mois); });
  }

  function bindOptions() {
    $('copie-support').addEventListener('click', function () {
      $('btn-save').click();
      $('copie-info').hidden = false;
    });
    $('proteger').addEventListener('close', function () { $('copie-info').hidden = true; });
    construirePastilles();
    construireJours();
    construireSemaine();
    document.querySelectorAll('.seg[data-opt]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var opt = btn.dataset.opt;
        var value = btn.dataset.value;
        if (opt === 'kind') changerType(value);
        else if (opt === 'orientation') Store.setOrientation(value);
        else if (opt === 'repeat') Store.patch({ repeat: value === 'true' });
        else if (opt === 'font') choisirPolice(value);
        else {
          var patch = {};
          patch[opt] = value;
          Store.patch(patch);
        }
      });
    });

    /* Grille des cartes, notée « colonnes x lignes ». */
    document.querySelectorAll('.seg[data-grid]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.dataset.grid.split('x');
        var cols = Number(parts[0]), rows = Number(parts[1]);
        reduire(cols * rows, function () { Store.setCards({ cardCols: cols, cardRows: rows }); });
      });
    });

    /* Grille du TLA : colonnes et lignes. */
    document.querySelectorAll('.seg[data-tla]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var patch = {};
        patch[btn.dataset.tla] = parseInt(btn.dataset.value, 10);
        var grid = Object.assign({}, Store.get(), patch);
        reduire(grid.tlaRows * grid.tlaCols, function () { Store.setTla(patch); });
      });
    });

    /* Choix de la catégorie : agit sur la case sélectionnée. */
    Layout.TLA_CATEGORIES.forEach(function (cat) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cat';
      b.dataset.cat = cat.id;
      b.setAttribute('role', 'radio');
      b.title = cat.nom + ' — ' + cat.exemple;

      var puce = document.createElement('span');
      puce.className = 'cat-chip';
      puce.style.background = cat.fill;
      var nom = document.createElement('span');
      nom.textContent = cat.nom;

      b.appendChild(puce);
      b.appendChild(nom);
      el.tlaCats.appendChild(b);
    });

    el.tlaCats.addEventListener('click', function (ev) {
      var b = ev.target.closest('.cat');
      if (!b) return;
      Store.setCategory(Editor.getSelected(), b.dataset.cat);
    });

    /* Le logo ramène à l'accueil, comme sur un site. Le support en cours
       n'est pas touché : on peut y revenir sans rien choisir. */
    $('btn-logo').addEventListener('click', function () { if (el.accueil.hidden) montrerAccueil(true); });
    el.accueilRetour.addEventListener('click', function () { montrerAccueil(false); });

    $('btn-tla-suggest').addEventListener('click', function () {
      proteger(Store.get().steps.some(remplie), suggestTlaBoard);
    });

    /* « Voir un exemple » des autres types : même chemin que le tableau de
       base du TLA, qui est l'exemple du sien. */
    document.querySelectorAll('.btn-exemple[data-exemple]').forEach(function (btn) {
      btn.replaceChildren(icone('voir'), libelleExemple(btn.dataset.exemple));
      btn.addEventListener('click', function () { chargerExemple(btn.dataset.exemple, btn); });
    });

    /* Jour de la pastille des cartes. */
    Layout.DAYS.forEach(function (day, i) {
      var opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = Layout.dayLabel(i);
      el.cardsDay.appendChild(opt);
    });
    el.cardsDay.addEventListener('change', function () {
      Store.patch({ dayIndex: parseInt(el.cardsDay.value, 10) || 0 });
    });

    /* Nombre de jours affichés du planning. */
    document.querySelectorAll('.seg[data-week]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var patch = {};
        patch[btn.dataset.week] = parseInt(btn.dataset.value, 10);
        changerSemaine(patch);
      });
    });

    /* La photo du jeune est commune au planning et au calendrier. */
    ['btn-week-photo', 'btn-month-photo'].forEach(function (id) {
      $(id).addEventListener('click', function () {
        photoTarget = 'doc';
        el.filePhoto.click();
      });
    });
    ['btn-week-photo-clear', 'btn-month-photo-clear'].forEach(function (id) {
      $(id).addEventListener('click', function () { Store.patch({ photo: null }); });
    });

    /* Calendrier : mois et année. */
    Layout.MONTHS.forEach(function (nom, i) {
      var opt = document.createElement('option');
      opt.value = String(i + 1);
      opt.textContent = nom;
      el.month.appendChild(opt);
    });
    el.month.addEventListener('change', function () {
      changerMois(Store.get().year, parseInt(el.month.value, 10));
    });
    el.year.addEventListener('change', function () {
      changerMois(parseInt(el.year.value, 10), Store.get().month);
    });
    $('year-minus').addEventListener('click', function () {
      changerMois(Store.get().year - 1, Store.get().month);
    });
    $('year-plus').addEventListener('click', function () {
      changerMois(Store.get().year + 1, Store.get().month);
    });

    Object.keys(CHECKS).forEach(function (id) {
      $(id).addEventListener('change', function (ev) {
        var patch = {};
        patch[CHECKS[id]] = ev.target.checked;
        Store.patch(patch);
        if (CHECKS[id] === 'nocolor' && lastResults.length) renderResults(lastResults);
      });
    });

    el.stepsCount.addEventListener('change', function () {
      changerNombre(el.stepsCount.value);
    });
    $('steps-minus').addEventListener('click', function () {
      changerNombre(Store.get().steps.length - 1);
    });
    $('steps-plus').addEventListener('click', function () {
      changerNombre(Store.get().steps.length + 1);
    });

    el.cols.addEventListener('change', function () {
      Store.patch({ cols: parseInt(el.cols.value, 10) || 0 });
    });

    el.docTitle.addEventListener('input', function () {
      Store.patch({ title: el.docTitle.value });
    });
    el.docSubtitle.addEventListener('input', function () {
      Store.patch({ subtitle: el.docSubtitle.value });
    });

    el.zoom.addEventListener('input', reglerZoom);
  }

  function reglerZoom() {
    el.sheetWrap.style.setProperty('--zoom', el.zoom.value);
    el.zoomOut.value = el.zoom.value + ' %';
    Editor.rescale();
  }

  /* Remet les contrôles en accord avec le document (sans gêner la saisie). */
  function syncControls(doc) {
    document.querySelectorAll('.seg[data-opt]').forEach(function (btn) {
      var active = String(doc[btn.dataset.opt]) === btn.dataset.value;
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });
    document.querySelectorAll('.seg[data-week]').forEach(function (btn) {
      var active = String(doc[btn.dataset.week]) === btn.dataset.value;
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });
    syncPastilles(doc);
    syncSemaine(doc);
    document.querySelectorAll('.seg[data-grid]').forEach(function (btn) {
      var active = btn.dataset.grid === doc.cardCols + 'x' + doc.cardRows;
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });
    document.querySelectorAll('.seg[data-tla]').forEach(function (btn) {
      var actif = String(doc[btn.dataset.tla]) === btn.dataset.value;
      btn.setAttribute('aria-checked', actif ? 'true' : 'false');
    });

    /* Un seul panneau de réglages visible : celui du type en cours. */
    document.querySelectorAll('[data-kind-panel]').forEach(function (panel) {
      panel.hidden = panel.dataset.kindPanel !== doc.kind;
    });
    $('btn-week-photo-clear').hidden = !doc.photo;
    $('btn-month-photo-clear').hidden = !doc.photo;
    $('nom-reglage').textContent = noms[doc.kind];
    $('nom-support').textContent = String(doc.title || '').trim() || 'Titre et consigne';

    if (doc.kind === 'month') {
      el.month.value = String(doc.month);
      if (document.activeElement !== el.year) el.year.value = doc.year;
    }
    if (doc.kind === 'cards') el.cardsDay.value = String(doc.dayIndex);
    syncTlaCategory();

    Object.keys(CHECKS).forEach(function (id) {
      $(id).checked = !!doc[CHECKS[id]];
    });

    if (document.activeElement !== el.stepsCount) {
      el.stepsCount.value = doc.steps.length;
    }
    el.cols.value = String(doc.cols);

    if (document.activeElement !== el.docTitle && el.docTitle.value !== doc.title) {
      el.docTitle.value = doc.title;
    }
    if (document.activeElement !== el.docSubtitle && el.docSubtitle.value !== doc.subtitle) {
      el.docSubtitle.value = doc.subtitle;
    }
  }

  /* ────── Police des supports ──────
     Luciole doit être téléchargée puis réellement disponible avant qu'on
     mesure la planche : sinon la première mise en page est calculée avec les
     métriques d'Arial et le texte tombe à côté. D'où le nouveau rendu après
     chargement. */

  async function choisirPolice(id) {
    Store.patch({ font: id });
    if (id !== 'luciole') return;

    var btns = document.querySelectorAll('.seg[data-opt="font"]');
    btns.forEach(function (b) { b.disabled = true; });
    try {
      await Fonts.preparerEcran(id);
      Editor.render(Store.get());
    } catch (err) {
      Store.patch({ font: 'arial' });
      toast('Police Luciole indisponible (' + err.message + '). Retour à Arial.', 'error');
    } finally {
      btns.forEach(function (b) { b.disabled = false; });
    }
  }

  /* ────── Tableau de base du TLA ──────
     Un seul bouton pose l'agencement, les mots du quotidien et les
     pictogrammes : c'est ce qui permet à quelqu'un de non formé d'obtenir un
     tableau juste sans rien construire. */

  /* Classe les résultats : d'abord ceux dont le mot-clé correspond vraiment.
     Sans ce tri, un mot court tombe sur un homographe — « on » donnait
     l'interrupteur, « aussi » donnait « pendant ». */
  async function suggestTlaBoard() {
    var doc = Store.get();
    Store.suggestTla(true);

    var btn = $('btn-tla-suggest');
    var original = Array.from(btn.childNodes);
    btn.disabled = true;

    var mots = Store.get().steps.map(function (s) { return s.label || ''; });
    var bilan = await remplirPictogrammes(mots, doc.nocolor, function (fait, total) {
      btn.textContent = 'Pictogrammes ' + fait + ' / ' + total;
    });

    btn.disabled = false;
    btn.replaceChildren.apply(btn, original);
    annoncerBilan(bilan, 'Tableau de base prêt. Ajustez les mots qui ne conviennent pas.');
  }

  /* ────── Remplissage des pictogrammes ──────
     Sert au tableau de base du TLA comme aux exemples. On travaille mot par
     mot plutôt qu'en parallèle : ARASAAC limite le débit par adresse, et une
     rafale se fait couper. */

  /* `termes` : un mot à chercher par case, aligné sur les index du support.
     Une case sans mot est simplement sautée. */
  var chargement = 0;
  async function remplirPictogrammes(termes, nocolor, onProgress) {
    var cible = Store.get();
    var generation = ++chargement;
    var cases = cible.steps.slice();
    function intacte(i) {
      return generation === chargement && Store.get() === cible && cible.steps[i] === cases[i]
        && cases[i] && !cases[i].photo && !cases[i].pictoId;
    }
    var manques = [];
    var aVerifier = [];

    for (var i = 0; i < termes.length; i++) {
      /* Une entrée est soit un mot à chercher, soit { mot, picto } quand
         l'exemple désigne un pictogramme précis. ARASAAC donne le même
         mot-clé à toute une série — les sept gestes du lavage des mains, par
         exemple — et une recherche ne saurait pas lequel prendre. */
      if (generation !== chargement || cible !== Store.get()) return { annule: true };
      var entree = termes[i];
      var objet = entree && typeof entree === 'object';
      var mot = objet ? (entree.mot || '') : (entree || '');
      var impose = objet ? entree.picto : null;

      if (onProgress) onProgress(i + 1, termes.length);
      if (!mot && !impose) continue;

      try {
        if (impose) {
          /* On vérifie quand même que l'image arrive : sinon la case
             resterait vide sans que le bilan le signale. Une image absente
             n'est pas une coupure de réseau, d'où le filet local. */
          try {
            await Arasaac.loadImage(Arasaac.imageUrl(impose, 500, nocolor), false);
            if (intacte(i)) Store.patchStep(i, { pictoId: impose, pictoKeyword: mot });
          } catch (echec) { manques.push(mot); }
          continue;
        }

        var trouve = await Arasaac.resoudre(mot, nocolor);
        if (!trouve) { manques.push(mot); continue; }
        if (!trouve.exact) aVerifier.push(mot);
        if (intacte(i)) Store.patchStep(i, {
          pictoId: trouve.picto.id,
          pictoKeyword: trouve.picto.keyword || mot
        });
      } catch (err) {
        /* Réseau indisponible : inutile d'enchaîner cinquante échecs. */
        return { coupure: err.message, douteux: manques.concat(aVerifier) };
      }
    }
    return { douteux: manques.concat(aVerifier) };
  }

  /* Un pictogramme approximatif passe inaperçu si on ne le dit pas : mieux
     vaut nommer les cases douteuses que laisser un contresens sur la planche
     imprimée. */
  function annoncerBilan(bilan, messageSucces) {
    if (bilan.annule) return;
    if (bilan.coupure) {
      toast('Pictogrammes introuvables : ' + bilan.coupure, 'error');
      return;
    }
    if (bilan.douteux.length) {
      toast('À vérifier : ' + bilan.douteux.join(', ')
        + '. Touchez la case, puis cherchez un autre pictogramme ou ajoutez une photo.', 'error');
    } else {
      toast(messageSucces);
    }
  }

  /* La catégorie affichée suit la case sélectionnée, qui change sans
     enregistrement : elle est donc resynchronisée aussi à la sélection. */
  function syncTlaCategory() {
    var doc = Store.get();
    if (!doc || doc.kind !== 'tla' || !el.tlaCats) return;
    var step = doc.steps[Editor.getSelected()];
    var courante = (step && step.category) || '';
    el.tlaCats.querySelectorAll('.cat').forEach(function (b) {
      b.setAttribute('aria-checked', b.dataset.cat === courante ? 'true' : 'false');
    });
  }

  /* ────── Écran d'accueil ──────
     Un parent qui découvre Pictool voit des cadres vides sans savoir ce qu'il
     peut en faire. L'accueil montre les cinq supports et propose d'en ouvrir
     un déjà rempli. Il ne s'affiche que sur un support vierge, pour ne pas
     gêner qui sait déjà où il va. */

  function supportVierge(doc) {
    if (!doc) return false;
    if (doc.title || doc.subtitle || doc.photo) return false;
    return doc.steps.every(function (s) {
      return !remplie(s);
    });
  }

  function nouveauContexte() {
    Editor.select(0);
    el.zoom.value = 100;
    reglerZoom();
    el.searchInput.value = '';
    effacerResultats();
    document.querySelector('.stage-scroll').scrollTo(0, 0);
    document.querySelector('.panel-search').scrollTop = 0;
    document.querySelector('.panel-options').scrollTop = 0;
    document.querySelectorAll('.panel-options details').forEach(function (bloc) {
      bloc.open = bloc.id === 'reglage-support';
    });
    $('plier-titre').setAttribute('aria-expanded', 'false');
  }

  // Consulter l'accueil ne remplace jamais le support. Seul un choix confirmé le fait.
  function montrerAccueil(oui, premier) {
    fermerFichier();
    el.accueil.hidden = !oui;
    document.body.classList.toggle('en-accueil', oui);
    if (oui) {
      el.accueilRetour.hidden = !!premier;
      el.accueil.scrollTop = 0;
      document.querySelector('.accueil-titre').focus({ preventScroll: true });
    } else {
      setView('stage');
      $('btn-logo').focus({ preventScroll: true });
    }
  }

  function construireAccueil() {
    var fragment = document.createDocumentFragment();

    Exemples.liste().forEach(function (t) {
      noms[t.id] = t.nom;
      var carte = document.createElement('article');
      carte.dataset.support = t.id;
      carte.className = 'accueil-carte';

      var schema = document.createElement('div');
      schema.className = 'accueil-schema';
      schema.innerHTML = t.schema;

      var nom = document.createElement('h3');
      nom.className = 'accueil-nom';
      nom.textContent = t.nom;

      var usage = document.createElement('p');
      usage.className = 'accueil-usage';
      usage.textContent = usages[t.id];

      var actions = document.createElement('div');
      actions.className = 'accueil-actions';

      var voir = document.createElement('button');
      voir.type = 'button';
      voir.className = 'btn';
      voir.appendChild(icone('voir'));
      voir.appendChild(document.createTextNode(libelleExemple(t.id)));
      voir.dataset.exemple = t.id;

      var vide = document.createElement('button');
      vide.type = 'button';
      vide.className = 'btn btn-primary';
      vide.appendChild(icone('nouveau'));
      vide.appendChild(document.createTextNode('Commencer'));
      vide.dataset.vierge = t.id;

      actions.appendChild(vide);
      actions.appendChild(voir);
      [schema, nom, usage, actions].forEach(function (n) { carte.appendChild(n); });
      fragment.appendChild(carte);
    });

    el.accueilCartes.appendChild(fragment);

    el.accueilCartes.addEventListener('click', function (ev) {
      var btn = ev.target.closest('button');
      if (!btn) return;
      if (btn.dataset.vierge) {
        proteger(!supportVierge(Store.get()), function () {
          Store.reset(btn.dataset.vierge);
          nouveauContexte();
          montrerAccueil(false);
        });
      } else if (btn.dataset.exemple) {
        chargerExemple(btn.dataset.exemple, btn);
      }
    });
  }

  /* ────── Chargement d'un exemple ──────
     Même chemin que le tableau de base du TLA : on pose le support, puis on
     va chercher les pictogrammes un par un.
     Quand le support propose plusieurs exemples, on fait d'abord choisir :
     les points de suspension du bouton préviennent qu'une fenêtre suit. */

  function libelleExemple(kind) {
    return Exemples.propositions(kind).length > 1
      ? 'Voir un exemple…' : 'Voir un exemple';
  }

  /* Une image dans chaque bouton, y compris ceux fabriqués ici : on reprend
     par <use> les symboles définis en tête de la page, donc rien n'est
     dessiné deux fois et rien n'est téléchargé. */
  function icone(nom) {
    var SVG = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', 'ico');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    var u = document.createElementNS(SVG, 'use');
    u.setAttribute('href', '#i-' + nom);
    svg.appendChild(u);
    return svg;
  }

  function chargerExemple(kind, bouton) {
    var choix = Exemples.propositions(kind);
    if (choix.length > 1) { demanderExemple(kind, choix, bouton); return; }
    proteger(!supportVierge(Store.get()), function () { ouvrirExemple(kind, choix.length ? choix[0].id : null, bouton); });
  }

  function demanderExemple(kind, choix, bouton) {
    el.choixListe.textContent = '';
    choix.forEach(function (p) {
      var item = document.createElement('button');
      item.type = 'button';
      item.className = 'choix-item';

      var nom = document.createElement('b');
      nom.textContent = p.nom;
      var detail = document.createElement('span');
      detail.textContent = p.detail;

      item.appendChild(nom);
      item.appendChild(detail);
      item.addEventListener('click', function () { el.choix.close(p.id); });
      el.choixListe.appendChild(item);
    });

    /* `returnValue` survit à la fermeture précédente : sans ce vidage, rouvrir
       puis annuler rechargerait le choix d'avant. */
    el.choix.returnValue = '';
    el.choix.showModal();
    el.choix.addEventListener('close', function surChoix() {
      el.choix.removeEventListener('close', surChoix);
      var id = el.choix.returnValue;
      if (id) proteger(!supportVierge(Store.get()), function () { ouvrirExemple(kind, id, bouton); });
    });
  }

  async function ouvrirExemple(kind, idProposition, bouton) {
    var termes = Exemples.preparer(kind, idProposition);
    if (!termes) return;

    nouveauContexte();
    montrerAccueil(false);

    var original = bouton && Array.from(bouton.childNodes);
    if (bouton) bouton.disabled = true;

    var bilan = await remplirPictogrammes(termes, Store.get().nocolor, function (fait, total) {
      if (bouton) bouton.textContent = 'Pictogrammes ' + fait + ' / ' + total;
    });

    if (bouton) { bouton.disabled = false; bouton.replaceChildren.apply(bouton, original); }
    annoncerBilan(bilan, 'Exemple ouvert. Vous pouvez le modifier.');
  }

  /* ────── Barre d'actions de la carte (écran tactile) ──────
     Sur un téléphone, les boutons ne tiennent pas dans la carte : ils sont
     regroupés ici et agissent sur la carte sélectionnée. */

  function bindTouchbar() {
    $('tb-prev').addEventListener('click', function () {
      var i = Editor.getSelected();
      Store.moveStep(i, i - 1);
      Editor.select(Math.max(0, i - 1));
    });
    $('tb-next').addEventListener('click', function () {
      var i = Editor.getSelected();
      Store.moveStep(i, i + 1);
      Editor.select(i + 1);
    });
    /* Saisie du texte et de l'heure depuis la barre : dans la carte, à
       l'échelle du papier, le champ ferait 6 px et le navigateur zoomerait. */
    el.tbText.addEventListener('input', function () {
      Store.patchStep(Editor.getSelected(), { label: el.tbText.value });
    });
    el.tbTime.addEventListener('input', function () {
      Store.patchStep(Editor.getSelected(), { time: el.tbTime.value });
    });
    $('tb-photo').addEventListener('click', function () {
      requestPhoto(Editor.getSelected());
    });
    $('tb-clear').addEventListener('click', function () {
      Store.clearStep(Editor.getSelected());
    });
    $('tb-remove').addEventListener('click', function () {
      Store.removeStep(Editor.getSelected());
    });
  }

  function syncTouchbar(doc) {
    if (!doc) return;
    var i = Editor.getSelected();
    var n = doc.steps.length;

    el.touchbarLabel.textContent = repere(doc, i);

    /* Les jours d'un calendrier ne se réordonnent pas, et en mode
       « même pictogramme » il n'y a qu'une seule carte à remplir. */
    /* Dans un TLA, la position d'un mot ne doit pas bouger : le jeune la
       mémorise. Le déplacement est donc neutralisé, comme pour un calendrier. */
    var fige = doc.kind === 'month' || doc.kind === 'tla'
      || (doc.kind === 'cards' && doc.repeat);
    // Une flèche en bout de liste reste en place pour ne pas déplacer sa voisine.
    $('tb-prev').hidden = $('tb-next').hidden = fige || n <= 1;
    $('tb-prev').disabled = i <= 0;
    $('tb-next').disabled = i >= n - 1;
    $('tb-remove').hidden = doc.kind !== 'sequence' || n <= 1;

    /* Les champs suivent la carte sélectionnée, sans gêner une saisie en cours. */
    var step = doc.steps[i] || {};
    if (document.activeElement !== el.tbText) el.tbText.value = step.label || '';
    el.tbText.placeholder = doc.kind === 'sequence' ? 'Texte de l’étape' : 'Texte de la case';

    var heureUtile = doc.kind === 'cards' && doc.showTime;
    el.tbTime.hidden = !heureUtile;
    if (heureUtile && document.activeElement !== el.tbTime) el.tbTime.value = step.time || '';
  }


  /* La planche change de largeur avec la fenêtre. Les navigateurs récents
     s'en chargent seuls (requêtes de conteneur) ; pour les autres, Editor
     recalcule l'échelle, et ne fait rien si elle est déjà automatique. */
  function bindRedimensionnement() {
    var minuteur = null;
    window.addEventListener('resize', function () {
      clearTimeout(minuteur);
      minuteur = setTimeout(function () {
        Editor.rescale();
        if (document.body.dataset.view === 'search') syncEtapeCourante(Store.get());
      }, 150);
    });
  }

  /* ─────────────── photos ─────────────── */

  function bindPhotos() {
    el.filePhoto.addEventListener('change', async function () {
      var file = el.filePhoto.files && el.filePhoto.files[0];
      el.filePhoto.value = '';
      var target = photoTarget;
      photoTarget = -1;
      if (!file || target === -1) return;
      var doc = Store.get();
      var step = doc.steps[target];
      try {
        var dataUrl = await Store.readPhoto(file);
        // Une autre planche a pu être ouverte pendant le décodage de la photo.
        if (Store.get() !== doc || doc.steps[target] !== step) return;
        if (target === 'doc') {
          Store.patch({ photo: dataUrl });
          toast('Photo ajoutée en en-tête.');
        } else {
          Store.patchStep(target, { photo: dataUrl, pictoId: null, pictoKeyword: '' });
          toast('Photo ajoutée · ' + repere(doc, target));
        }
      } catch (err) {
        toast('Photo illisible : ' + err.message, 'error');
      }
    });
  }

  /* Photo déposée sur une carte par glisser-déposer. Même traitement que le
     bouton photo : l'image est réduite avant d'être stockée, et ne quitte
     jamais l'appareil. */
  async function dropPhoto(index, file) {
    if (!file || file.type.indexOf('image/') !== 0) {
      toast('Ce fichier n\'est pas une image.', 'error');
      return;
    }
    var doc = Store.get(), step = doc.steps[index];
    try {
      var dataUrl = await Store.readPhoto(file);
      if (Store.get() !== doc || doc.steps[index] !== step) return;
      Store.patchStep(index, { photo: dataUrl, pictoId: null, pictoKeyword: '' });
      toast('Photo ajoutée · ' + repere(doc, index));
    } catch (err) {
      toast('Photo illisible : ' + err.message, 'error');
    }
  }

  /* Garde-fou : un fichier lâché à côté d'une carte ferait quitter
     l'application au navigateur, qui afficherait l'image à sa place — le
     support semble alors avoir disparu derrière une photo plein écran. */
  function bindDepotFichiers() {
    ['dragover', 'drop'].forEach(function (type) {
      document.addEventListener(type, function (ev) {
        if (!ev.dataTransfer) return;
        var types = ev.dataTransfer.types || [];
        if (Array.prototype.indexOf.call(types, 'Files') < 0) return;

        ev.preventDefault();
        if (type === 'drop' && !ev.target.closest('#sheet-grid .cell')) {
          toast('Déposez la photo directement sur une carte de la planche.');
        }
      });
    });
  }

  function requestPhoto(index) {
    photoTarget = index;
    el.filePhoto.click();
  }

  /* ─────────────── fichiers ─────────────── */

  function fermerFichier() {
    $('btn-fichier').setAttribute('aria-expanded', 'false');
  }

  function bindFiles() {
    var fichier = $('btn-fichier');
    var titre = $('plier-titre');
    fichier.addEventListener('click', function () {
      fichier.setAttribute('aria-expanded', fichier.getAttribute('aria-expanded') !== 'true');
    });
    titre.addEventListener('click', function () {
      var ouvrir = titre.getAttribute('aria-expanded') !== 'true';
      titre.setAttribute('aria-expanded', ouvrir);
      if (ouvrir) el.docTitle.focus();
    });
    document.addEventListener('click', function (e) {
      if (!fichier.contains(e.target)) fermerFichier();
    });
    document.addEventListener('focusin', function (e) {
      if (!e.target.closest('.topbar-actions')) fermerFichier();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      if (fichier.getAttribute('aria-expanded') === 'true') {
        fermerFichier();
        fichier.focus();
      } else if (titre.getAttribute('aria-expanded') === 'true') {
        titre.setAttribute('aria-expanded', 'false');
        titre.focus();
      }
    });
    $('copie-secours').addEventListener('click', function () { $('btn-save').click(); });
    $('btn-save').addEventListener('click', function () {
      var doc = Store.get();
      var blob = new Blob([Store.toJSONString()], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = Layout.slugify(doc.title) + '.pictool.json';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      toast('Téléchargement de la copie modifiable (.pictool.json). Utilisez « Ouvrir » pour la reprendre.');
    });

    $('btn-open').addEventListener('click', function () { el.fileOpen.click(); });

    el.fileOpen.addEventListener('change', function () {
      var file = el.fileOpen.files && el.fileOpen.files[0];
      el.fileOpen.value = '';
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var donnees = JSON.parse(reader.result);
          Store.verifierFichier(donnees);
          proteger(!supportVierge(Store.get()), function () {
            Store.loadFrom(donnees);
            nouveauContexte();
            montrerAccueil(false);
            toast('Support ouvert.');
          });
        } catch (err) {
          toast('Ce fichier n\'est pas un support Pictool valide.', 'error');
        }
      };
      reader.onerror = function () { toast('Lecture du fichier impossible.', 'error'); };
      reader.readAsText(file);
    });

    $('btn-new').addEventListener('click', function () {
      montrerAccueil(true);
    });

    document.addEventListener('keydown', function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && (ev.key || '').toLowerCase() === 's') {
        ev.preventDefault();
        if (el.accueil.hidden || !el.accueilRetour.hidden) $('btn-save').click();
      }
    });
  }

  /* ─────────────── export PDF ─────────────── */

  function confirmerImages(nombre) {
    var dlg = $('images-absentes');
    $('detail-absentes').textContent = (nombre === 1 ? 'Une image manque' : nombre + ' images manquent')
      + ' dans le PDF. Annulez pour vérifier le support avant l’impression.';
    return new Promise(function (resolve) {
      dlg.returnValue = '';
      dlg.addEventListener('close', function () {
        resolve(dlg.returnValue === 'continuer');
      }, { once: true });
      dlg.showModal();
    });
  }

  function bindPdf() {
    var btn = $('btn-pdf');
    var original = Array.from(btn.childNodes);

    btn.addEventListener('click', async function () {
      btn.disabled = true;
      btn.textContent = 'PDF…';
      try {
        var result = await PdfExport.exportPdf(JSON.parse(Store.toJSONString()), function (done, total) {
          btn.textContent = done + '/' + total;
        }, confirmerImages);
        if (result.annule) return;
        if (result.warnings.length) toast(result.warnings.join(' '), 'error');
        else toast('PDF créé : ' + result.name);
      } catch (err) {
        toast('Export impossible : ' + err.message, 'error');
      } finally {
        btn.disabled = false;
        btn.replaceChildren.apply(btn, original);
      }
    });
  }

  /* ────── Thème clair / sombre ──────
     Même mécanique que Com'On, dont Pictool est le compagnon : on suit le
     réglage du système, et le choix explicite de l'utilisateur l'emporte dès
     qu'il touche au bouton. Il est mémorisé pour les visites suivantes.

     La planche, elle, ne change jamais : elle représente du papier. */

  var CLE_THEME = 'pictool.theme';

  function themeActuel() {
    var t = document.documentElement.dataset.theme;
    if (t === 'clair' || t === 'sombre') return t;
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches)
      ? 'clair' : 'sombre';
  }

  function majBoutonTheme() {
    var clair = themeActuel() === 'clair';
    /* On montre l'icône du thème vers lequel on irait. */
    $('icone-soleil').toggleAttribute('hidden', clair);
    $('icone-lune').toggleAttribute('hidden', !clair);
    $('btn-theme').setAttribute('aria-label',
      clair ? 'Passer en thème sombre' : 'Passer en thème clair');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = clair ? '#EEF2F6' : '#1D2733';
  }

  function appliquerTheme(t) {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem(CLE_THEME, t); } catch (err) { /* mémoire pleine */ }
    majBoutonTheme();
    /* Le thème ne change aucune dimension, mais le passage clair/sombre
       modifie les ombres : un nouveau rendu garde l'aperçu exact. */
    if (Store.get()) Editor.render(Store.get());
  }

  function bindTheme() {
    var choix = null;
    try { choix = localStorage.getItem(CLE_THEME); } catch (err) { choix = null; }
    if (choix === 'clair' || choix === 'sombre') document.documentElement.dataset.theme = choix;
    majBoutonTheme();

    $('btn-theme').addEventListener('click', function () {
      appliquerTheme(themeActuel() === 'clair' ? 'sombre' : 'clair');
    });

    /* Tant que l'utilisateur n'a rien choisi, on suit le système. */
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: light)');
      var suivre = function () {
        if (!document.documentElement.dataset.theme) majBoutonTheme();
      };
      if (mq.addEventListener) mq.addEventListener('change', suivre);
      else if (mq.addListener) mq.addListener(suivre);
    }
  }

  /* ─────────────── démarrage ─────────────── */

  function start() {
    el.toast = $('toast');
    el.searchForm = $('search-form');
    el.searchInput = $('search-input');
    el.searchStatus = $('search-status');
    el.searchResults = $('search-results');
    el.stepsCount = $('steps-count');
    el.cols = $('opt-cols');
    el.month = $('opt-month');
    el.year = $('opt-year');
    el.cardsDay = $('opt-cards-day-index');
    el.touchbarLabel = $('touchbar-label');
    el.tlaCats = $('tla-categories');
    el.tbText = $('tb-text');
    el.tbTime = $('tb-time');
    el.docTitle = $('doc-title');
    el.docSubtitle = $('doc-subtitle');
    el.zoom = $('zoom');
    el.zoomOut = $('zoom-out');
    el.sheetWrap = $('sheet-wrap');
    el.filePhoto = $('file-photo');
    el.fileOpen = $('file-open');
    el.accueil = $('accueil');
    el.accueilCartes = $('accueil-cartes');
    el.accueilRetour = $('accueil-retour');
    el.choix = $('choix-exemple');
    el.choixListe = $('choix-liste');

    Editor.init({
      requestPhoto: requestPhoto,
      toast: toast,
      onSelect: function () { syncTouchbar(Store.get()); syncTlaCategory(); syncEtapeCourante(Store.get()); },
      dropPhoto: dropPhoto
    });
    Store.onSave(function (ok) { $('alerte-stockage').hidden = ok; });
    Store.onError(function (msg) { toast(msg, 'error'); });
    Store.on(function (doc) {
      Editor.render(doc);
      syncControls(doc);
      syncTouchbar(doc);
      syncEtapeCourante(doc);
    });

    bindTheme();
    bindViewTabs();
    bindSearch();
    bindOptions();
    bindTouchbar();
    bindDepotFichiers();
    bindRedimensionnement();
    bindPhotos();
    bindFiles();
    bindPdf();
    construireAccueil();

    reglerZoom();

    /* Un support enregistré en Luciole doit retrouver sa police au démarrage. */
    var depart = Store.init();
    if (depart && depart.font === 'luciole') {
      Fonts.preparerEcran('luciole')
        .then(function () { Editor.render(Store.get()); })
        .catch(function () { Store.patch({ font: 'arial' }); });
    }
    Editor.select(0);

    /* Premier lancement, ou support vidé : on montre ce qu'on peut fabriquer
       plutôt qu'une planche vide. */
    if (supportVierge(depart)) montrerAccueil(true, true);
    else montrerAccueil(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})(window);
