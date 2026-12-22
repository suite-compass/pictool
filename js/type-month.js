/* type-month.js — calendrier mensuel imprimable.
   Grille lundi → dimanche, une carte par jour du mois (indexée jour − 1 dans
   doc.steps), numéro en haut à droite, cases hors du mois grisées. */
(function (global) {
  'use strict';

  var HEAD_H = 7;         // bandeau des noms de jours, en mm
  var GAP = 1.2;
  var BORDER_W = 0.4;
  var CARD_PAD = 1.4;
  var NUM_BAND = 4.5;     // bande du numéro de jour, en haut de la case
  var PHOTO_H = 16;

  function geometry(doc) {
    return {
      jours: Layout.daysInMonth(doc.year, doc.month),
      debut: Layout.firstWeekday(doc.year, doc.month),
      semaines: Layout.weeksInMonth(doc.year, doc.month)
    };
  }

  /* ─────────────── aperçu écran ─────────────── */

  function renderPreview(doc, ctx) {
    var grid = ctx.grid;
    var g = geometry(doc);

    grid.className = 'sheet-month';

    var shape = ['month', doc.year, doc.month, doc.dayColors].join('|');
    ctx.rebuildIfNeeded(shape, function () { build(doc, ctx, g); });

    grid.style.setProperty('--head-h', HEAD_H);
    grid.style.gridTemplateColumns = 'repeat(7, minmax(0, 1fr))';
    grid.style.gridTemplateRows =
      'calc(var(--head-h) * var(--mm)) repeat(' + g.semaines + ', minmax(0, 1fr))';

    for (var jour = 1; jour <= g.jours; jour++) {
      var index = jour - 1;
      var cell = ctx.cells[index];
      if (!cell) continue;
      ctx.fillCell(cell, doc.steps[index], index, {
        labelPosition: 'below',
        number: jour,
        arrow: null,
        nocolor: doc.nocolor,
        removable: false
      });
    }

    sizeTexts(doc, ctx, g);
  }

  function build(doc, ctx, g) {
    var grid = ctx.grid;

    for (var j = 0; j < 7; j++) {
      var head = document.createElement('div');
      head.className = 'month-head';
      head.style.gridColumn = String(j + 1);
      head.style.gridRow = '1';
      head.style.setProperty('--day-ink', Layout.dayColor(doc, j).ink);
      head.textContent = Layout.dayLabel(j);
      grid.appendChild(head);
    }

    /* cases vides avant le 1er et après le dernier jour */
    var total = g.semaines * 7;
    for (var slot = 0; slot < total; slot++) {
      var jour = slot - g.debut + 1;
      var col = (slot % 7) + 1;
      var row = Math.floor(slot / 7) + 2;

      if (jour >= 1 && jour <= g.jours) {
        var cell = ctx.cells[jour - 1];
        if (!cell) continue;
        cell.style.gridColumn = String(col);
        cell.style.gridRow = String(row);
        grid.appendChild(cell);
      } else {
        var vide = document.createElement('div');
        vide.className = 'month-blank';
        vide.style.gridColumn = String(col);
        vide.style.gridRow = String(row);
        grid.appendChild(vide);
      }
    }
  }

  function sizeTexts(doc, ctx, g) {
    var pxPerMm = ctx.sheet.clientWidth / ctx.page.w;
    if (!pxPerMm) return;
    var maxPt = (Layout.TEXT_PT[doc.textSize] || Layout.TEXT_PT.s).label;

    for (var jour = 1; jour <= g.jours; jour++) {
      var cell = ctx.cells[jour - 1];
      if (!cell) continue;
      var rect = cell.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      var box = textBox(rect.width / pxPerMm, rect.height / pxPerMm);
      ctx.sizeLabel(cell, ctx.labelText(doc, doc.steps[jour - 1]), box, maxPt);
    }
  }

  /* Boîte de texte d'une case : une bande basse sous le pictogramme. */
  function textBox(cardW, cardH) {
    var innerH = cardH - 2 * CARD_PAD - NUM_BAND;
    return {
      w: cardW - 2 * CARD_PAD,
      h: Math.max(3, innerH * 0.3),
      align: 'center'
    };
  }

  /* ─────────────── PDF ─────────────── */

  async function build_pdf(doc, onProgress, ctor) {
    var pdf = await PdfExport.newDocument(doc, ctor);

    var W = pdf.internal.pageSize.getWidth();
    var H = pdf.internal.pageSize.getHeight();
    var M = Layout.MARGIN_MM;
    var bodyW = W - 2 * M;
    var pt = Layout.TEXT_PT[doc.textSize] || Layout.TEXT_PT.s;
    var g = geometry(doc);

    /* en-tête : photo à gauche, titre du mois centré, consigne en dessous.
       Une couleur de titre ajoute la même marge intérieure qu'à l'écran. */
    var head = {
      ligne: Math.max(doc.photo ? PHOTO_H : 0, pt.title * 0.352778 * 1.3),
      sous: doc.subtitle ? pt.subtitle * 0.352778 * 1.3 : 0,
      marge: Layout.couleur(doc.titleColor) ? 2.5 : 0
    };
    var headH = head.ligne + head.sous + 2 * head.marge;
    var headSpace = headH + 5;

    var footerH = PdfExport.footerHeight(pdf, bodyW);
    var gridTop = M + headSpace;
    var gridH = H - M - footerH - gridTop;

    var colW = (bodyW - 6 * GAP) / 7;
    var rowH = (gridH - HEAD_H - g.semaines * GAP) / g.semaines;

    /* préchargement des pictogrammes */
    var images = new Array(doc.steps.length);
    var loadErrors = 0;
    var imgW = colW - 2 * CARD_PAD;
    for (var k = 0; k < doc.steps.length; k++) {
      if (onProgress) onProgress(k, doc.steps.length);
      try {
        images[k] = await Arasaac.loadStep(doc.steps[k], imgW, doc.nocolor);
      } catch (err) {
        images[k] = null;
        if (doc.steps[k].pictoId || doc.steps[k].photo) loadErrors++;
      }
    }
    if (onProgress) onProgress(doc.steps.length, doc.steps.length);

    drawHeader(pdf, doc, W, M, head, headH, pt);

    /* noms des jours */
    pdf.setFont(Layout.pdfFontName(), 'bold');
    for (var j = 0; j < 7; j++) {
      var hx = M + j * (colW + GAP);
      var ink = Layout.hexToRgb(Layout.dayColor(doc, j).ink);
      var fit = Layout.fitText(Layout.dayLabel(j), colW - 2, HEAD_H - 1, pt.label, true);
      pdf.setFontSize(fit.pt);
      pdf.setTextColor(ink[0], ink[1], ink[2]);
      pdf.text(fit.lines[0], hx + colW / 2, gridTop + HEAD_H / 2,
        { align: 'center', baseline: 'middle' });
    }

    /* cases */
    var total = g.semaines * 7;
    for (var slot = 0; slot < total; slot++) {
      var jour = slot - g.debut + 1;
      var cx = M + (slot % 7) * (colW + GAP);
      var cy = gridTop + HEAD_H + Math.floor(slot / 7) * (rowH + GAP);

      if (jour < 1 || jour > g.jours) {
        pdf.setFillColor(238, 238, 238);
        pdf.setDrawColor(190, 190, 190);
        pdf.setLineWidth(BORDER_W);
        pdf.roundedRect(cx, cy, colW, rowH, 1, 1, 'FD');
        continue;
      }
      drawDay(pdf, doc, cx, cy, colW, rowH, jour, doc.steps[jour - 1], images[jour - 1], pt);
    }

    PdfExport.drawFooter(pdf, W, H, M);
    return { pdf: pdf, cellW: colW, cellH: rowH, loadErrors: loadErrors };
  }

  function drawHeader(pdf, doc, W, M, head, headH, pt) {
    /* L'encadré d'abord : la photo et le titre se posent par-dessus. */
    var encre = PdfExport.drawTitleBox(pdf, doc, M, M, W - 2 * M, headH);
    var haut = M + head.marge;

    if (doc.photo) {
      var pw = PHOTO_H * 0.8;
      try {
        pdf.addImage(doc.photo, 'JPEG', haut, haut, pw, PHOTO_H);
      } catch (err) { /* photo illisible */ }
      pdf.setDrawColor(0, 0, 0);
      pdf.setLineWidth(0.6);
      pdf.rect(haut, haut, pw, PHOTO_H, 'S');
    }

    var titre = doc.title || Layout.monthTitle(doc.year, doc.month);
    pdf.setFont(Layout.pdfFontName(), 'bold');
    pdf.setFontSize(pt.title);
    /* Framboise par défaut ; l'encre de la couleur choisie l'emporte. */
    if (encre) pdf.setTextColor(encre[0], encre[1], encre[2]);
    else pdf.setTextColor(167, 58, 100);     // framboise Cognacq-Jay
    pdf.text(titre, W / 2, haut + head.ligne / 2, { align: 'center', baseline: 'middle' });

    if (doc.subtitle) {
      pdf.setFontSize(pt.subtitle);
      if (!encre) pdf.setTextColor(0, 0, 0);
      pdf.text(doc.subtitle, W / 2, haut + head.ligne + head.sous / 2,
        { align: 'center', baseline: 'middle' });
    }
  }

  function drawDay(pdf, doc, x, y, w, h, jour, step, image, pt) {
    pdf.setFillColor(255, 255, 255);
    pdf.setDrawColor(0, 0, 0);
    pdf.setLineWidth(BORDER_W);
    pdf.roundedRect(x, y, w, h, 1, 1, 'FD');

    /* numéro du jour, en haut à droite */
    pdf.setFont(Layout.pdfFontName(), 'bold');
    pdf.setFontSize(Math.min(11, pt.label));
    pdf.setTextColor(0, 0, 0);
    pdf.text(String(jour), x + w - CARD_PAD, y + CARD_PAD + 1.2,
      { align: 'right', baseline: 'middle' });

    if (!step) return;
    var box = textBox(w, h);
    var innerX = x + CARD_PAD;
    var innerY = y + CARD_PAD + NUM_BAND;
    var innerW = w - 2 * CARD_PAD;
    var imgH = h - CARD_PAD - NUM_BAND - CARD_PAD - box.h;

    if (image && imgH > 2) {
      var scale = Math.min(innerW / image.w, imgH / image.h);
      var iw = image.w * scale;
      var ih = image.h * scale;
      try {
        pdf.addImage(image.url, image.format,
          innerX + (innerW - iw) / 2, innerY + (imgH - ih) / 2, iw, ih);
      } catch (err) { /* image illisible */ }
    }

    var text = doc.uppercase ? (step.label || '').toUpperCase() : (step.label || '');
    if (!text) return;

    var fit = Layout.fitText(text, box.w, box.h, pt.label, true);
    var lh = fit.pt * 0.352778 * 1.2;
    var blockH = fit.lines.length * lh;
    var topText = innerY + imgH + (box.h - blockH) / 2;

    pdf.setFontSize(fit.pt);
    pdf.setTextColor(0, 0, 0);
    for (var i = 0; i < fit.lines.length; i++) {
      pdf.text(fit.lines[i], x + w / 2, topText + lh * (i + 0.5),
        { align: 'center', baseline: 'middle' });
    }
  }

  global.TypeMonth = {
    renderPreview: renderPreview,
    build: build_pdf
  };
})(window);
