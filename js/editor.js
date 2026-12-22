/* editor.js — rendu de la planche et édition des cartes.
   Le séquentiel et le planning partagent la même carte (`.cell`) et le même
   outillage : sélection, texte, photo, glisser-déposer. Seule la disposition
   change d'un type de support à l'autre. */
(function (global) {
  'use strict';

  var PICTO_MIME = 'application/x-pictool-picto';
  var STEP_MIME = 'application/x-pictool-step';
  var INVITE = 'Pictogramme ou photo';      // dans les cases vides, à l'écran seulement

  var sheet, wrap, grid, titleEl, subtitleEl, photoEl, endTextEl, licenceEl;
  var formatLabel, stepsLabel;
  var hooks = {
    requestPhoto: function () {}, toast: function () {},
    onSelect: function () {}, dropPhoto: function () {}
  };
  var selected = 0;
  var cells = [];
  var lastShape = '';

  /* ─────────────── icônes ─────────────── */

  function svg(inner) {
    return '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">'
      + inner + '</svg>';
  }
  var ICONS = {
    grip: svg('<g fill="currentColor">'
      + '<circle cx="6" cy="4" r="1.25"/><circle cx="10" cy="4" r="1.25"/>'
      + '<circle cx="6" cy="8" r="1.25"/><circle cx="10" cy="8" r="1.25"/>'
      + '<circle cx="6" cy="12" r="1.25"/><circle cx="10" cy="12" r="1.25"/></g>'),
    photo: svg('<rect x="1.6" y="3" width="12.8" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/>'
      + '<circle cx="5.4" cy="6.4" r="1.05" fill="currentColor"/>'
      + '<path d="M2.4 12.2l3.6-3.6 2.4 2.4 2-2 3.2 3.2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>'),
    clear: svg('<path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'),
    trash: svg('<path d="M3 5h10M6.4 5V3.4h3.2V5M4.6 5l.6 8h5.6l.6-8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>'),
    prev: svg('<path d="M9.8 3.5L5.3 8l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>'),
    next: svg('<path d="M6.2 3.5L10.7 8l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>')
  };

  /* ─────────────── fabrication d'une carte ─────────────── */

  function createCell() {
    var cell = document.createElement('div');
    cell.className = 'cell';
    cell.tabIndex = 0;

    var number = document.createElement('div');
    number.className = 'cell-number';

    var tools = document.createElement('div');
    tools.className = 'cell-tools';
    /* Sur écran tactile, la poignée de glissement est remplacée par deux
       flèches : le glisser-déposer HTML ne fonctionne pas au doigt. */
    tools.innerHTML =
        '<button class="tool tool-grab" type="button" data-act="grab" title="Déplacer la carte" draggable="true">' + ICONS.grip + '</button>'
      + '<button class="tool tool-move" type="button" data-act="prev" title="Reculer la carte">' + ICONS.prev + '</button>'
      + '<button class="tool tool-move" type="button" data-act="next" title="Avancer la carte">' + ICONS.next + '</button>'
      + '<button class="tool" type="button" data-act="photo" title="Ajouter une photo">' + ICONS.photo + '</button>'
      + '<button class="tool" type="button" data-act="clear" title="Vider la carte">' + ICONS.clear + '</button>'
      + '<button class="tool tool-danger" type="button" data-act="remove" title="Supprimer l\'étape">' + ICONS.trash + '</button>';

    var media = document.createElement('div');
    media.className = 'cell-media';

    var img = document.createElement('img');
    img.alt = '';
    img.hidden = true;
    img.draggable = false;

    var empty = document.createElement('div');
    empty.className = 'cell-empty';
    empty.innerHTML = '<b>+</b><span>' + INVITE.replace(' ', ' <br>') + '</span>';

    /* Si le pictogramme ne peut pas être téléchargé — fichier absent chez
       ARASAAC, connexion coupée, débit limité par un VPN ou un réseau
       d'établissement — on remet l'invite plutôt qu'une icône d'image cassée.
       La case reste utilisable : on peut y mettre une photo. */
    img.addEventListener('error', function () {
      img.hidden = true;
      empty.hidden = false;
    });
    media.appendChild(img);
    media.appendChild(empty);

    var label = document.createElement('textarea');
    label.className = 'cell-label';
    label.rows = 1;
    /* Les supports de l'IME formulent les étapes à la première personne. */
    label.placeholder = 'Je…';
    label.spellcheck = false;

    cell.appendChild(number);
    cell.appendChild(tools);
    cell.appendChild(media);
    cell.appendChild(label);

    cell._parts = { number: number, img: img, empty: empty, label: label, tools: tools };
    return cell;
  }

  function ensureCells(n) {
    while (cells.length < n) cells.push(createCell());
    while (cells.length > n) {
      var removed = cells.pop();
      if (removed.parentNode) removed.parentNode.removeChild(removed);
    }
  }

  /* Remplit une carte. `opts` : labelPosition, number (ou null), arrow,
     nocolor, removable. */
  function fillCell(cell, step, index, opts) {
    var p = cell._parts;

    cell.dataset.index = index;
    p.label.setAttribute('aria-label', 'Texte de la case ' + (index + 1));
    cell.dataset.label = opts.labelPosition;
    cell.classList.toggle('is-selected', index === selected);
    cell.classList.remove('arrow-right', 'arrow-down');
    if (opts.arrow) cell.classList.add('arrow-' + opts.arrow);

    if (opts.number == null) {
      p.number.hidden = true;
    } else {
      p.number.hidden = false;
      p.number.textContent = String(opts.number);
    }

    var removeBtn = p.tools.querySelector('[data-act="remove"]');
    if (removeBtn) removeBtn.hidden = !opts.removable;

    var src = '';
    if (step.photo) src = step.photo;
    else if (step.pictoId) src = Arasaac.imageUrl(step.pictoId, 500, opts.nocolor);

    if (src) {
      if (p.img.getAttribute('src') !== src) p.img.setAttribute('src', src);
      p.img.hidden = false;
      p.empty.hidden = true;
    } else {
      p.img.hidden = true;
      p.img.removeAttribute('src');
      p.empty.hidden = false;
    }

    if (document.activeElement !== p.label && p.label.value !== step.label) {
      p.label.value = step.label;
    }
  }

  function labelText(doc, step) {
    var t = step.label || '';
    return doc.uppercase ? t.toUpperCase() : t;
  }

  /* ─────────────── rendu ─────────────── */

  /* ─────────────── échelle de la planche ───────────────
     Les dimensions de la planche reposent sur l'unité `cqw` (requêtes de
     conteneur), apparue dans les navigateurs en 2022. Un navigateur plus
     ancien ne la connaît pas : `--mm` devient invalide, et la planche perd
     d'un coup toutes ses dimensions — les cases n'ont plus de hauteur et
     épousent leur contenu, si bien qu'une photo verticale fait grandir son
     cadre.

     Pour ces navigateurs-là, et pour eux seuls, l'échelle est recalculée en
     pixels depuis le JavaScript. Les navigateurs récents gardent le calcul
     automatique du CSS, qui suit les redimensionnements tout seul. */

  var ECHELLE_CSS = !!(global.CSS && CSS.supports && CSS.supports('width', '1cqw'));
  var dernierePage = null;

  function appliquerEchelle(page) {
    dernierePage = page;
    if (ECHELLE_CSS) return;
    var largeur = wrap.getBoundingClientRect().width;
    if (largeur > 0) sheet.style.setProperty('--mm', (largeur / page.w) + 'px');
  }

  /* Appelé quand la largeur de la planche change sans que le document bouge :
     zoom, ou fenêtre redimensionnée. */
  function rescale() {
    if (ECHELLE_CSS || !dernierePage) return;
    appliquerEchelle(dernierePage);
  }

  function render(doc) {
    /* La mesure du texte doit suivre la police du support : elle décide des
       coupures de lignes, que le PDF reproduira. */
    Layout.useFont(doc.font);

    var page = Layout.pageSize(doc.format, doc.paper);
    var pt = Layout.TEXT_PT[doc.textSize] || Layout.TEXT_PT.m;

    wrap.dataset.paper = doc.paper;
    sheet.dataset.kind = doc.kind;
    sheet.dataset.font = doc.font || 'arial';
    sheet.style.setProperty('--page-w', page.w);
    appliquerEchelle(page);
    sheet.style.setProperty('--page-h', page.h);
    sheet.style.setProperty('--title-pt', pt.title);
    sheet.style.setProperty('--subtitle-pt', pt.subtitle);
    sheet.dataset.uppercase = String(!!doc.uppercase);
    sheet.dataset.borders = String(!!doc.borders);
    /* Couleur de l'encadré du titre, commune aux cinq supports : la teinte et
       son encre passent par deux variables, le reste est dans la feuille. */
    var teinte = Layout.couleur(doc.titleColor);
    sheet.dataset.titrecouleur = teinte ? 'true' : 'false';
    sheet.style.setProperty('--titre-fond', teinte ? teinte.fill : 'transparent');
    sheet.style.setProperty('--titre-encre', teinte ? teinte.ink : 'inherit');
    sheet.classList.toggle('is-untitled', !doc.title && !doc.subtitle && !doc.photo);

    titleEl.textContent = doc.title || '';
    subtitleEl.textContent = doc.subtitle || '';
    endTextEl.textContent = Layout.END_TEXT;
    licenceEl.textContent = Layout.LICENCE;

    if (doc.photo) {
      if (photoEl.getAttribute('src') !== doc.photo) photoEl.setAttribute('src', doc.photo);
      photoEl.hidden = false;
    } else {
      photoEl.hidden = true;
      photoEl.removeAttribute('src');
    }

    formatLabel.textContent = doc.format + (doc.paper === 'landscape' ? ' paysage' : ' portrait');

    var n = doc.steps.length;
    if (selected >= n) selected = n - 1;
    if (selected < 0) selected = 0;
    /* Cartes identiques : une seule est saisissable, c'est toujours la première. */
    if (doc.kind === 'cards' && doc.repeat) selected = 0;
    ensureCells(n);

    if (doc.kind === 'week') renderWeek(doc, page);
    else if (doc.kind === 'month') renderMonth(doc, page);
    else if (doc.kind === 'cards') renderCards(doc, page);
    else if (doc.kind === 'tla') renderTla(doc, page);
    else renderSequence(doc, page);

    ajusterInvites(page);
  }

  /* ── L'invite des cases vides : « + Pictogramme ou photo » ──
     Une petite case (trois activités le matin, sept jours en portrait) n'a pas
     la place du texte sous le « + ». Plutôt que de le couper ou de le réduire
     jusqu'à l'illisible, l'invite change de forme :
       - `dessous` : le texte sous le « + », quand la place est là ;
       - `ligne`   : tout sur une ligne, dans une case basse et large ;
       - `cote`    : le texte sur deux lignes, à côté du « + » ;
       - `plus`    : le « + » seul, quand rien de tout cela ne tient.
     Dimensions en millimètres, les mêmes que `.cell-empty` dans la feuille. */
  var INVITE_PT = 9, INVITE_LIGNE = INVITE_PT * 0.352778 * 1.15;
  var INVITE_BORD = 1.2;              // deux tirets de 0,6 mm

  function formeInvite(w, h) {
    var l = w - INVITE_BORD - 0.6, t = h - INVITE_BORD;
    function tient(texte, largeur) {
      return largeur > 0 && Layout.wrapLines(texte, largeur, INVITE_PT).length === 1;
    }
    if (tient('Pictogramme', l) && t >= 1 + 7.1 + 1 + 2 * INVITE_LIGNE) return 'dessous';
    /* À côté : 4,5 mm pour le « + » de 14 points et l'espace avant le texte. */
    if (tient(INVITE, l - 4.5) && t >= 5.2) return 'ligne';
    if (tient('Pictogramme', l - 4.5) && t >= 2 * INVITE_LIGNE + 0.4) return 'cote';
    return 'plus';
  }

  function ajusterInvites(page) {
    var pxPerMm = sheet.clientWidth / page.w;
    if (!pxPerMm) return;               // planche masquée : rien à mesurer

    /* On mesure tout avant d'écrire, pour ne pas relancer la mise en page à
       chaque case. */
    var zones = cells.map(function (cell) {
      var media = cell._parts.empty.parentNode;
      var style = getComputedStyle(media);
      return {
        w: (media.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)) / pxPerMm,
        h: (media.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)) / pxPerMm
      };
    });
    zones.forEach(function (z, i) {
      if (!(z.w > 0 && z.h > 0)) return;
      var empty = cells[i]._parts.empty;
      empty.dataset.forme = formeInvite(z.w, z.h);
      /* Hauteur du « + » seul : 7 mm, moins si la case est plus basse. */
      empty.style.setProperty('--plus', Math.max(2, Math.min(7, z.h - INVITE_BORD, z.w - INVITE_BORD)).toFixed(2));
    });
  }

  /* Contexte commun passé aux modules de type de support. */
  function typeContext(page) {
    return {
      sheet: sheet,
      grid: grid,
      cells: cells,
      fillCell: fillCell,
      sizeLabel: sizeLabel,
      labelText: labelText,
      rebuildIfNeeded: rebuildIfNeeded,
      page: page
    };
  }

  /* La structure n'est reconstruite que si la grille change de forme :
     sinon la saisie en cours perdrait le focus à chaque frappe.
     On repart d'une grille vierge — sans quoi le placement inscrit par le
     type précédent (colonnes de jours du planning) survivrait au changement. */
  function rebuildIfNeeded(shape, build) {
    if (shape === lastShape) return false;
    lastShape = shape;
    grid.textContent = '';
    grid.removeAttribute('style');
    for (var i = 0; i < cells.length; i++) {
      cells[i].style.gridColumn = '';
      cells[i].style.gridRow = '';
    }
    build();
    return true;
  }

  /* ── Séquentiel ── */

  function renderSequence(doc, page) {
    var bodyW = page.w - 2 * Layout.MARGIN_MM;
    var cols = Layout.resolveCols(doc, bodyW);
    var gap = Layout.gaps(doc);
    var pt = Layout.TEXT_PT[doc.textSize] || Layout.TEXT_PT.m;
    var n = doc.steps.length;

    sheet.style.setProperty('--cols', cols);
    sheet.style.setProperty('--gap-x', gap.x);
    sheet.style.setProperty('--gap-y', gap.y);
    sheet.style.setProperty('--label-pt', pt.label);
    sheet.dataset.numbers = String(!!doc.showNumbers);
    sheet.dataset.titlebox = String(!!doc.titleBox);
    sheet.dataset.endbox = String(!!doc.endBox);
    stepsLabel.textContent = n + (n > 1 ? ' étapes' : ' étape');

    grid.className = 'sheet-grid';
    rebuildIfNeeded('seq|' + n, function () {
      for (var i = 0; i < n; i++) grid.appendChild(cells[i]);
    });

    for (var i = 0; i < n; i++) {
      fillCell(cells[i], doc.steps[i], i, {
        labelPosition: doc.labelPosition,
        number: doc.showNumbers ? i + 1 : null,
        arrow: arrowFor(i, n, cols, doc),
        nocolor: doc.nocolor,
        removable: true
      });
    }

    applySequenceMetrics(doc, page, bodyW, cols, n);
  }

  function arrowFor(i, n, cols, doc) {
    if (!doc.showArrows) return null;
    if (doc.orientation === 'vertical') return (i + cols < n) ? 'down' : null;
    var lastInRow = ((i + 1) % cols === 0);
    return (!lastInRow && i + 1 < n) ? 'right' : null;
  }

  /* Hauteur des cartes et taille des textes, en millimètres et avec le même
     moteur que le PDF : l'aperçu montre le résultat imprimé. */
  function applySequenceMetrics(doc, page, bodyW, cols, n) {
    var pxPerMm = sheet.clientWidth / page.w;
    if (!pxPerMm) return;
    var availMm = grid.clientHeight / pxPerMm;
    if (availMm <= 0) return;

    var rows = Math.ceil(n / cols);
    var cellW = (bodyW - (cols - 1) * Layout.gaps(doc).x) / cols;
    var cellH = Layout.cellHeight(doc, cellW, availMm, rows);
    sheet.style.setProperty('--cell-h', cellH);

    var maxPt = (Layout.TEXT_PT[doc.textSize] || Layout.TEXT_PT.m).label;
    var labelled = doc.steps.map(function (s) { return { label: labelText(doc, s) }; });
    var band = Layout.labelBand(doc, labelled, cellW, cellH, maxPt);
    // Une ligne de saisie même avant la première image. Le PDF garde ses dimensions.
    if (!band && doc.labelPosition !== 'none') band = Math.min(cellH * 0.4, maxPt * 0.46);
    var geom = Layout.cellGeometry(doc, cellW, cellH, band);

    for (var i = 0; i < n && i < cells.length; i++) {
      sizeLabel(cells[i], labelled[i].label, geom.lab, maxPt);
    }
  }

  /* Ajuste la taille du texte d'une carte pour qu'il tienne dans sa boîte. */
  function sizeLabel(cell, text, box, maxPt) {
    var label = cell._parts.label;
    if (!box) {
      label.style.setProperty('--label-h', 0);
      return;
    }
    var fit = Layout.fitText(text, box.w, box.h, maxPt, true);
    var blockH = fit.lines.length * fit.pt * 0.352778 * 1.2;
    label.style.setProperty('--label-pt', fit.pt);
    label.style.setProperty('--label-h', box.h);
    label.style.setProperty('--label-pad', Math.max(0, (box.h - blockH) / 2));
  }

  /* ── Planning hebdomadaire ── */

  function renderWeek(doc, page) {
    sheet.dataset.numbers = 'false';
    sheet.dataset.titlebox = 'false';
    sheet.dataset.endbox = 'false';
    stepsLabel.textContent = doc.dayCount + (doc.dayCount > 1 ? ' jours' : ' jour');
    TypeWeek.renderPreview(doc, typeContext(page));
  }

  /* ── Cartes à découper ── */

  function renderCards(doc, page) {
    var n = TypeCards.cardCount(doc);
    sheet.dataset.numbers = String(!!doc.showNumbers);
    sheet.dataset.titlebox = 'false';
    sheet.dataset.endbox = 'false';
    stepsLabel.textContent = n + (n > 1 ? ' cartes' : ' carte');
    TypeCards.renderPreview(doc, typeContext(page));
  }

  /* ── Tableau de langage assisté ── */

  function renderTla(doc, page) {
    var n = TypeTla.cellCount(doc);
    sheet.dataset.numbers = 'false';
    sheet.dataset.titlebox = 'false';
    sheet.dataset.endbox = 'false';
    stepsLabel.textContent = n + (n > 1 ? ' cases' : ' case');
    TypeTla.renderPreview(doc, typeContext(page));
  }

  /* ── Calendrier mensuel ── */

  function renderMonth(doc, page) {
    sheet.dataset.numbers = 'true';
    sheet.dataset.titlebox = 'false';
    sheet.dataset.endbox = 'false';
    stepsLabel.textContent = Layout.daysInMonth(doc.year, doc.month) + ' jours';
    TypeMonth.renderPreview(doc, typeContext(page));
  }

  /* ─────────────── sélection ─────────────── */

  function select(i) {
    var doc = Store.get();
    if (isNaN(i) || i < 0 || i >= doc.steps.length) return;
    if (doc.kind === 'cards' && doc.repeat) i = 0;
    selected = i;
    for (var k = 0; k < cells.length; k++) {
      cells[k].classList.toggle('is-selected', k === selected);
    }
    hooks.onSelect(selected);
  }

  function selectNextEmpty() {
    var doc = Store.get();
    /* Cartes identiques : il n'y a qu'une carte à remplir. */
    if (doc.kind === 'cards' && doc.repeat) return;
    for (var i = selected + 1; i < doc.steps.length; i++) {
      if (!doc.steps[i].pictoId && !doc.steps[i].photo) { select(i); return; }
    }
    if (selected + 1 < doc.steps.length) select(selected + 1);
  }

  /* Place un pictogramme dans une carte.
     L'étiquette suit le nouveau pictogramme tant qu'elle n'a pas été écrite à
     la main : vide, ou identique au mot-clé du pictogramme précédent. Un texte
     que l'utilisateur a saisi lui-même — « Je prends une taie » sur un
     séquentiel, « on » sur un TLA dont le pictogramme s'appelle « nous » —
     n'est jamais écrasé. */
  function applyPicto(index, picto) {
    var doc = Store.get();
    var step = doc.steps[index];
    if (!step) return;

    var etiquetteAutomatique = !step.label || step.label === step.pictoKeyword;
    var patch = { pictoId: picto.id, pictoKeyword: picto.keyword || '', photo: null };
    if (etiquetteAutomatique && picto.keyword) patch.label = picto.keyword;
    Store.patchStep(index, patch);
  }

  /* ─────────────── événements ─────────────── */

  function bindGrid() {
    grid.addEventListener('click', function (ev) {
      var cell = ev.target.closest('.cell');
      if (!cell) return;
      var index = parseInt(cell.dataset.index, 10);
      var toolBtn = ev.target.closest('.tool');

      if (toolBtn) {
        ev.preventDefault();
        var act = toolBtn.dataset.act;
        if (act === 'photo') hooks.requestPhoto(index);
        else if (act === 'clear') Store.clearStep(index);
        else if (act === 'remove') Store.removeStep(index);
        else if (act === 'prev') { Store.moveStep(index, index - 1); select(Math.max(0, index - 1)); }
        else if (act === 'next') { Store.moveStep(index, index + 1); select(index + 1); }
        return;
      }

      select(index);
    });

    grid.addEventListener('focusin', function (ev) {
      var cell = ev.target.closest('.cell');
      if (cell) select(parseInt(cell.dataset.index, 10));
    });

    grid.addEventListener('input', function (ev) {
      var cell = ev.target.closest('.cell');
      if (!cell) return;
      var index = parseInt(cell.dataset.index, 10);
      if (isNaN(index)) return;

      if (ev.target.classList.contains('cell-label')) {
        Store.patchStep(index, { label: ev.target.value });
      } else if (ev.target.classList.contains('cell-time')) {
        Store.patchStep(index, { time: ev.target.value });
      }
    });

    /* Réordonner au clavier : Alt + flèches. */
    grid.addEventListener('keydown', function (ev) {
      var cell = ev.target.closest('.cell');
      if (!cell) return;
      var index = parseInt(cell.dataset.index, 10);

      if (ev.altKey && (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp')) {
        ev.preventDefault();
        Store.moveStep(index, index - 1);
        select(index - 1);
        focusCell(index - 1);
      } else if (ev.altKey && (ev.key === 'ArrowRight' || ev.key === 'ArrowDown')) {
        ev.preventDefault();
        Store.moveStep(index, index + 1);
        select(index + 1);
        focusCell(index + 1);
      }
    });

    bindDragAndDrop();
  }

  function focusCell(i) {
    if (cells[i]) cells[i].focus();
  }

  function bindDragAndDrop() {
    /* La poignée rend temporairement la carte déplaçable, pour que l'image
       de glissement soit la carte entière et non le petit bouton. */
    grid.addEventListener('mousedown', function (ev) {
      var handle = ev.target.closest('[data-act="grab"]');
      if (!handle) return;
      var cell = handle.closest('.cell');
      if (cell) cell.draggable = true;
    });

    grid.addEventListener('dragstart', function (ev) {
      var cell = ev.target.closest('.cell');
      if (!cell || !cell.draggable) return;
      ev.dataTransfer.setData(STEP_MIME, cell.dataset.index);
      ev.dataTransfer.effectAllowed = 'move';
      cell.style.opacity = '.5';
    });

    grid.addEventListener('dragend', function (ev) {
      var cell = ev.target.closest('.cell');
      if (cell) {
        cell.draggable = false;
        cell.style.opacity = '';
      }
      clearDropzones();
    });

    grid.addEventListener('dragover', function (ev) {
      var cell = ev.target.closest('.cell');
      if (!cell) return;
      var types = ev.dataTransfer.types || [];
      var hasPicto = Array.prototype.indexOf.call(types, PICTO_MIME) >= 0;
      var hasStep = Array.prototype.indexOf.call(types, STEP_MIME) >= 0;
      /* Un fichier image glissé depuis l'ordinateur : sans cette interception,
         le navigateur quitte l'application pour afficher le fichier. */
      var hasFile = Array.prototype.indexOf.call(types, 'Files') >= 0;
      if (!hasPicto && !hasStep && !hasFile) return;
      ev.preventDefault();
      ev.dataTransfer.dropEffect = hasStep ? 'move' : 'copy';
      clearDropzones();
      cell.classList.add('is-dropzone');
    });

    grid.addEventListener('dragleave', function (ev) {
      var cell = ev.target.closest('.cell');
      if (cell) cell.classList.remove('is-dropzone');
    });

    grid.addEventListener('drop', function (ev) {
      var cell = ev.target.closest('.cell');
      clearDropzones();
      if (!cell) return;
      var target = parseInt(cell.dataset.index, 10);

      var stepData = ev.dataTransfer.getData(STEP_MIME);
      if (stepData !== '') {
        ev.preventDefault();
        Store.moveStep(parseInt(stepData, 10), target);
        select(target);
        return;
      }

      var pictoData = ev.dataTransfer.getData(PICTO_MIME);
      if (pictoData) {
        ev.preventDefault();
        try {
          applyPicto(target, JSON.parse(pictoData));
          select(target);
        } catch (err) { /* contenu glissé inattendu */ }
        return;
      }

      /* Photo déposée depuis l'ordinateur : elle suit le même chemin que le
         bouton photo, donc elle est réduite avant d'être stockée. */
      var files = ev.dataTransfer.files;
      if (files && files.length) {
        ev.preventDefault();
        select(target);
        hooks.dropPhoto(target, files[0]);
      }
    });
  }

  /* Les copies de cartes ne sont pas dans `cells` : on balaie la grille. */
  function clearDropzones() {
    grid.querySelectorAll('.is-dropzone').forEach(function (node) {
      node.classList.remove('is-dropzone');
    });
  }

  function init(options) {
    hooks.requestPhoto = options.requestPhoto || hooks.requestPhoto;
    hooks.toast = options.toast || hooks.toast;
    hooks.onSelect = options.onSelect || hooks.onSelect;
    hooks.dropPhoto = options.dropPhoto || hooks.dropPhoto;

    sheet = document.getElementById('sheet');
    wrap = document.getElementById('sheet-wrap');
    grid = document.getElementById('sheet-grid');
    titleEl = document.getElementById('sheet-title');
    subtitleEl = document.getElementById('sheet-subtitle');
    photoEl = document.getElementById('sheet-photo');
    endTextEl = document.getElementById('sheet-end-text');
    licenceEl = document.getElementById('sheet-licence');
    formatLabel = document.getElementById('stage-format-label');
    stepsLabel = document.getElementById('stage-steps-label');

    bindGrid();
  }

  global.Editor = {
    PICTO_MIME: PICTO_MIME,
    init: init,
    render: render,
    rescale: rescale,
    select: select,
    selectNextEmpty: selectNextEmpty,
    applyPicto: applyPicto,
    getSelected: function () { return selected; }
  };
})(window);
