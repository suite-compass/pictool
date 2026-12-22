/* type-week.js — planning hebdomadaire.
   Une colonne par jour, avec son code couleur. Chaque demi-journée porte son
   propre nombre d'activités : deux le lundi matin, trois le mardi matin.

   Les demi-journées gardent la même hauteur d'un jour à l'autre, celle qu'il
   faut à la plus remplie : la ligne « repas » reste ainsi droite sur toute la
   semaine, et une matinée à une seule activité lui donne toute la place.

   Les cartes sont rangées à plat dans doc.steps (voir Layout.weekPlace), ce
   qui permet de réutiliser l'édition du séquentiel. */
(function (global) {
  'use strict';

  var COL_GAP = 2;        // écart entre colonnes, en mm
  var PAD = 1.6;          // marge de la colonne, et écart entre ses cartes
  var HEAD_H = 13;        // bandeau du nom du jour
  var MEAL_H = 10;        // ligne « repas »
  var BORDER_W = 0.7;
  var CARD_PAD = 1.6;
  var PHOTO_H = 18;       // hauteur de la photo, en en-tête
  var MM_PER_PT = 0.352778;

  /* Nombre d'activités de la demi-journée la plus remplie de la semaine : il
     fixe la hauteur réservée à toutes les autres. */
  function plusRemplie(doc, champ) {
    return Math.max.apply(null, doc[champ].slice(0, doc.dayCount));
  }

  /* ─────────────── aperçu écran ─────────────── */

  function renderPreview(doc, ctx) {
    var grid = ctx.grid;

    grid.className = 'sheet-week';

    var shape = ['week', doc.dayCount, doc.rowsMorning, doc.rowsAfternoon,
      doc.showMeal, doc.dayColors].join('|');
    ctx.rebuildIfNeeded(shape, function () { build(doc, ctx); });

    /* Après la reconstruction, qui remet le style de la grille à zéro. */
    grid.style.setProperty('--head-h', HEAD_H);
    grid.style.setProperty('--meal-h', MEAL_H);
    grid.style.gridTemplateColumns = 'repeat(' + doc.dayCount + ', minmax(0, 1fr))';

    for (var i = 0; i < doc.steps.length; i++) {
      if (!ctx.cells[i]) continue;
      ctx.fillCell(ctx.cells[i], doc.steps[i], i, {
        labelPosition: 'below',
        number: null,
        arrow: null,
        nocolor: doc.nocolor,
        removable: false
      });
    }

    sizeTexts(doc, ctx);
  }

  function build(doc, ctx) {
    var matinMax = plusRemplie(doc, 'rowsMorning');
    var apremMax = plusRemplie(doc, 'rowsAfternoon');

    for (var d = 0; d < doc.dayCount; d++) {
      var teinte = Layout.dayColor(doc, d);
      var debut = Layout.weekOffset(doc, d);

      var colonne = element('week-col');
      colonne.style.setProperty('--day-fill', teinte.fill);
      colonne.style.setProperty('--day-ink', teinte.ink);
      colonne.appendChild(element('week-head', Layout.DAYS[d].nom));

      if (matinMax) colonne.appendChild(demiJournee(ctx, debut, doc.rowsMorning[d], matinMax));
      if (doc.showMeal) colonne.appendChild(element('week-meal', doc.mealLabel || 'REPAS'));
      if (apremMax) {
        colonne.appendChild(demiJournee(ctx, debut + doc.rowsMorning[d], doc.rowsAfternoon[d], apremMax));
      }
      ctx.grid.appendChild(colonne);
    }
  }

  function element(classe, texte) {
    var e = document.createElement('div');
    e.className = classe;
    if (texte) e.textContent = texte;
    return e;
  }

  /* `poids` : le nombre d'activités de la demi-journée la plus remplie. La
     feuille de style en déduit la hauteur, avec le même calcul qu'au PDF. */
  function demiJournee(ctx, debut, combien, poids) {
    var zone = element('week-demi');
    zone.style.setProperty('--poids', poids);
    for (var s = 0; s < combien; s++) {
      if (ctx.cells[debut + s]) zone.appendChild(ctx.cells[debut + s]);
    }
    return zone;
  }

  /* Taille des étiquettes : mesurée en millimètres, comme au PDF. */
  function sizeTexts(doc, ctx) {
    var pxPerMm = ctx.sheet.clientWidth / ctx.page.w;
    if (!pxPerMm) return;
    var tailles = Layout.TEXT_PT[doc.textSize] || Layout.TEXT_PT.m;
    var maxPt = tailles.label;

    /* Nom du jour : réduit s'il le faut pour tenir, comme dans le PDF. */
    var noms = ctx.grid.querySelectorAll('.week-head');
    for (var d = 0; d < noms.length; d++) {
      var place = noms[d].offsetWidth / pxPerMm - 3;
      if (place <= 0) continue;
      var nom = Layout.fitText(noms[d].textContent, place, HEAD_H - 2, tailles.title * 0.8, true, 0.3);
      noms[d].style.fontSize = 'calc(' + nom.pt + ' * 0.352778 * var(--mm))';
    }

    for (var i = 0; i < doc.steps.length; i++) {
      var cell = ctx.cells[i];
      if (!cell) continue;
      var rect = cell.getBoundingClientRect();
      var cardW = rect.width / pxPerMm;
      var cardH = rect.height / pxPerMm;
      if (cardW <= 0 || cardH <= 0) continue;
      ctx.sizeLabel(cell, ctx.labelText(doc, doc.steps[i]), cardTextBox(cardW, cardH), maxPt);
    }
  }

  /* Boîte de texte d'une carte : un tiers de la hauteur, sous l'image. */
  function cardTextBox(cardW, cardH) {
    var inner = { w: cardW - 2 * CARD_PAD, h: cardH - 2 * CARD_PAD };
    return { w: inner.w, h: Math.max(4, inner.h * 0.3), align: 'center' };
  }

  /* ─────────────── PDF ─────────────── */

  /* Hauteurs des deux demi-journées et d'une carte, pour une colonne donnée.
     Une carte de la demi-journée la plus remplie fait `carte` ; les autres se
     partagent la même hauteur de zone. */
  function hauteurs(doc, colH) {
    var matin = plusRemplie(doc, 'rowsMorning');
    var aprem = plusRemplie(doc, 'rowsAfternoon');
    var cartes = matin + aprem;
    var fixe = HEAD_H + (doc.showMeal ? MEAL_H + PAD : 0) + (cartes + 2) * PAD;
    var carte = Math.max(8, (colH - fixe) / cartes);

    function zone(n) { return n ? n * carte + (n - 1) * PAD : 0; }
    return { matin: zone(matin), aprem: zone(aprem), carte: carte };
  }

  /* Hauteur d'une carte quand `n` activités se partagent une demi-journée. */
  function partager(zone, n) { return (zone - (n - 1) * PAD) / n; }

  async function build_pdf(doc, onProgress, ctor) {
    var pdf = await PdfExport.newDocument(doc, ctor);

    var W = pdf.internal.pageSize.getWidth();
    var H = pdf.internal.pageSize.getHeight();
    var M = Layout.MARGIN_MM;
    var bodyW = W - 2 * M;
    var pt = Layout.TEXT_PT[doc.textSize] || Layout.TEXT_PT.m;

    /* en-tête : titre et photo, puis la consigne en dessous. Une couleur de
       titre ajoute la même marge intérieure qu'à l'écran. */
    var head = { ligne: 0, sous: 0, marge: 0 };
    if (doc.title) head.ligne = pt.title * MM_PER_PT * 1.25;
    if (doc.photo) head.ligne = Math.max(head.ligne, PHOTO_H);
    if (doc.subtitle) head.sous = pt.subtitle * MM_PER_PT * 1.3;
    var headH = head.ligne + head.sous;
    if (headH && Layout.couleur(doc.titleColor)) {
      head.marge = 2.5;
      headH += 2 * head.marge;
    }
    var headSpace = headH ? headH + 4 : 0;

    var footerH = PdfExport.footerHeight(pdf, bodyW);

    var nDays = doc.dayCount;
    var colW = (bodyW - (nDays - 1) * COL_GAP) / nDays;
    var gridTop = M + headSpace;
    var gridH = H - M - footerH - gridTop;
    var h = hauteurs(doc, gridH);
    var cardW = colW - 2 * PAD;

    /* préchargement des images */
    var images = new Array(doc.steps.length);
    var loadErrors = 0;
    var imgBoxW = cardW - 2 * CARD_PAD;
    for (var k = 0; k < doc.steps.length; k++) {
      if (onProgress) onProgress(k, doc.steps.length);
      try {
        images[k] = await Arasaac.loadStep(doc.steps[k], imgBoxW, doc.nocolor);
      } catch (err) {
        images[k] = null;
        if (doc.steps[k].pictoId || doc.steps[k].photo) loadErrors++;
      }
    }
    if (onProgress) onProgress(doc.steps.length, doc.steps.length);

    if (headH) drawHeader(pdf, doc, W, M, head, headH, pt);

    for (var d = 0; d < nDays; d++) {
      drawColumn(pdf, doc, d, M + d * (colW + COL_GAP), gridTop, colW, gridH, h, pt, images);
    }

    PdfExport.drawFooter(pdf, W, H, M);
    return { pdf: pdf, cellW: cardW, cellH: h.carte, loadErrors: loadErrors };
  }

  function drawHeader(pdf, doc, W, M, head, headH, pt) {
    /* L'encadré d'abord : le titre et la photo se posent par-dessus. */
    var encre = PdfExport.drawTitleBox(pdf, doc, M, M, W - 2 * M, headH) || [0, 0, 0];
    var milieu = M + head.marge + head.ligne / 2;
    var photoW = doc.photo ? PHOTO_H * 0.8 : 0;
    var titleW = 0;

    pdf.setFont(Layout.pdfFontName(), 'bold');
    pdf.setTextColor(encre[0], encre[1], encre[2]);

    if (doc.title) {
      pdf.setFontSize(pt.title);
      titleW = pdf.getTextWidth(doc.title);
    }
    var x = W / 2 - (titleW + (photoW ? photoW + 5 : 0)) / 2;

    if (doc.title) pdf.text(doc.title, x, milieu, { align: 'left', baseline: 'middle' });
    if (doc.photo) {
      var px = x + titleW + (titleW ? 5 : 0);
      pdf.setDrawColor(0, 0, 0);
      pdf.setLineWidth(0.6);
      try {
        pdf.addImage(doc.photo, 'JPEG', px, milieu - PHOTO_H / 2, photoW, PHOTO_H);
      } catch (err) { /* photo illisible : on continue sans */ }
      pdf.rect(px, milieu - PHOTO_H / 2, photoW, PHOTO_H, 'S');
    }
    if (doc.subtitle) {
      pdf.setFontSize(pt.subtitle);
      pdf.text(doc.subtitle, W / 2, M + head.marge + head.ligne + head.sous / 2,
        { align: 'center', baseline: 'middle' });
    }
  }

  function drawColumn(pdf, doc, d, cx, top, colW, colH, h, pt, images) {
    var teinte = Layout.dayColor(doc, d);
    var fill = Layout.hexToRgb(teinte.fill);
    var ink = Layout.hexToRgb(teinte.ink);

    pdf.setFillColor(fill[0], fill[1], fill[2]);
    pdf.setDrawColor(0, 0, 0);
    pdf.setLineWidth(BORDER_W);
    pdf.roundedRect(cx, top, colW, colH, 2, 2, 'FD');

    /* bandeau du jour, en blanc */
    var hx = cx + PAD;
    var hw = colW - 2 * PAD;
    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(hx, top + PAD, hw, HEAD_H, 1.6, 1.6, 'FD');

    var fitDay = Layout.fitText(Layout.DAYS[d].nom, hw - 3, HEAD_H - 2, pt.title * 0.8, true, 0.3);
    pdf.setFont(Layout.pdfFontName(), 'bold');
    pdf.setFontSize(fitDay.pt);
    pdf.setTextColor(ink[0], ink[1], ink[2]);
    pdf.text(fitDay.lines[0], cx + colW / 2, top + PAD + HEAD_H / 2,
      { align: 'center', baseline: 'middle' });

    var index = Layout.weekOffset(doc, d);
    var y = top + PAD + HEAD_H + PAD;

    function demiJournee(zone, combien) {
      var cardH = partager(zone, combien);
      for (var s = 0; s < combien; s++) {
        drawCard(pdf, doc, hx, y + s * (cardH + PAD), hw, cardH, doc.steps[index], images[index], pt);
        index++;
      }
      if (zone) y += zone + PAD;
    }

    demiJournee(h.matin, doc.rowsMorning[d]);
    if (doc.showMeal) {
      drawMeal(pdf, doc, hx, y, hw, pt);
      y += MEAL_H + PAD;
    }
    demiJournee(h.aprem, doc.rowsAfternoon[d]);
  }

  function drawMeal(pdf, doc, x, y, w, pt) {
    pdf.setFillColor(255, 255, 255);
    pdf.setDrawColor(0, 0, 0);
    pdf.setLineWidth(BORDER_W);
    pdf.roundedRect(x, y, w, MEAL_H, MEAL_H / 2, MEAL_H / 2, 'FD');

    var text = doc.mealLabel || 'REPAS';
    var fit = Layout.fitText(text, w - 6, MEAL_H - 2, pt.label * 1.1, true, 0.3);
    pdf.setFont(Layout.pdfFontName(), 'bold');
    pdf.setFontSize(fit.pt);
    pdf.setTextColor(0, 0, 0);
    pdf.text(fit.lines[0], x + w / 2, y + MEAL_H / 2, { align: 'center', baseline: 'middle' });
  }

  function drawCard(pdf, doc, x, y, w, h, step, image, pt) {
    pdf.setFillColor(255, 255, 255);
    pdf.setDrawColor(0, 0, 0);
    pdf.setLineWidth(BORDER_W);
    pdf.roundedRect(x, y, w, h, 1.6, 1.6, 'FD');

    if (!step) return;
    var box = cardTextBox(w, h);
    var innerX = x + CARD_PAD;
    var innerY = y + CARD_PAD;
    var innerW = w - 2 * CARD_PAD;
    var innerH = h - 2 * CARD_PAD;
    var imgH = innerH - box.h;

    if (image && imgH > 3) {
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
    var lh = fit.pt * MM_PER_PT * 1.2;
    var blockH = fit.lines.length * lh;
    var topText = innerY + imgH + (box.h - blockH) / 2;

    pdf.setFont(Layout.pdfFontName(), 'bold');
    pdf.setFontSize(fit.pt);
    pdf.setTextColor(0, 0, 0);
    for (var i = 0; i < fit.lines.length; i++) {
      pdf.text(fit.lines[i], x + w / 2, topText + lh * (i + 0.5),
        { align: 'center', baseline: 'middle' });
    }
  }

  global.TypeWeek = {
    renderPreview: renderPreview,
    build: build_pdf
  };
})(window);
