/* type-cards.js — planches de cartes à découper.
   Un seul type pour deux usages, selon les options activées :
   - la planche de 4 copies d'un même pictogramme (9,5 cm, le plus courant) ;
   - les cartes d'un planning journalier (numéro, heure, pastille du jour,
     bandeau rouge « activité » ou gris « vie quotidienne »).
   En mode « même pictogramme », une seule carte est saisissable : les autres
   sont des copies affichées telles qu'elles s'imprimeront. */
(function (global) {
  'use strict';

  var GAP = 4;              // gouttière de découpe entre deux cartes, en mm
  /* Marge latérale réduite, propre aux cartes : avec les 12 mm habituels,
     deux cartes par ligne tomberaient à 91 mm au lieu des 9,5 cm attendus
     (les cartes doivent rester interchangeables avec celles déjà en service). */
  var SIDE = 8;
  var PAD = 2;              // marge intérieure de la carte
  var TOP_H = 9;            // bande haute : numéro, heure, pastille du jour
  var BAND_RATIO = 0.17;    // hauteur du bandeau bas, en part de la largeur
  var BAND_MIN = 9;
  var BORDER_W = 0.9;
  var BADGE_D = 6.8;        // diamètre de la pastille de numéro
  var CHIP_W = 9;           // pastille du jour
  var CHIP_H = 5.6;
  var LABEL_RATIO = 0.22;   // hauteur du texte sous l'image, sans bandeau
  var RADIUS = 2;

  /* Copies non saisissables, en mode « même pictogramme ». */
  var echoes = [];

  function cardCount(doc) { return Math.max(1, doc.cardCols * doc.cardRows); }

  /* Carte dont une case tire son contenu. */
  function sourceIndex(doc, slot) { return doc.repeat ? 0 : slot; }

  function topBand(doc) {
    return (doc.showNumbers || doc.showTime || doc.showDay) ? TOP_H : 0;
  }

  /* Sans bandeau et sans texte, la carte est un simple cadre carré autour du
     pictogramme : c'est la planche à découper classique. */
  function hasText(doc) {
    var n = doc.repeat ? 1 : cardCount(doc);
    for (var i = 0; i < n; i++) {
      if (doc.steps[i] && doc.steps[i].label) return true;
    }
    return false;
  }

  /* Géométrie commune à l'aperçu et au PDF.
     Les cartes sont carrées : leur côté est le plus petit des deux espaces
     disponibles, en largeur et en hauteur. Quand c'est la hauteur de page qui
     contraint, on laisse du blanc sur les côtés plutôt que d'aplatir la carte
     — des cartes carrées restent interchangeables d'une planche à l'autre. */
  function geometry(doc, bodyW, availH) {
    var cols = Math.max(1, doc.cardCols);
    var rows = Math.max(1, doc.cardRows);
    var byWidth = (bodyW - (cols - 1) * GAP) / cols;
    var byHeight = (availH - (rows - 1) * GAP) / rows;
    var side = Math.max(20, Math.min(byWidth, byHeight));

    var topH = topBand(doc);
    var bandH = doc.band !== 'none' ? Math.max(BAND_MIN, side * BAND_RATIO) : 0;

    var labelH = 0;
    if (!bandH && hasText(doc)) {
      labelH = Math.max(5, (side - topH - 2 * PAD) * LABEL_RATIO);
    }

    return {
      cols: cols, rows: rows,
      cardW: side, cardH: side,
      topH: topH, bandH: bandH, labelH: labelH,
      gridW: cols * side + (cols - 1) * GAP,
      gridH: rows * side + (rows - 1) * GAP
    };
  }

  /* Boîte du texte : le bandeau quand il y en a un, sinon une bande basse. */
  function textBox(g) {
    if (g.bandH) return { w: g.cardW - 2 * PAD, h: g.bandH, align: 'center' };
    if (!g.labelH) return null;
    return { w: g.cardW - 2 * PAD, h: g.labelH, align: 'center' };
  }

  /* Hauteur de l'image : ce qui reste entre les deux bandes. */
  function imageHeight(g) {
    var bottom = g.bandH ? g.bandH : g.labelH + PAD;
    return Math.max(4, g.cardH - PAD - g.topH - bottom);
  }

  /* ─────────────── aperçu écran ─────────────── */

  function renderPreview(doc, ctx) {
    var grid = ctx.grid;
    var n = cardCount(doc);

    grid.className = 'sheet-cards';

    var shape = ['cards', doc.cardCols, doc.cardRows, doc.repeat].join('|');
    ctx.rebuildIfNeeded(shape, function () { build(doc, ctx, n); });

    /* Mesure de la place disponible, en millimètres comme au PDF. */
    var pxPerMm = ctx.sheet.clientWidth / ctx.page.w;
    var bodyW = ctx.page.w - 2 * SIDE;
    var availMm = pxPerMm ? grid.clientHeight / pxPerMm : 0;
    var g = geometry(doc, bodyW, availMm > 0 ? availMm : bodyW);

    /* La planche débord des marges de page habituelles : marge négative,
       pour que l'aperçu couvre la même largeur que le PDF. */
    var bleed = 'calc(' + (Layout.MARGIN_MM - SIDE) + ' * var(--mm) * -1)';
    grid.style.marginLeft = bleed;
    grid.style.marginRight = bleed;

    grid.style.gridTemplateColumns = 'repeat(' + g.cols + ', calc(' + g.cardW + ' * var(--mm)))';
    grid.style.gridTemplateRows = 'repeat(' + g.rows + ', calc(' + g.cardH + ' * var(--mm)))';
    grid.style.setProperty('--card-pad', PAD);
    grid.style.setProperty('--card-topband', g.topH);

    var box = textBox(g);
    var maxPt = (Layout.TEXT_PT[doc.textSize] || Layout.TEXT_PT.l).label;
    var editable = doc.repeat ? 1 : n;

    for (var i = 0; i < editable; i++) {
      var cell = ctx.cells[i];
      if (!cell || !doc.steps[i]) continue;
      ctx.fillCell(cell, doc.steps[i], i, {
        labelPosition: 'below',
        number: doc.showNumbers ? i + 1 : null,
        arrow: null,
        nocolor: doc.nocolor,
        removable: false
      });
      decorate(cell, doc, doc.steps[i]);
      ctx.sizeLabel(cell, ctx.labelText(doc, doc.steps[i]), box, maxPt);
    }

    for (var k = 0; k < echoes.length; k++) {
      fillEcho(echoes[k], doc, ctx, k + 2, box, maxPt);
    }
  }

  function build(doc, ctx, n) {
    var grid = ctx.grid;
    var editable = doc.repeat ? 1 : n;
    echoes = [];

    for (var i = 0; i < editable; i++) {
      if (ctx.cells[i]) grid.appendChild(ctx.cells[i]);
    }
    for (var k = editable; k < n; k++) {
      var echo = makeEcho();
      echoes.push(echo);
      grid.appendChild(echo);
    }
  }

  /* Éléments propres aux cartes, ajoutés une seule fois : ils restent dans la
     carte quand on change de type de support, et le CSS les masque. */
  function ensureParts(cell) {
    if (cell._cardParts) return cell._cardParts;

    var day = document.createElement('div');
    day.className = 'cell-day';

    var time = document.createElement('input');
    time.className = 'cell-time';
    time.type = 'text';
    time.placeholder = '9h30';
    time.spellcheck = false;
    time.setAttribute('aria-label', 'Heure de la carte');

    cell.appendChild(day);
    cell.appendChild(time);
    cell._cardParts = { day: day, time: time };
    return cell._cardParts;
  }

  /* Le bandeau n'a plus de couleurs écrites dans la feuille de style : la
     teinte choisie et son encre passent par des variables, si bien qu'ajouter
     une couleur à la palette ne demande plus de toucher au CSS. */
  function peindreBandeau(el, doc) {
    var band = Layout.couleur(doc.band);
    el.style.setProperty('--band-fill', band ? band.fill : 'transparent');
    el.style.setProperty('--band-ink', band ? band.ink : '#000000');
    el.style.setProperty('--band-ph', band && band.ink === '#ffffff'
      ? 'rgba(255, 255, 255, .72)' : 'rgba(0, 0, 0, .45)');
  }

  function peindrePastille(el, doc) {
    var jour = Layout.dayColor(doc, doc.dayIndex);
    el.style.setProperty('--day-fill', jour.fill);
    el.style.setProperty('--day-sur', jour.sur);
  }

  function decorate(cell, doc, step) {
    var parts = ensureParts(cell);
    cell.dataset.band = doc.band;
    peindreBandeau(cell, doc);
    cell.dataset.day = String(!!doc.showDay);
    cell.dataset.time = String(!!doc.showTime);

    peindrePastille(cell, doc);
    parts.day.textContent = Layout.dayShort(doc.dayIndex);

    if (document.activeElement !== parts.time) {
      parts.time.value = step.time || '';
    }
  }

  /* Copie d'une carte : même rendu, sans outil d'édition. Elle renvoie à la
     première carte, pour qu'un clic ou un pictogramme déposé dessus modifie
     bien le contenu commun. */
  function makeEcho() {
    var echo = document.createElement('div');
    echo.className = 'cell card-echo';
    echo.dataset.index = '0';

    var number = document.createElement('div');
    number.className = 'cell-number';

    var media = document.createElement('div');
    media.className = 'cell-media';
    var img = document.createElement('img');
    img.alt = '';
    img.hidden = true;
    img.draggable = false;
    media.appendChild(img);

    var label = document.createElement('div');
    label.className = 'cell-label';

    var day = document.createElement('div');
    day.className = 'cell-day';
    var time = document.createElement('div');
    time.className = 'cell-time';

    echo.appendChild(number);
    echo.appendChild(media);
    echo.appendChild(label);
    echo.appendChild(day);
    echo.appendChild(time);

    /* `_parts.label` permet de réutiliser le calculateur de texte de l'éditeur. */
    echo._parts = { label: label, img: img, number: number };
    echo._cardParts = { day: day, time: time };
    return echo;
  }

  function fillEcho(echo, doc, ctx, number, box, maxPt) {
    var step = doc.steps[0];
    if (!step) return;
    var p = echo._parts;

    echo.dataset.band = doc.band;
    peindreBandeau(echo, doc);
    echo.dataset.day = String(!!doc.showDay);
    echo.dataset.time = String(!!doc.showTime);

    var src = '';
    if (step.photo) src = step.photo;
    else if (step.pictoId) src = Arasaac.imageUrl(step.pictoId, 500, doc.nocolor);

    if (src) {
      if (p.img.getAttribute('src') !== src) p.img.setAttribute('src', src);
      p.img.hidden = false;
    } else {
      p.img.hidden = true;
      p.img.removeAttribute('src');
    }

    p.number.hidden = !doc.showNumbers;
    p.number.textContent = String(number);

    peindrePastille(echo, doc);
    echo._cardParts.day.textContent = Layout.dayShort(doc.dayIndex);
    echo._cardParts.time.textContent = step.time || '';

    p.label.textContent = ctx.labelText(doc, step);
    ctx.sizeLabel(echo, ctx.labelText(doc, step), box, maxPt);
  }

  /* ─────────────── PDF ─────────────── */

  async function build_pdf(doc, onProgress, ctor) {
    var pdf = await PdfExport.newDocument(doc, ctor);

    var W = pdf.internal.pageSize.getWidth();
    var H = pdf.internal.pageSize.getHeight();
    var M = Layout.MARGIN_MM;
    var bodyW = W - 2 * M;          // titre et pied de page
    var cardsW = W - 2 * SIDE;      // bloc de cartes, un peu plus large
    var pt = Layout.TEXT_PT[doc.textSize] || Layout.TEXT_PT.l;
    var mm = 0.352778;

    /* en-tête facultatif : une planche de pictogrammes n'a pas besoin de titre */
    var titleLines = [];
    var subLines = [];
    if (doc.title) {
      pdf.setFont(Layout.pdfFontName(), 'bold');
      pdf.setFontSize(pt.title);
      titleLines = pdf.splitTextToSize(doc.title, bodyW);
    }
    if (doc.subtitle) {
      pdf.setFont(Layout.pdfFontName(), 'bold');
      pdf.setFontSize(pt.subtitle);
      subLines = pdf.splitTextToSize(doc.subtitle, bodyW);
    }
    var headH = titleLines.length * pt.title * mm * 1.2;
    if (subLines.length) headH += 1.5 + subLines.length * pt.subtitle * mm * 1.2;
    var headSpace = headH ? headH + 4 : 0;

    var footerH = PdfExport.footerHeight(pdf, bodyW);
    var top = M + headSpace;
    var availH = H - M - footerH - top;
    var g = geometry(doc, cardsW, availH);
    var n = cardCount(doc);

    /* préchargement : une seule image en mode « même pictogramme » */
    var sources = doc.repeat ? 1 : n;
    var images = new Array(sources);
    var loadErrors = 0;
    var imgW = g.cardW - 2 * PAD;
    for (var k = 0; k < sources; k++) {
      if (onProgress) onProgress(k, sources);
      try {
        images[k] = await Arasaac.loadStep(doc.steps[k], imgW, doc.nocolor);
      } catch (err) {
        images[k] = null;
        if (doc.steps[k].pictoId || doc.steps[k].photo) loadErrors++;
      }
    }
    if (onProgress) onProgress(sources, sources);

    drawHeader(pdf, doc, W, M, pt, titleLines, subLines, headH);

    /* Le bloc de cartes est centré dans la place restante. */
    var x0 = SIDE + (cardsW - g.gridW) / 2;
    var y0 = top + Math.max(0, (availH - g.gridH) / 2);

    for (var slot = 0; slot < n; slot++) {
      var src = sourceIndex(doc, slot);
      var x = x0 + (slot % g.cols) * (g.cardW + GAP);
      var y = y0 + Math.floor(slot / g.cols) * (g.cardH + GAP);
      drawCard(pdf, doc, x, y, g, doc.steps[src], images[src], slot + 1, pt);
    }

    PdfExport.drawFooter(pdf, W, H, M);
    return { pdf: pdf, cellW: g.cardW, cellH: g.cardH, loadErrors: loadErrors };
  }

  function drawHeader(pdf, doc, W, M, pt, titleLines, subLines, headH) {
    var mm = 0.352778;
    var y = M;
    /* L'encadré déborde un peu du texte, sinon la couleur colle aux lettres. */
    var encre = PdfExport.drawTitleBox(pdf, doc, M, M - 2, W - 2 * M, headH + 4);
    if (encre) pdf.setTextColor(encre[0], encre[1], encre[2]);
    else pdf.setTextColor(0, 0, 0);

    if (titleLines.length) {
      pdf.setFont(Layout.pdfFontName(), 'bold');
      pdf.setFontSize(pt.title);
      for (var t = 0; t < titleLines.length; t++) {
        pdf.text(titleLines[t], W / 2, y + pt.title * mm * 1.2 * (t + 0.5),
          { align: 'center', baseline: 'middle' });
      }
      y += titleLines.length * pt.title * mm * 1.2;
    }
    if (subLines.length) {
      y += 1.5;
      pdf.setFont(Layout.pdfFontName(), 'bold');
      pdf.setFontSize(pt.subtitle);
      for (var s = 0; s < subLines.length; s++) {
        pdf.text(subLines[s], W / 2, y + pt.subtitle * mm * 1.2 * (s + 0.5),
          { align: 'center', baseline: 'middle' });
      }
    }
  }

  /* Une carte. Les fonds sont posés d'abord, le cadre ensuite : le trait de
     coupe reste net, y compris au-dessus du bandeau. */
  function drawCard(pdf, doc, x, y, g, step, image, number, pt) {
    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(x, y, g.cardW, g.cardH, RADIUS, RADIUS, 'F');

    var band = Layout.couleur(doc.band);
    if (g.bandH && band) {
      var fill = Layout.hexToRgb(band.fill);
      var by = y + g.cardH - g.bandH;
      pdf.setFillColor(fill[0], fill[1], fill[2]);
      pdf.roundedRect(x, by, g.cardW, g.bandH, RADIUS, RADIUS, 'F');
      pdf.rect(x, by, g.cardW, g.bandH / 2, 'F');
    }

    if (doc.borders) {
      pdf.setDrawColor(0, 0, 0);
      pdf.setLineWidth(BORDER_W);
      pdf.roundedRect(x, y, g.cardW, g.cardH, RADIUS, RADIUS, 'S');
    }
    /* Appelé après l'image, dont le fond blanc couperait le trait. */
    function traitBandeau() {
      if (!doc.borders || !g.bandH) return;
      pdf.setDrawColor(0, 0, 0);
      pdf.setLineWidth(BORDER_W);
      pdf.line(x, y + g.cardH - g.bandH, x + g.cardW, y + g.cardH - g.bandH);
    }

    if (!step) { traitBandeau(); return; }

    /* bande haute */
    if (g.topH) {
      if (doc.showNumbers) drawBadge(pdf, x, y, g, number);
      if (doc.showTime && step.time) drawTime(pdf, x, y, g, step.time, pt);
      if (doc.showDay) drawDayChip(pdf, doc, x, y, g);
    }

    /* pictogramme ou photo */
    var imgH = imageHeight(g);
    if (image) {
      var boxW = g.cardW - 2 * PAD;
      var scale = Math.min(boxW / image.w, imgH / image.h);
      var iw = image.w * scale;
      var ih = image.h * scale;
      try {
        pdf.addImage(image.url, image.format,
          x + PAD + (boxW - iw) / 2, y + PAD + g.topH + (imgH - ih) / 2, iw, ih);
      } catch (err) { /* image illisible : la carte reste vide */ }
    }
    traitBandeau();

    /* texte : dans le bandeau, ou sous l'image */
    var text = doc.uppercase ? (step.label || '').toUpperCase() : (step.label || '');
    var box = textBox(g);
    if (!text || !box) return;

    var ink = (g.bandH && band) ? Layout.hexToRgb(band.ink) : [0, 0, 0];
    var fit = Layout.fitText(text, box.w, box.h, pt.label, true);
    var lh = fit.pt * 0.352778 * 1.2;
    var topText = y + g.cardH - (g.bandH ? g.bandH : g.labelH + PAD)
      + (box.h - fit.lines.length * lh) / 2;

    pdf.setFont(Layout.pdfFontName(), 'bold');
    pdf.setFontSize(fit.pt);
    pdf.setTextColor(ink[0], ink[1], ink[2]);
    for (var i = 0; i < fit.lines.length; i++) {
      pdf.text(fit.lines[i], x + g.cardW / 2, topText + lh * (i + 0.5),
        { align: 'center', baseline: 'middle' });
    }
  }

  function drawBadge(pdf, x, y, g, number) {
    var r = BADGE_D / 2;
    var bx = x + PAD + r;
    var by = y + PAD + g.topH / 2;
    pdf.setFillColor(0, 0, 0);
    pdf.circle(bx, by, r, 'F');
    pdf.setFont(Layout.pdfFontName(), 'bold');
    pdf.setFontSize(11);
    pdf.setTextColor(255, 255, 255);
    pdf.text(String(number), bx, by, { align: 'center', baseline: 'middle' });
  }

  /* L'heure est centrée entre le numéro et la pastille du jour : on réserve
     de chaque côté la place du plus large des deux (même calcul qu'en CSS). */
  function drawTime(pdf, x, y, g, time, pt) {
    var w = g.cardW - 2 * (PAD + CHIP_W);
    if (w < 8) w = g.cardW - 2 * PAD;
    var fit = Layout.fitText(time, w, g.topH - 1, pt.label, true);
    pdf.setFont(Layout.pdfFontName(), 'bold');
    pdf.setFontSize(fit.pt);
    pdf.setTextColor(0, 0, 0);
    pdf.text(fit.lines[0], x + g.cardW / 2, y + PAD + g.topH / 2,
      { align: 'center', baseline: 'middle' });
  }

  function drawDayChip(pdf, doc, x, y, g) {
    var jour = Layout.dayColor(doc, doc.dayIndex);
    var fill = Layout.hexToRgb(jour.fill);
    var sur = Layout.hexToRgb(jour.sur);
    var cx = x + g.cardW - PAD - CHIP_W;
    var cy = y + PAD + (g.topH - CHIP_H) / 2;

    pdf.setFillColor(fill[0], fill[1], fill[2]);
    pdf.setDrawColor(0, 0, 0);
    pdf.setLineWidth(0.4);
    pdf.roundedRect(cx, cy, CHIP_W, CHIP_H, 1.2, 1.2, 'FD');

    pdf.setFont(Layout.pdfFontName(), 'bold');
    pdf.setFontSize(9);
    pdf.setTextColor(sur[0], sur[1], sur[2]);
    pdf.text(Layout.dayShort(doc.dayIndex), cx + CHIP_W / 2, cy + CHIP_H / 2,
      { align: 'center', baseline: 'middle' });
  }

  global.TypeCards = {
    renderPreview: renderPreview,
    build: build_pdf,
    cardCount: cardCount
  };
})(window);
