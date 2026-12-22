/* layout.js — géométrie partagée entre l'aperçu écran et l'export PDF.
   Tout est exprimé en millimètres : l'aperçu reproduit donc exactement la page
   imprimée (voir la variable CSS --mm dans css/app.css). */
(function (global) {
  'use strict';

  /* Mention d'attribution exigée par ARASAAC (CC BY-NC-SA).
     Elle est imprimée sur chaque page et ne peut pas être retirée. */
  var LICENCE = 'Les symboles pictographiques utilisés sont la propriété du Gouvernement d’Aragon '
    + 'et ont été créés par Sergio Palao pour ARASAAC (https://arasaac.org) '
    + 'qui les distribue sous licence Creative Commons (BY-NC-SA).';

  var PAGE_MM = {
    A4: { w: 210, h: 297 },
    A3: { w: 297, h: 420 }
  };

  /* Corps de texte en points typographiques, par taille choisie. */
  var TEXT_PT = {
    s:  { label: 11, title: 17, subtitle: 11 },
    m:  { label: 14, title: 21, subtitle: 13 },
    l:  { label: 18, title: 26, subtitle: 15 },
    xl: { label: 24, title: 32, subtitle: 18 }
  };

  var MARGIN_MM = 12;        // marge de page
  var FOOTER_MM = 11;        // bandeau de licence
  var MIN_CELL_W_MM = 42;    // largeur mini d'une étape en disposition automatique
  var MAX_AUTO_COLS = 6;

  var COMBINING = new RegExp('[\\u0300-\\u036f]', 'g');

  function pageSize(format, paper) {
    var p = PAGE_MM[format] || PAGE_MM.A4;
    return paper === 'landscape' ? { w: p.h, h: p.w } : { w: p.w, h: p.h };
  }

  /* Écart entre deux étapes : plus large quand on doit y loger une flèche. */
  function gaps(doc) {
    return {
      x: doc.showArrows && doc.orientation === 'horizontal' ? 12 : 5,
      y: doc.showArrows && doc.orientation === 'vertical' ? 11 : 5
    };
  }

  /* Nombre de colonnes de la grille.
     - séquence verticale : une seule colonne par défaut ;
     - séquence horizontale : on remplit la largeur sans descendre sous
       MIN_CELL_W_MM, puis on équilibre les lignes (7 étapes → 4+3, pas 6+1). */
  function resolveCols(doc, bodyW) {
    var n = Math.max(1, doc.steps.length);
    if (doc.cols > 0) return Math.min(doc.cols, n);
    if (doc.orientation === 'vertical') return 1;

    var gap = gaps(doc).x;
    var fit = Math.floor((bodyW + gap) / (MIN_CELL_W_MM + gap));
    var maxCols = Math.max(1, Math.min(n, MAX_AUTO_COLS, fit));
    var rows = Math.ceil(n / maxCols);
    return Math.ceil(n / rows);
  }

  /* Proportion hauteur / largeur souhaitée pour une étape.
     Sans cette borne, une séquence sur une seule ligne étire les étapes
     sur toute la hauteur de la page (colonnes hautes et vides). */
  function cellAspect(doc) {
    if (doc.labelPosition === 'left' || doc.labelPosition === 'right') return 0.5;
    if (doc.labelPosition === 'none') return 1.4;
    return 1.8;
  }

  function isSideLayout(doc) {
    return doc.labelPosition === 'left' || doc.labelPosition === 'right';
  }

  /* Hauteur d'étape retenue : jamais plus que la place disponible,
     jamais plus haute que la proportion souhaitée. */
  function cellHeight(doc, cellW, availH, rows) {
    var maxH = (availH - (rows - 1) * gaps(doc).y) / rows;
    return Math.max(10, Math.min(maxH, cellW * cellAspect(doc)));
  }

  /* ───────── Jours de la semaine ─────────
     Couleurs de départ, reprises des plannings de l'IME. Chacun peut les
     remplacer par une teinte de la palette : voir dayColor(). `ink` est une
     version assombrie de `fill`, pour que le nom du jour reste lisible sur
     blanc. */

  var DAYS = [
    { nom: 'LUNDI',    fill: '#2a7fd4', ink: '#1a4f85' },
    { nom: 'MARDI',    fill: '#d94040', ink: '#8f2020' },
    { nom: 'MERCREDI', fill: '#f5c518', ink: '#8a6500' },
    { nom: 'JEUDI',    fill: '#8b5cc7', ink: '#5a3487' },
    { nom: 'VENDREDI', fill: '#3e9b4f', ink: '#256232' },
    { nom: 'SAMEDI',   fill: '#e8862a', ink: '#94510f' },
    { nom: 'DIMANCHE', fill: '#c2528a', ink: '#7d2f58' }
  ];

  function hexToRgb(hex) {
    return [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16)
    ];
  }

  /* ───────── Planning : des demi-journées inégales ─────────
     `rowsMorning` et `rowsAfternoon` sont deux tableaux de sept nombres, un
     par jour : deux activités le lundi matin, trois le mardi matin. Les
     cartes restent rangées à plat dans doc.steps, jour après jour, matin
     puis après-midi. */

  /* Nombre de cartes d'un jour, repas non compris. */
  function weekSlots(doc, jour) {
    return (doc.rowsMorning[jour] || 0) + (doc.rowsAfternoon[jour] || 0);
  }

  /* Rang de la première carte d'un jour dans doc.steps. */
  function weekOffset(doc, jour) {
    var debut = 0;
    for (var j = 0; j < jour; j++) debut += weekSlots(doc, j);
    return debut;
  }

  /* L'inverse : à quel jour et à quelle demi-journée appartient une carte. */
  function weekPlace(doc, index) {
    var debut = 0;
    for (var j = 0; j < doc.dayCount; j++) {
      var n = weekSlots(doc, j);
      if (index < debut + n) {
        var rang = index - debut;
        var matin = rang < doc.rowsMorning[j];
        return {
          jour: j,
          matin: matin,
          rang: matin ? rang : rang - doc.rowsMorning[j],
          total: matin ? doc.rowsMorning[j] : doc.rowsAfternoon[j]
        };
      }
      debut += n;
    }
    return null;
  }

  /* ───────── Calendrier mensuel ───────── */

  var MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
                'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

  /* « LUNDI » → « Lundi », pour l'en-tête du calendrier. */
  function dayLabel(index) {
    var nom = DAYS[index].nom;
    return nom.charAt(0) + nom.slice(1).toLowerCase();
  }

  /* « LUNDI » → « LU », pour la pastille du jour sur une carte. */
  function dayShort(index) {
    return (DAYS[index] || DAYS[0]).nom.slice(0, 2);
  }

  /* ───────── Palette partagée ─────────
     Dix couleurs franches, les mêmes partout : bandeau des cartes, encadré du
     titre, couleur des jours. Chacune porte `ink`, l'encre à écrire
     par-dessus, et `fonce`, la même teinte assombrie pour écrire sur du
     blanc : le texte reste lisible sans avoir à y penser.

     Le sens des couleurs appartient à celui qui fabrique le support. À l'IME,
     le rouge dit « activité », le gris « vie quotidienne » et le vert
     « prénom » : ces trois teintes sont celles des cartes déjà en service et
     n'ont pas bougé. Ailleurs, ce sera autre chose — l'application ne propose
     que les couleurs, jamais leur signification. */

  var PALETTE = [
    { id: 'rouge',     nom: 'Rouge',     fill: '#c92a2a', ink: '#ffffff', fonce: '#8f2020' },
    /* Encre noire : le blanc sur cet orange ne contraste qu'à 3,2 pour 1. */
    { id: 'orange',    nom: 'Orange',    fill: '#e2711d', ink: '#000000', fonce: '#94510f' },
    { id: 'jaune',     nom: 'Jaune',     fill: '#f5c518', ink: '#000000', fonce: '#8a6500' },
    { id: 'vert',      nom: 'Vert',      fill: '#1f7a3d', ink: '#ffffff', fonce: '#17592d' },
    { id: 'turquoise', nom: 'Turquoise', fill: '#0f8b8d', ink: '#ffffff', fonce: '#0a5c5e' },
    { id: 'bleu',      nom: 'Bleu',      fill: '#2a6fd4', ink: '#ffffff', fonce: '#1a4f85' },
    { id: 'violet',    nom: 'Violet',    fill: '#7b4fc0', ink: '#ffffff', fonce: '#5a3487' },
    { id: 'rose',      nom: 'Rose',      fill: '#c2528a', ink: '#ffffff', fonce: '#7d2f58' },
    { id: 'marron',    nom: 'Marron',    fill: '#8a5a2b', ink: '#ffffff', fonce: '#5f3c1a' },
    { id: 'gris',      nom: 'Gris',      fill: '#dcdcdc', ink: '#000000', fonce: '#3a3a3a' }
  ];

  function couleur(id) {
    for (var i = 0; i < PALETTE.length; i++) {
      if (PALETTE[i].id === id) return PALETTE[i];
    }
    return null;
  }

  /* Les supports enregistrés avant la palette nommaient le bandeau en anglais.
     Ils continuent de s'ouvrir, et sur exactement la même couleur. */
  var COULEURS_ANCIENNES = { red: 'rouge', grey: 'gris', green: 'vert' };

  function couleurNormalisee(id) {
    if (COULEURS_ANCIENNES[id]) id = COULEURS_ANCIENNES[id];
    return couleur(id) ? id : '';
  }

  /* Couleur d'un jour sur ce support : la teinte choisie dans la palette,
     sinon celle de départ (DAYS), qui n'a pas bougé d'un ton. `fill` est le
     fond, `ink` s'écrit sur du blanc, `sur` s'écrit sur le fond. */
  function dayColor(doc, index) {
    var jour = DAYS[index] || DAYS[0];
    var c = couleur((doc.dayColors || [])[index]);
    return c
      ? { fill: c.fill, ink: c.fonce, sur: c.ink }
      : { fill: jour.fill, ink: jour.ink, sur: '#000000' };
  }

  function daysInMonth(year, month) {
    return new Date(year, month, 0).getDate();      // month : 1 à 12
  }

  /* Position du 1er du mois dans une semaine commençant le lundi (0 à 6). */
  function firstWeekday(year, month) {
    return (new Date(year, month - 1, 1).getDay() + 6) % 7;
  }

  function weeksInMonth(year, month) {
    return Math.ceil((firstWeekday(year, month) + daysInMonth(year, month)) / 7);
  }

  function monthTitle(year, month) {
    return MONTHS[month - 1] + ' ' + year;
  }

  /* ───────── Géométrie intérieure d'une étape ───────── */

  var CELL_PAD = 3;          // marge intérieure
  var INNER_GAP = 2;         // écart image / texte
  var BADGE_SHIFT = 8;       // place réservée au numéro sur le côté
  var MEDIA_RATIO = 0.46;    // part de largeur occupée par l'image, de côté
  var MEDIA_PAD = 1.2;       // marge dans le cadre de l'image

  /* `bandH` = hauteur réservée au texte (0 = pas de texte). */
  function cellGeometry(doc, cellW, cellH, bandH) {
    var box = { x: CELL_PAD, y: CELL_PAD, w: cellW - 2 * CELL_PAD, h: cellH - 2 * CELL_PAD };

    if (doc.labelPosition === 'none' || bandH <= 0) {
      return { img: { x: box.x, y: box.y, w: box.w, h: box.h }, lab: null, framed: false };
    }

    if (isSideLayout(doc)) {
      var shift = doc.showNumbers ? BADGE_SHIFT : 0;
      /* Le cadre de l'image est carré, comme les pictogrammes d'ARASAAC :
         à 46 % de la largeur quoi qu'il arrive, une page de sept étapes lui
         donnait un bandeau trois fois trop large autour d'un petit dessin.
         Les 46 % restent le plafond, pour laisser sa place au texte quand il
         n'y a que deux ou trois étapes sur la page. */
      var mediaW = Math.min(box.h, box.w * MEDIA_RATIO);

      if (doc.labelPosition === 'left') {
        return {
          framed: true,
          img: { x: box.x + box.w - mediaW, y: box.y, w: mediaW, h: box.h },
          lab: { x: box.x + shift, y: box.y, w: box.w - mediaW - shift - INNER_GAP, h: box.h, align: 'left' }
        };
      }
      return {
        framed: true,
        img: { x: box.x + shift, y: box.y, w: mediaW, h: box.h },
        lab: { x: box.x + shift + mediaW + INNER_GAP, y: box.y,
               w: box.w - shift - mediaW - INNER_GAP, h: box.h, align: 'left' }
      };
    }

    if (doc.labelPosition === 'above') {
      return {
        framed: false,
        lab: { x: box.x, y: box.y, w: box.w, h: bandH, align: 'center' },
        img: { x: box.x, y: box.y + bandH + INNER_GAP, w: box.w, h: box.h - bandH - INNER_GAP }
      };
    }

    return {
      framed: false,
      img: { x: box.x, y: box.y, w: box.w, h: box.h - bandH - INNER_GAP },
      lab: { x: box.x, y: box.y + box.h - bandH, w: box.w, h: bandH, align: 'center' }
    };
  }

  /* Hauteur de texte réservée, commune à toutes les étapes : on la calcule
     d'après l'étape la plus bavarde, dans la limite de 3 lignes. */
  function labelBand(doc, steps, cellW, cellH, maxPt) {
    if (doc.labelPosition === 'none') return 0;
    var inner = cellH - 2 * CELL_PAD;
    if (isSideLayout(doc)) return inner;

    var boxW = cellW - 2 * CELL_PAD;
    var lineH = maxPt * 0.352778 * 1.2;
    var needed = 0;
    for (var i = 0; i < steps.length; i++) {
      var text = steps[i].label || '';
      if (!text) continue;
      var n = wrapLines(text, boxW, maxPt, true).length;
      if (n > needed) needed = n;
    }
    if (!needed) return 0;
    return Math.min(Math.min(needed, 3) * lineH, inner * 0.5);
  }

  /* ───────── Mesure et ajustement du texte ─────────
     Un seul moteur de césure sert à l'aperçu et au PDF : les deux obtiennent
     donc exactement les mêmes lignes. La planche utilise Arial/Helvetica,
     la police du PDF, pour que les mesures soient valables des deux côtés. */

  /* ───────── Police des supports ─────────
     `css` sert à l'aperçu et aux mesures, `pdf` au document imprimé. Les deux
     doivent toujours désigner la même police : l'application mesure le texte
     à l'écran pour décider où couper les lignes, et le PDF l'imprime. Arial
     et Helvetica ont les mêmes métriques, d'où ce couple par défaut. */

  var FONTS = {
    arial:   { nom: 'Arial',   css: 'Arial, Helvetica, sans-serif', pdf: 'helvetica' },
    luciole: { nom: 'Luciole', css: 'Luciole, Arial, sans-serif',   pdf: 'Luciole' }
  };

  var policeCourante = 'arial';

  /* Appelé au début de chaque rendu et de chaque export, à partir du
     document : les fonctions de mesure sont trop nombreuses et trop
     imbriquées pour se passer la police en paramètre. */
  function useFont(id) {
    policeCourante = FONTS[id] ? id : 'arial';
  }

  function fontStack() { return FONTS[policeCourante].css; }
  function pdfFontName() { return FONTS[policeCourante].pdf; }

  var MEASURE_PX_PER_MM = 10;     // échelle de mesure, sans effet sur le rendu
  var SAFETY = 0.97;              // marge contre les écarts de métriques
  var measureCanvas = null;

  function measureCtx(pt, bold) {
    if (!measureCanvas) measureCanvas = document.createElement('canvas');
    var ctx = measureCanvas.getContext('2d');
    var px = pt * 0.352778 * MEASURE_PX_PER_MM;
    ctx.font = (bold ? '700 ' : '400 ') + px + 'px ' + fontStack();
    return ctx;
  }

  /* Découpe en lignes tenant dans `maxWmm`. Un mot plus large que la boîte
     est coupé au caractère plutôt que de déborder. */
  function wrapLines(text, maxWmm, pt, bold) {
    var ctx = measureCtx(pt, bold);
    var limit = maxWmm * MEASURE_PX_PER_MM * SAFETY;
    var lines = [];
    var paragraphs = String(text == null ? '' : text).split(/\r?\n/);

    for (var p = 0; p < paragraphs.length; p++) {
      var words = paragraphs[p].split(/\s+/).filter(Boolean);
      var current = '';

      for (var i = 0; i < words.length; i++) {
        var word = words[i];
        var candidate = current ? current + ' ' + word : word;

        if (ctx.measureText(candidate).width <= limit) {
          current = candidate;
          continue;
        }
        if (current) { lines.push(current); current = ''; }

        if (ctx.measureText(word).width <= limit) { current = word; continue; }

        /* mot trop long : césure caractère par caractère */
        var piece = '';
        for (var c = 0; c < word.length; c++) {
          if (piece && ctx.measureText(piece + word[c]).width > limit) {
            lines.push(piece);
            piece = word[c];
          } else {
            piece += word[c];
          }
        }
        current = piece;
      }
      if (current) lines.push(current);
    }
    return lines.length ? lines : [''];
  }

  /* Plus grande taille à laquelle le mot le plus long tient sur une ligne.
     Sans ça, un mot un peu large serait coupé au caractère alors qu'une
     police légèrement plus petite l'aurait fait tenir entier. */
  function wholeWordPt(text, boxWmm, maxPt, minPt, bold) {
    var words = String(text == null ? '' : text).split(/\s+/).filter(Boolean);
    if (!words.length) return maxPt;

    for (var pt = maxPt; pt >= minPt; pt -= 0.5) {
      var ctx = measureCtx(pt, bold);
      var limit = boxWmm * MEASURE_PX_PER_MM * SAFETY;
      var ok = true;
      for (var i = 0; i < words.length; i++) {
        if (ctx.measureText(words[i]).width > limit) { ok = false; break; }
      }
      if (ok) return pt;
    }
    return minPt;
  }

  /* Plus grande taille (en points) à laquelle le texte tient dans la boîte.
     On réduit plutôt que de tronquer : aucun mot ne disparaît. */
  function fitText(text, boxWmm, boxHmm, maxPt, bold, minRatio) {
    var minPt = Math.max(5, maxPt * (minRatio || 0.55));
    var start = Math.min(maxPt, wholeWordPt(text, boxWmm, maxPt, minPt, bold));

    for (var pt = start; pt >= minPt; pt -= 0.5) {
      var lines = wrapLines(text, boxWmm, pt, bold);
      if (lines.length * pt * 0.352778 * 1.2 <= boxHmm) {
        return { pt: pt, lines: lines };
      }
    }
    return { pt: minPt, lines: wrapLines(text, boxWmm, minPt, bold) };
  }

  function slugify(s) {
    var out = (s || '')
      .normalize('NFD')
      .replace(COMBINING, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase();
    return out || 'support';
  }

  /* ───────── Tableau de langage assisté (TLA) ─────────
     Code couleur de la clé de Fitzgerald modifiée : c'est la convention que
     suivent TD Snap et ARASAAC. Un jeune habitué à TD Snap retrouve donc les
     mêmes couleurs aux mêmes fonctions.
     Tobii ne publie pas les valeurs exactes de ses couleurs (ses tableaux sont
     des images) : ce sont les teintes de la convention, choisies ici assez
     soutenues pour rester lisibles à l'impression.
     `fill` sert au cadre de la case, `ink` au texte de la légende. */

  var TLA_CATEGORIES = [
    { id: 'pronom',   nom: 'Pronoms',     exemple: 'je, tu, elle',        fill: '#f6c744', ink: '#6b5200' },
    { id: 'verbe',    nom: 'Verbes',      exemple: 'veux, aller, manger', fill: '#5bb85e', ink: '#1d5c20' },
    { id: 'adjectif', nom: 'Descriptifs', exemple: 'content, grand',      fill: '#4f9ddb', ink: '#11476f' },
    { id: 'nom',      nom: 'Noms',        exemple: 'maman, eau',          fill: '#f0902f', ink: '#8a4400' },
    { id: 'social',   nom: 'Mots sociaux', exemple: 'oui, bonjour',       fill: '#ef8fbb', ink: '#8c2a5e' },
    { id: 'question', nom: 'Questions',   exemple: 'où, quoi',            fill: '#a884d4', ink: '#492a73' },
    { id: 'negation', nom: 'Négation',    exemple: 'non, arrête',         fill: '#e05454', ink: '#8a1c1c' },
    { id: 'divers',   nom: 'Divers',      exemple: 'encore, ici',         fill: '#b9b9b9', ink: '#3a3a3a' }
  ];

  function tlaCategory(id) {
    for (var i = 0; i < TLA_CATEGORIES.length; i++) {
      if (TLA_CATEGORIES[i].id === id) return TLA_CATEGORIES[i];
    }
    return TLA_CATEGORIES[TLA_CATEGORIES.length - 1];    // divers
  }

  /* Vocabulaire de base, par catégorie. Il sert à proposer un tableau prêt à
     l'emploi : ce sont les mots les plus fréquents de la communication
     quotidienne, ceux qui servent dans presque toutes les situations. */

  var TLA_WORDS = {
    pronom:   ['je', 'tu', 'il', 'elle', 'nous', 'vous', 'on', 'moi'],
    verbe:    ['vouloir', 'aller', 'faire', 'manger', 'boire', 'jouer', 'voir',
               'aider', 'donner', 'mettre', 'arrêter', 'aimer', 'regarder',
               'écouter', 'dormir', 'sortir'],
    adjectif: ['content', 'triste', 'fatigué', 'malade', 'grand', 'petit',
               'chaud', 'froid', 'bon', 'sale'],
    nom:      ['maman', 'papa', 'toilettes', 'eau', 'maison', 'école', 'jeu',
               'livre', 'musique', 'dehors', 'voiture', 'repas'],
    social:   ['oui', 'bonjour', 'merci', 'au revoir', 'pardon', 'bravo'],
    question: ['quoi', 'qui', 'où', 'quand', 'pourquoi', 'comment'],
    negation: ['non', 'pas', 'arrêter', 'fini'],
    divers:   ['encore', 'fini', 'ici', 'là', 'avec', 'maintenant']
  };


  /* Quelques mots que la recherche ARASAAC comprend de travers : on lui
     soumet un terme équivalent, tout en gardant le mot d'origine sur la case.
     « on » renvoyait l'interrupteur anglais ON ; le pronom se représente très
     bien par le pictogramme de « nous ». */

  var TLA_SEARCH = {
    'on': 'nous'
  };

  function tlaSearchTerm(mot) {
    return TLA_SEARCH[(mot || '').toLowerCase().trim()] || mot;
  }
  /* Répartition des colonnes, de gauche à droite : pronoms, verbes,
     descriptifs, noms. C'est l'ordre de construction d'une phrase, celui de
     la clé de Fitzgerald — la main va de gauche à droite en parlant. */

  var TLA_PLANS = {
    2: ['pronom', 'verbe'],
    3: ['pronom', 'verbe', 'nom'],
    4: ['pronom', 'verbe', 'adjectif', 'nom'],
    5: ['pronom', 'verbe', 'verbe', 'adjectif', 'nom'],
    6: ['pronom', 'verbe', 'verbe', 'adjectif', 'nom', 'nom'],
    7: ['pronom', 'pronom', 'verbe', 'verbe', 'adjectif', 'nom', 'nom'],
    8: ['pronom', 'pronom', 'verbe', 'verbe', 'verbe', 'adjectif', 'nom', 'nom']
  };

  function tlaColumnPlan(cols) {
    if (TLA_PLANS[cols]) return TLA_PLANS[cols].slice();
    var plan = TLA_PLANS[8].slice();
    while (plan.length < cols) plan.splice(plan.length - 2, 0, 'nom');
    return plan.slice(0, cols);
  }

  /* Dernière ligne : les mots outils, communs à toutes les phrases. */
  function tlaToolRow(cols) {
    if (cols <= 1) return ['social'];
    if (cols === 2) return ['social', 'negation'];
    if (cols === 3) return ['social', 'question', 'negation'];

    var nSocial = Math.max(1, Math.round((cols - 2) * 0.5));
    var nQuestion = Math.max(1, Math.round((cols - 2) * 0.3));
    while (nSocial + nQuestion + 2 > cols) {
      if (nQuestion > 1) nQuestion--;
      else if (nSocial > 1) nSocial--;
      else break;
    }
    var row = [];
    for (var i = 0; i < nSocial; i++) row.push('social');
    for (var j = 0; j < nQuestion; j++) row.push('question');
    row.push('negation');
    while (row.length < cols) row.push('divers');
    return row.slice(0, cols);
  }

  /* Agencement suggéré : une catégorie par case, rangée par rangée. */
  function tlaLayout(cols, rows) {
    var plan = tlaColumnPlan(cols);
    var tool = rows >= 3 ? tlaToolRow(cols) : null;
    var bodyRows = tool ? rows - 1 : rows;
    var out = [];

    for (var r = 0; r < bodyRows; r++) {
      for (var c = 0; c < cols; c++) out.push(plan[c]);
    }
    if (tool) {
      for (var k = 0; k < cols; k++) out.push(tool[k]);
    }
    return out;
  }

  /* Mot proposé pour chaque case, en suivant l'agencement. */
  function tlaVocabulary(layout) {
    var used = {};
    return layout.map(function (cat) {
      var list = TLA_WORDS[cat] || [];
      var i = used[cat] || 0;
      used[cat] = i + 1;
      return list[i] || '';
    });
  }

  global.Layout = {
    LICENCE: LICENCE,
    PAGE_MM: PAGE_MM,
    TEXT_PT: TEXT_PT,
    MARGIN_MM: MARGIN_MM,
    FOOTER_MM: FOOTER_MM,
    MIN_CELL_W_MM: MIN_CELL_W_MM,
    pageSize: pageSize,
    gaps: gaps,
    resolveCols: resolveCols,
    cellAspect: cellAspect,
    cellHeight: cellHeight,
    isSideLayout: isSideLayout,
    END_TEXT: 'C’est fini !',
    FONTS: FONTS,
    useFont: useFont,
    fontStack: fontStack,
    pdfFontName: pdfFontName,
    wrapLines: wrapLines,
    fitText: fitText,
    cellGeometry: cellGeometry,
    labelBand: labelBand,
    DAYS: DAYS,
    hexToRgb: hexToRgb,
    weekSlots: weekSlots,
    weekOffset: weekOffset,
    weekPlace: weekPlace,
    dayColor: dayColor,
    MONTHS: MONTHS,
    dayLabel: dayLabel,
    dayShort: dayShort,
    TLA_CATEGORIES: TLA_CATEGORIES,
    TLA_WORDS: TLA_WORDS,
    tlaCategory: tlaCategory,
    tlaLayout: tlaLayout,
    tlaVocabulary: tlaVocabulary,
    tlaSearchTerm: tlaSearchTerm,
    PALETTE: PALETTE,
    couleur: couleur,
    couleurNormalisee: couleurNormalisee,
    daysInMonth: daysInMonth,
    firstWeekday: firstWeekday,
    weeksInMonth: weeksInMonth,
    monthTitle: monthTitle,
    CELL_PAD: CELL_PAD,
    MEDIA_PAD: MEDIA_PAD,
    slugify: slugify
  };
})(window);
