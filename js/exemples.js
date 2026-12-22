/* exemples.js — des supports déjà remplis, prêts à être modifiés.

   Un parent qui ouvre Pictool pour la première fois voit des cadres vides et
   ne sait pas par quoi commencer. Montrer un support complet, qu'il peut
   modifier ou vider, apprend plus vite qu'une notice : on démonte quelque
   chose qui marche au lieu de partir de rien.

   Les contenus viennent des supports réellement utilisés à l'IME : étapes à
   la première personne, semaine type, carte d'activité à découper.

   Le séquentiel en propose plusieurs. C'est le support le plus demandé, et
   les routines à décomposer n'ont rien à voir entre elles : six cases en
   bandeau pour le lavage des mains, une colonne de sept pour les toilettes.
   Un seul exemple ne montrerait qu'une de ces mises en page. Les autres
   types se suffisent du leur.

   `recherche` sert quand le texte affiché ne ferait pas une bonne requête
   ARASAAC : « Je mouille mes mains » n'est pas un mot-clé, « eau » si.

   `picto` désigne un pictogramme par son numéro, quand la recherche ne peut
   pas suffire. Les sept gestes du lavage des mains portent tous le même
   mot-clé « se laver les mains » chez ARASAAC : seul le numéro distingue
   « mouiller » de « rincer ». Un numéro se lit dans l'adresse de l'image,
   https://static.arasaac.org/pictograms/8975/8975_500.png → 8975. */
(function (global) {
  'use strict';

  /* Vignettes de l'écran d'accueil : un schéma vaut mieux qu'une description,
     surtout pour qui ne connaît pas le vocabulaire de la CAA. */
  function vignette(inner) {
    return '<svg viewBox="0 0 48 34" width="48" height="34" aria-hidden="true" focusable="false">'
      + inner + '</svg>';
  }

  var CADRE = 'fill="none" stroke="currentColor" stroke-width="1.6"';
  var PLEIN = 'fill="currentColor"';

  var SCHEMAS = {
    sequence: vignette(
        '<rect x="1" y="7" width="12" height="14" rx="2" ' + CADRE + '/>'
      + '<rect x="18" y="7" width="12" height="14" rx="2" ' + CADRE + '/>'
      + '<rect x="35" y="7" width="12" height="14" rx="2" ' + CADRE + '/>'
      + '<path d="M13.5 14h4M30.5 14h4" stroke="currentColor" stroke-width="1.6"/>'
      + '<circle cx="4" cy="10" r="1.6" ' + PLEIN + '/>'
      + '<circle cx="21" cy="10" r="1.6" ' + PLEIN + '/>'
      + '<circle cx="38" cy="10" r="1.6" ' + PLEIN + '/>'),

    cards: vignette(
        '<rect x="4" y="2" width="18" height="14" rx="2" ' + CADRE + '/>'
      + '<rect x="26" y="2" width="18" height="14" rx="2" ' + CADRE + '/>'
      + '<rect x="4" y="18" width="18" height="14" rx="2" ' + CADRE + '/>'
      + '<rect x="26" y="18" width="18" height="14" rx="2" ' + CADRE + '/>'),

    tla: vignette(
        '<rect x="1" y="1" width="46" height="8" rx="2" ' + CADRE + '/>'
      + '<rect x="1" y="12" width="10" height="9" rx="1.5" fill="#F6C744"/>'
      + '<rect x="13" y="12" width="10" height="9" rx="1.5" fill="#5BB85E"/>'
      + '<rect x="25" y="12" width="10" height="9" rx="1.5" fill="#4F9DDB"/>'
      + '<rect x="37" y="12" width="10" height="9" rx="1.5" fill="#F0902F"/>'
      + '<rect x="1" y="24" width="10" height="9" rx="1.5" fill="#EF8FBB"/>'
      + '<rect x="13" y="24" width="10" height="9" rx="1.5" fill="#A884D4"/>'
      + '<rect x="25" y="24" width="10" height="9" rx="1.5" fill="#E05454"/>'
      + '<rect x="37" y="24" width="10" height="9" rx="1.5" fill="#B9B9B9"/>'),

    week: vignette(
        '<rect x="1" y="1" width="8" height="32" rx="2" ' + CADRE + '/>'
      + '<rect x="11" y="1" width="8" height="32" rx="2" ' + CADRE + '/>'
      + '<rect x="21" y="1" width="8" height="32" rx="2" ' + CADRE + '/>'
      + '<rect x="31" y="1" width="8" height="32" rx="2" ' + CADRE + '/>'
      + '<rect x="41" y="1" width="6" height="32" rx="2" ' + CADRE + '/>'
      + '<path d="M1 11h46" stroke="currentColor" stroke-width="1.4"/>'),

    month: vignette(
        '<rect x="1" y="1" width="46" height="32" rx="2" ' + CADRE + '/>'
      + '<path d="M1 10h46M14 10v23M27 10v23M40 10v23M1 19h46M1 26h46"'
      + ' stroke="currentColor" stroke-width="1.1"/>')
  };

  /* ─────────────── mise en page d'un séquentiel ───────────────
     Les exemples ne diffèrent que par là : bandeau horizontal pour une tâche
     courte, colonne avec l'étiquette à droite quand il y a beaucoup d'étapes,
     comme les séquentiels muraux affichés à l'IME. */
  function sequentiel(o) {
    return function () {
      Store.setCount(o.etapes);
      Store.patch({
        title: o.titre,
        subtitle: o.sous || '',
        format: 'A4',
        paper: o.paper || 'landscape',
        orientation: o.orientation || 'horizontal',
        labelPosition: o.etiquette || 'below',
        cols: o.cols || 0,
        textSize: o.taille || 'm',
        uppercase: false,
        showNumbers: true,
        showArrows: true,
        titleBox: true,
        endBox: o.fin !== false
      });
    };
  }

  /* Réglages d'un tableau de langage : la grille et les repères, sans toucher
     au vocabulaire — les mots et leurs couleurs viennent de `contenu`. */
  function tableau(o) {
    return function () {
      Store.setTla({ tlaCols: o.cols || 5, tlaRows: o.lignes || 4 });
      Store.patch({
        title: o.titre, subtitle: o.sous || '',
        /* Texte moyen : sur une grille de 5 colonnes, les mots courts
           gagnent en lisibilité et les longs se réduisent tout seuls. */
        textSize: o.taille || 'm',
        showStrip: o.bande !== false, showLegend: o.legende !== false
      });
    };
  }

  /* Réglages d'une planche de cartes à découper. `repete` à vrai met le même
     pictogramme sur toutes les cartes ; à faux, chaque case a le sien, ce qui
     sert à fabriquer une liste de vocabulaire. */
  function cartes(o) {
    return function () {
      Store.setCards({ cardCols: o.cols || 2, cardRows: o.lignes || 2 });
      Store.patch({
        title: o.titre || '', subtitle: o.sous || '',
        repeat: o.repete === true, band: o.bandeau || 'none',
        format: 'A4', paper: o.paper || 'portrait',
        uppercase: o.capitales !== false, textSize: o.taille || 'l'
      });
    };
  }

  /* ─────────────── les exemples ─────────────── */

  var EXEMPLES = {
    sequence: {
      nom: 'Séquentiel',
      usage: 'Une tâche décomposée en étapes numérotées, à suivre dans l’ordre.',
      exemple: 'Les mains, les dents, s’habiller, mettre la table, une journée.',
      schema: SCHEMAS.sequence,
      /* Ces quatre séquentiels reprennent, étape par étape et pictogramme par
         pictogramme, ceux montés à l'IME. Les numéros sont donc imposés : une
         recherche par mot ne redonnerait pas les mêmes images. */
      propositions: [
        {
          id: 'mains',
          nom: 'Se laver les mains',
          detail: '6 étapes — A4 paysage, 3 colonnes',
          reglages: sequentiel({ titre: 'Se laver les mains', etapes: 6, cols: 3 }),
          contenu: [
            { label: 'ouvrir le robinet',   recherche: 'robinet',               picto: 21341 },
            { label: 'mouiller les mains',  recherche: 'se laver les mains',    picto: 8977 },
            { label: 'mettre du savon',     recherche: 'mettre du savon',       picto: 36525 },
            { label: 'lavage des mains',    recherche: 'se savonner les mains', picto: 2443 },
            { label: 'fermer le robinet',   recherche: 'fermer le robinet',     picto: 11739 },
            { label: 'sécher les mains',    recherche: 'sécher les mains',      picto: 37049 }
          ]
        },
        {
          id: 'toilettes',
          nom: 'Aller aux toilettes',
          detail: '6 étapes — A4 paysage, 3 colonnes',
          reglages: sequentiel({ titre: 'Aller aux toilettes', etapes: 6, cols: 3 }),
          /* Des silhouettes, qui ne désignent ni un garçon ni une fille. */
          contenu: [
            { label: 'fermer la porte',         recherche: 'fermer la porte',  picto: 24022 },
            { label: 'faire dans les toilettes', recherche: 'toilettes',       picto: 16709 },
            { label: 's’essuyer',               recherche: 's’essuyer',        picto: 37402 },
            { label: 'tirer la chasse d’eau',   recherche: 'tirer la chasse',  picto: 10184 },
            { label: 'sortir',                  recherche: 'sortir',           picto: 6606 },
            { label: 'se laver les mains',      recherche: 'lavabo',           picto: 2441 }
          ]
        },
        {
          id: 'douche',
          nom: 'Se doucher',
          detail: '9 étapes — A4 paysage, 3 colonnes',
          reglages: sequentiel({ titre: 'Se doucher', etapes: 9, cols: 3 }),
          /* Deux images servent deux fois : le flacon pour le shampoing puis
             pour le savon, le jet pour le rinçage des cheveux puis du corps. */
          contenu: [
            { label: 'se mouiller',           recherche: 'se doucher',        picto: 2371 },
            { label: 'mettre du shampoing',   recherche: 'shampoing',         picto: 29034 },
            { label: 'laver les cheveux',     recherche: 'laver les cheveux', picto: 26945 },
            { label: 'rincer les cheveux',    recherche: 'rincer',            picto: 21347 },
            { label: 'mettre du savon',       recherche: 'mettre du savon',   picto: 29034 },
            { label: 'se savonner la figure', recherche: 'se savonner',       picto: 4939 },
            { label: 'se savonner le corps',  recherche: 'se laver le corps', picto: 2728 },
            { label: 'rincer le corps',       recherche: 'rincer',            picto: 21347 },
            { label: 'se sécher',             recherche: 'se sécher',         picto: 22106 }
          ]
        },
        {
          id: 'journee',
          nom: 'Ma journée',
          detail: '9 étapes — A4 paysage, 3 colonnes',
          /* Les moments forts, pas le détail : un séquentiel de journée sert
             à répondre à « et après ? », pas à remplir chaque heure. */
          reglages: sequentiel({ titre: 'Ma journée', etapes: 9, cols: 3 }),
          contenu: [
            { label: 'lever',                   recherche: 'se lever',            picto: 6549 },
            { label: 'prendre le petit déjeuner', recherche: 'petit déjeuner',    picto: 7012 },
            { label: 'aller à l’école',         recherche: 'école',               picto: 36473 },
            { label: 'travail',                 recherche: 'travailler',          picto: 6624 },
            { label: 'manger',                  recherche: 'manger',              picto: 6990 },
            { label: 'sport',                   recherche: 'faire du sport',      picto: 6465 },
            { label: 'revenir de l’école',      recherche: 'rentrer à la maison', picto: 39738 },
            { label: 'diner',                   recherche: 'dîner',               picto: 6970 },
            { label: 'dormir',                  recherche: 'dormir',              picto: 6479 }
          ]
        },

        /* Les quatre suivants ne viennent pas d'un support existant : ce sont
           des gestes que tout le monde a à séquencer, à l'IME comme à la
           maison. Même forme que les précédents : A4 paysage, six étapes sur
           trois colonnes, numéros et case « C'est fini ! ». */
        {
          id: 'dents',
          nom: 'Se brosser les dents',
          detail: '6 étapes — A4 paysage, 3 colonnes',
          reglages: sequentiel({ titre: 'Se brosser les dents', etapes: 6, cols: 3 }),
          contenu: [
            /* le robinet est celui du lavage des mains : même geste, même image */
            { label: 'prendre la brosse à dents', recherche: 'brosse à dents',      picto: 2694 },
            { label: 'mouiller la brosse',        recherche: 'robinet',             picto: 21341 },
            { label: 'mettre du dentifrice',      recherche: 'dentifrice',          picto: 2858 },
            { label: 'se brosser les dents 2 minutes', recherche: 'se brosser les dents', picto: 2326 },
            { label: 'cracher',                   recherche: 'cracher',             picto: 7090 },
            { label: 'se rincer la bouche',       recherche: 'se rincer la bouche', picto: 8560 }
          ]
        },
        {
          id: 'habillage',
          nom: 'S’habiller',
          detail: '6 étapes — A4 paysage, 3 colonnes',
          reglages: sequentiel({ titre: 'S’habiller', etapes: 6, cols: 3 }),
          /* Le slip, le tee-shirt et le pull sont montrés seuls : ARASAAC n'a
             pas d'image du geste pour ces trois-là, et celle du tee-shirt
             qu'on trouve par mot-clé tire le vêtement vers le bas, donc se lit
             « enlever ». Les trois autres montrent le geste, flèche vers le
             haut. Le slip est imposé par son numéro, sans quoi la recherche
             donne une culotte rose. */
          contenu: [
            { label: 'mettre le slip',        recherche: 'slip',                   picto: 2303 },
            { label: 'mettre le tee-shirt',   recherche: 'tee-shirt',              picto: 2309 },
            { label: 'mettre le pantalon',    recherche: 'enfiler le pantalon',    picto: 10180 },
            { label: 'mettre les chaussettes', recherche: 'chaussette',            picto: 36573 },
            { label: 'mettre le pull',        recherche: 'pull',                   picto: 2436 },
            { label: 'mettre les chaussures', recherche: 'mettre les chaussures',  picto: 39026 }
          ]
        },
        {
          id: 'pyjama',
          nom: 'Se mettre en pyjama',
          detail: '6 étapes — A4 paysage, 3 colonnes',
          reglages: sequentiel({ titre: 'Se mettre en pyjama', etapes: 6, cols: 3 }),
          contenu: [
            { label: 'enlever les chaussures',   recherche: 'se déchausser',      picto: 27519 },
            { label: 'enlever le pantalon',      recherche: 'enlever le pantalon', picto: 10143 },
            { label: 'enlever le tee-shirt',     recherche: 'tee-shirt',          picto: 2309 },
            /* ARASAAC n'a pas le haut de pyjama seul. Le survêtement, lui,
               existe en deux pièces assorties : le vêtement concerné en bleu,
               le reste en gris. C'est plus clair qu'un pyjama entier pour
               distinguer « le haut » de « le bas ». */
            { label: 'mettre le haut de pyjama', recherche: 'jogging',            picto: 36358 },
            { label: 'mettre le bas de pyjama',  recherche: 'jogging',            picto: 36423 },
            { label: 'mettre le linge sale au panier', recherche: 'panier à linge', picto: 22175 }
          ]
        },
        {
          id: 'table',
          nom: 'Mettre la table',
          detail: '6 étapes — A4 paysage, 3 colonnes',
          reglages: sequentiel({ titre: 'Mettre la table', etapes: 6, cols: 3 }),
          contenu: [
            { label: 'se laver les mains', recherche: 'se savonner les mains', picto: 2443 },
            /* la serviette pliée en triangle, la même que sur le couvert
               complet d'ARASAAC : il n'existe pas d'autre serviette de table */
            { label: 'poser la serviette', recherche: 'serviette de table',    picto: 2569 },
            { label: 'poser les assiettes', recherche: 'assiette',             picto: 16857 },
            { label: 'poser les couverts', recherche: 'couverts',              picto: 8545 },
            { label: 'poser les verres',   recherche: 'verre',                 picto: 2610 },
            { label: 'poser le pain',      recherche: 'pain',                  picto: 2494 }
          ]
        }
      ]
    },

    cards: {
      nom: 'Cartes à découper',
      usage: 'Des cartes carrées à découper, à coller sur une bande au mur.',
      exemple: 'Quatre fois la même activité, ou douze cartes pour une demi-journée.',
      schema: SCHEMAS.cards,
      propositions: [
        {
          id: 'activite',
          nom: 'Carte d’activité',
          detail: '4 cartes identiques — A4 portrait',
          reglages: cartes({ cols: 2, lignes: 2, repete: true, bandeau: 'rouge' }),
          contenu: [{ label: 'piscine' }]
        },

        /* Les trois planches qui suivent sont les listes auxquelles renvoient
           les cases « (voir liste) » des tableaux de langage : on découpe, on
           range dans une pochette, et le jeune désigne dans la liste ce que la
           case du tableau ne pouvait pas contenir. Pas de bandeau de couleur :
           ce sont des mots de vocabulaire, pas des activités. */
        {
          id: 'aliments',
          nom: 'Les aliments',
          detail: '16 cartes — la liste du tableau « repas »',
          reglages: cartes({
            cols: 4, lignes: 4, titre: 'Les aliments',
            sous: 'à découper, pour la case « nourriture (voir liste) »'
          }),
          contenu: [
            { label: 'pain',    recherche: 'pain',            picto: 2494 },
            { label: 'soupe',   recherche: 'soupe',           picto: 2573 },
            { label: 'salade',  recherche: 'salade',          picto: 2377 },
            { label: 'pâtes',   recherche: 'pâtes',           picto: 8652 },
            { label: 'riz',     recherche: 'assiette de riz', picto: 36169 },
            { label: 'purée',   recherche: 'purée',           picto: 2539 },
            { label: 'frites',  recherche: 'frites',          picto: 2505 },
            { label: 'légumes', recherche: 'légumes',         picto: 29131 },
            { label: 'poulet',  recherche: 'poulet',          picto: 4952 },
            { label: 'poisson', recherche: 'poisson à manger', picto: 38324 },
            { label: 'viande',  recherche: 'viande',          picto: 2316 },
            { label: 'œuf',     recherche: 'œuf',             picto: 2427 },
            { label: 'fromage', recherche: 'fromage',         picto: 2541 },
            { label: 'yaourt',  recherche: 'yaourt',          picto: 2618 },
            { label: 'pomme',   recherche: 'pomme',           picto: 2462 },
            { label: 'compote', recherche: 'compote',         picto: 34012 }
          ]
        },
        {
          id: 'boissons',
          nom: 'Les boissons',
          detail: '9 cartes — la liste du tableau « repas »',
          reglages: cartes({
            cols: 3, lignes: 3, titre: 'Les boissons',
            sous: 'à découper, pour la case « boire, boisson (voir liste) »'
          }),
          contenu: [
            { label: 'eau',             recherche: 'verre',          picto: 4768 },
            { label: 'eau pétillante',  recherche: 'eau gazeuse',    picto: 6510 },
            { label: 'jus de fruit',    recherche: 'jus de fruit',   picto: 2625 },
            { label: 'lait',            recherche: 'lait',           picto: 2445 },
            { label: 'chocolat chaud',  recherche: 'chocolat chaud', picto: 6448 },
            { label: 'soda',            recherche: 'soda',           picto: 4732 },
            { label: 'limonade',        recherche: 'limonade',       picto: 6551 },
            { label: 'thé',             recherche: 'thé',            picto: 29802 },
            { label: 'café',            recherche: 'tasse de café',  picto: 2581 }
          ]
        },
        {
          id: 'couleurs',
          nom: 'Les couleurs',
          detail: '12 cartes — la liste du tableau « coloriage »',
          /* Toutes de la même série ARASAAC : une tache de peinture, ce qui
             évite qu'un objet coloré vienne parasiter la couleur elle-même. */
          reglages: cartes({
            cols: 3, lignes: 4, titre: 'Les couleurs',
            sous: 'à découper, pour la case « une autre couleur (voir liste) »'
          }),
          contenu: [
            { label: 'rouge',  recherche: 'rouge',  picto: 2808 },
            { label: 'orange', recherche: 'orange', picto: 2888 },
            { label: 'jaune',  recherche: 'jaune',  picto: 2648 },
            { label: 'vert',   recherche: 'vert',   picto: 4887 },
            { label: 'bleu',   recherche: 'bleu',   picto: 4869 },
            { label: 'violet', recherche: 'violet', picto: 2907 },
            { label: 'rose',   recherche: 'rose',   picto: 2807 },
            { label: 'marron', recherche: 'marron', picto: 2923 },
            { label: 'beige',  recherche: 'beige',  picto: 9093 },
            { label: 'gris',   recherche: 'gris',   picto: 3340 },
            { label: 'noir',   recherche: 'noir',   picto: 2886 },
            { label: 'blanc',  recherche: 'blanc',  picto: 8043 }
          ]
        },
        {
          id: 'vetements',
          nom: 'Les vêtements',
          detail: '16 cartes — pour choisir ce qu’on met',
          reglages: cartes({
            cols: 4, lignes: 4, titre: 'Les vêtements',
            sous: 'à découper, pour les séquentiels « s’habiller » et « se mettre en pyjama »'
          }),
          contenu: [
            { label: 'slip',        recherche: 'slip',        picto: 2303 },
            { label: 'tee-shirt',   recherche: 'tee-shirt',   picto: 2309 },
            { label: 'chemise',     recherche: 'chemise',     picto: 13640 },
            { label: 'pull',        recherche: 'pull',        picto: 2436 },
            { label: 'gilet',       recherche: 'gilet',       picto: 4872 },
            { label: 'pantalon',    recherche: 'pantalon',    picto: 7193 },
            { label: 'short',       recherche: 'short',       picto: 13638 },
            { label: 'jupe',        recherche: 'jupe',        picto: 2391 },
            { label: 'robe',        recherche: 'robe',        picto: 2613 },
            { label: 'chaussettes', recherche: 'chaussettes', picto: 2298 },
            /* la paire marron : « chaussures » renvoie d'abord des escarpins */
            { label: 'chaussures',  recherche: 'chaussures',  picto: 2622 },
            { label: 'bottes',      recherche: 'bottes',      picto: 2287 },
            { label: 'manteau',     recherche: 'manteau',     picto: 2242 },
            { label: 'bonnet',      recherche: 'bonnet',      picto: 39395 },
            { label: 'écharpe',     recherche: 'écharpe',     picto: 2290 },
            { label: 'gants',       recherche: 'gants',       picto: 2415 }
          ]
        },
        {
          id: 'ingredients',
          nom: 'Les ingrédients',
          detail: '16 cartes — la liste du tableau « cuisine »',
          reglages: cartes({
            cols: 4, lignes: 4, titre: 'Les ingrédients',
            sous: 'à découper, pour la case « les ingrédients (voir liste) »'
          }),
          contenu: [
            { label: 'farine',      recherche: 'farine',          picto: 8600 },
            { label: 'sucre',       recherche: 'sucre',           picto: 25560 },
            { label: 'sel',         recherche: 'sel',             picto: 25576 },
            { label: 'beurre',      recherche: 'beurre',          picto: 2461 },
            { label: 'huile',       recherche: 'huile',           picto: 2246 },
            { label: 'levure',      recherche: 'levure',          picto: 9052 },
            { label: 'lait',        recherche: 'lait',            picto: 2445 },
            { label: 'œufs',        recherche: 'œuf',             picto: 2427 },
            { label: 'chocolat',    recherche: 'chocolat',        picto: 25940 },
            { label: 'vanille',     recherche: 'vanille',         picto: 28679 },
            { label: 'pomme',       recherche: 'pomme',           picto: 2462 },
            { label: 'banane',      recherche: 'banane',          picto: 2530 },
            { label: 'citron',      recherche: 'citron',          picto: 3022 },
            { label: 'carotte',     recherche: 'carotte',         picto: 2619 },
            { label: 'tomate',      recherche: 'tomate',          picto: 2594 },
            { label: 'pommes de terre', recherche: 'pomme de terre', picto: 2503 }
          ]
        },
        {
          id: 'emotions',
          nom: 'Les émotions',
          detail: '12 cartes — pour dire comment on se sent',
          /* Dix visages ronds d'une même série ARASAAC : c'est l'expression
             qui change d'une carte à l'autre, rien d'autre. */
          reglages: cartes({
            cols: 3, lignes: 4, titre: 'Les émotions',
            sous: 'à découper, pour dire comment on se sent'
          }),
          contenu: [
            { label: 'content',   recherche: 'content',    picto: 35547 },
            { label: 'triste',    recherche: 'triste',     picto: 35545 },
            { label: 'en colère', recherche: 'en colère',  picto: 35539 },
            { label: 'peur',      recherche: 'peur',       picto: 35571 },
            { label: 'fatigué',   recherche: 'fatigué',    picto: 35537 },
            { label: 'surpris',   recherche: 'surpris',    picto: 35529 },
            { label: 'ennuyé',    recherche: 'ennui',      picto: 35553 },
            { label: 'inquiet',   recherche: 'inquiet',    picto: 30391 },
            { label: 'calme',     recherche: 'calme',      picto: 31310 },
            { label: 'timide',    recherche: 'timide',     picto: 37791 },
            { label: 'dégoûté',   recherche: 'dégoût',     picto: 30964 },
            { label: 'seul',      recherche: 'seul',       picto: 7253 }
          ]
        },
        {
          id: 'jouets',
          nom: 'Les jouets',
          detail: '12 cartes — pour choisir à quoi jouer',
          reglages: cartes({
            cols: 3, lignes: 4, titre: 'Les jouets',
            sous: 'à découper, pour la case « jouets » du tableau du bain'
          }),
          contenu: [
            { label: 'ballon',          recherche: 'ballon',          picto: 3241 },
            { label: 'poupée',          recherche: 'poupée',          picto: 26238 },
            { label: 'cubes',           recherche: 'cubes',           picto: 8308 },
            { label: 'puzzle',          recherche: 'puzzle',          picto: 2540 },
            { label: 'livre',           recherche: 'livre',           picto: 25191 },
            { label: 'ours en peluche', recherche: 'ours en peluche', picto: 4945 },
            { label: 'voiture',         recherche: 'voiture',         picto: 2339 },
            { label: 'vélo',            recherche: 'vélo',            picto: 6935 },
            { label: 'trottinette',     recherche: 'trottinette',     picto: 2508 },
            { label: 'pâte à modeler',  recherche: 'pâte à modeler',  picto: 2529 },
            { label: 'tambour',         recherche: 'tambour',         picto: 2578 },
            { label: 'jeu de société',  recherche: 'jeu de société',  picto: 32580 }
          ]
        },
        {
          id: 'corps',
          nom: 'Les parties du corps',
          detail: '16 cartes — pour montrer où on a mal',
          reglages: cartes({
            cols: 4, lignes: 4, titre: 'Les parties du corps',
            sous: 'à découper, pour montrer où on a mal'
          }),
          contenu: [
            { label: 'la tête',      recherche: 'tête',     picto: 2673 },
            { label: 'les cheveux',  recherche: 'cheveux',  picto: 2851 },
            { label: 'les yeux',     recherche: 'yeux',     picto: 2876 },
            { label: 'les oreilles', recherche: 'oreille',  picto: 2871 },
            { label: 'le nez',       recherche: 'nez',      picto: 2887 },
            { label: 'la bouche',    recherche: 'bouche',   picto: 2663 },
            { label: 'les dents',    recherche: 'dents',    picto: 2737 },
            { label: 'le cou',       recherche: 'cou',      picto: 2727 },
            { label: 'le bras',      recherche: 'bras',     picto: 2669 },
            { label: 'la main',      recherche: 'main',     picto: 2928 },
            { label: 'le doigt',     recherche: 'doigt',    picto: 3298 },
            { label: 'le ventre',    recherche: 'ventre',   picto: 2786 },
            { label: 'le dos',       recherche: 'dos',      picto: 2748 },
            { label: 'la jambe',     recherche: 'jambe',    picto: 8666 },
            { label: 'le genou',     recherche: 'genou',    picto: 2810 },
            { label: 'le pied',      recherche: 'pied',     picto: 25327 }
          ]
        }
      ]
    },

    tla: {
      nom: 'Tableau de langage',
      usage: 'Une grille de mots du quotidien, colorée par fonction, pour composer une phrase en pointant.',
      exemple: 'Je — veux — manger. Les couleurs suivent celles de TD Snap.',
      schema: SCHEMAS.tla,
      propositions: [
        {
          id: 'base',
          nom: 'Tableau de base',
          detail: '6 × 4 cases, code couleur TD Snap',
          /* Le TLA a déjà son vocabulaire de base : l'exemple, c'est lui. */
          reglages: function () {
            Store.setTla({ tlaCols: 6, tlaRows: 4 });
            Store.patch({ title: 'Mon tableau de langage', showStrip: true, showLegend: true });
            Store.suggestTla(true);
          },
          contenu: null              // les mots viennent du vocabulaire de base
        },

        /* Les quatre tableaux qui suivent reprennent, case par case, ceux du
           pack de départ utilisé à l'IME. Les dessins d'origine sont des
           symboles PCS (Boardmaker), qui ne sont pas libres : seuls les mots
           et l'agencement sont repris, avec l'équivalent ARASAAC le plus
           proche pour chaque case. Les couleurs suivent la fonction du mot. */
        {
          id: 'interaction',
          nom: 'Interaction générale',
          detail: '5 × 4 cases — demander, refuser, commenter',
          reglages: tableau({ titre: 'TLA interaction générale' }),
          contenu: [
            { label: 'Je pose une question', cat: 'question', recherche: 'poser une question', picto: 36051 },
            { label: 'Je, moi, mon, le mien', cat: 'pronom',   recherche: 'je',            picto: 6632 },
            { label: 'vouloir',               cat: 'verbe',    recherche: 'vouloir',        picto: 5441 },
            { label: 'encore',                cat: 'divers',   recherche: 'encore',         picto: 37163 },
            { label: 'J’aime ça',             cat: 'social',   recherche: 'aimer',          picto: 37826 },
            { label: 'quoi, qu’est-ce que',   cat: 'question', recherche: 'quoi',           picto: 38229 },
            { label: 'tu, toi, ton, le tien, vous', cat: 'pronom', recherche: 'tu',         picto: 6625 },
            { label: 'aller',                 cat: 'verbe',    recherche: 'aller',          picto: 8142 },
            { label: 'fini',                  cat: 'divers',   recherche: 'fin',            picto: 5358 },
            { label: 'Je n’aime pas ça',      cat: 'social',   recherche: 'ne pas aimer',   picto: 37825 },
            { label: 'Où',                    cat: 'question', recherche: 'où',             picto: 11603 },
            { label: 'ne... pas / plus',      cat: 'negation', recherche: 'non',            picto: 5526 },
            { label: 'faire',                 cat: 'verbe',    recherche: 'faire',          picto: 32751 },
            { label: 'dépêche-toi',           cat: 'verbe',    recherche: 'vite',           picto: 37850 },
            { label: 'quelque chose ne va pas', cat: 'social', recherche: 'inquiet',        picto: 26986 },
            { label: 'Pourquoi',              cat: 'question', recherche: 'pourquoi',       picto: 36719 },
            { label: 'aider',                 cat: 'verbe',    recherche: 'aider',          picto: 32648 },
            { label: 'oh !',                  cat: 'social',   recherche: 'surprise',       picto: 31099 },
            { label: 'stop, attends',         cat: 'negation', recherche: 'attendre',       picto: 36914 },
            { label: 'Je ne sais pas',        cat: 'social',   recherche: 'je ne sais pas', picto: 7180 }
          ]
        },
        {
          id: 'bain',
          nom: 'Prendre le bain',
          detail: '5 × 4 cases — le vocabulaire du bain',
          reglages: tableau({ titre: 'TLA prendre le bain' }),
          contenu: [
            { label: 'où',                    cat: 'question', recherche: 'où',             picto: 11603 },
            { label: 'ne... pas / plus',      cat: 'negation', recherche: 'non',            picto: 5526 },
            { label: 'sortir',                cat: 'verbe',    recherche: 'sortir',         picto: 6606 },
            { label: 'encore',                cat: 'divers',   recherche: 'encore',         picto: 37163 },
            { label: 'bulles',                cat: 'nom',      recherche: 'bulles de savon', picto: 8389 },
            { label: 'Je, moi, mon, le mien', cat: 'pronom',   recherche: 'je',             picto: 6632 },
            { label: 'vouloir',               cat: 'verbe',    recherche: 'vouloir',        picto: 5441 },
            { label: 'mouiller',              cat: 'verbe',    recherche: 'se mouiller',    picto: 37364 },
            { label: 'bain, baignoire',       cat: 'nom',      recherche: 'baignoire',      picto: 2272 },
            { label: 'jouets',                cat: 'nom',      recherche: 'jouets',         picto: 9813 },
            { label: 'tu, toi, ton, le tien, vous', cat: 'pronom', recherche: 'tu',         picto: 6625 },
            { label: 'se laver',              cat: 'verbe',    recherche: 'se laver avec un gant', picto: 38230 },
            { label: 'sécher',                cat: 'verbe',    recherche: 'sécher',         picto: 22106 },
            { label: 'eau',                   cat: 'nom',      recherche: 'eau',            picto: 32464 },
            { label: 'chaud',                 cat: 'adjectif', recherche: 'chaud',          picto: 2300 },
            { label: 'oh !',                  cat: 'social',   recherche: 'surprise',       picto: 31099 },
            { label: 'éclabousser',           cat: 'verbe',    recherche: 'éclabousser',    picto: 37902 },
            { label: 'savonner, savon',       cat: 'verbe',    recherche: 'se savonner les mains', picto: 29210 },
            { label: 'cheveux',               cat: 'nom',      recherche: 'cheveux',        picto: 2851 },
            { label: 'froid',                 cat: 'adjectif', recherche: 'froid',          picto: 35557 }
          ]
        },
        {
          id: 'ballon',
          nom: 'Jouer au ballon',
          detail: '5 × 4 cases — lancer, attraper, commenter',
          reglages: tableau({ titre: 'TLA jouer au ballon' }),
          contenu: [
            { label: 'qui',                   cat: 'question', recherche: 'qui',            picto: 9853 },
            { label: 'ne... pas / plus',      cat: 'negation', recherche: 'non',            picto: 5526 },
            { label: 'attraper',              cat: 'verbe',    recherche: 'attraper',       picto: 24208 },
            { label: 'encore',                cat: 'divers',   recherche: 'encore',         picto: 37163 },
            { label: 'balle, ballon',         cat: 'nom',      recherche: 'ballon',         picto: 3241 },
            { label: 'où',                    cat: 'question', recherche: 'où',             picto: 11603 },
            { label: 'vouloir',               cat: 'verbe',    recherche: 'vouloir',        picto: 5441 },
            { label: 'lancer',                cat: 'verbe',    recherche: 'lancer',         picto: 6543 },
            { label: 'fini',                  cat: 'divers',   recherche: 'fin',            picto: 5358 },
            { label: 'bravo !!',              cat: 'social',   recherche: 'applaudir',      picto: 4563 },
            { label: 'Je, moi, mon, le mien', cat: 'pronom',   recherche: 'je',             picto: 6632 },
            { label: 'regarder, voir',        cat: 'verbe',    recherche: 'regarder',       picto: 6564 },
            { label: '(faire) rebondir',      cat: 'verbe',    recherche: 'rebondir',       picto: 5929 },
            { label: 'gagner',                cat: 'verbe',    recherche: 'gagner',         picto: 7218 },
            { label: 'Ouais !',               cat: 'social',   recherche: 'content',        picto: 9907 },
            { label: 'tu, toi, ton, le tien, vous', cat: 'pronom', recherche: 'tu',         picto: 6625 },
            { label: 'oh !',                  cat: 'social',   recherche: 'surprise',       picto: 31099 },
            { label: 'pousser le ballon',     cat: 'verbe',    recherche: 'frapper',        picto: 39051 },
            { label: 'tour',                  cat: 'divers',   recherche: 'mon tour',       picto: 7158 },
            { label: 'super',                 cat: 'social',   recherche: 'super',          picto: 5397 }
          ]
        },
        {
          id: 'repas',
          nom: 'Le repas',
          detail: '5 × 4 cases — la liste des aliments reste à écrire',
          reglages: tableau({ titre: 'TLA repas' }),
          /* Le tableau d'origine renvoie à une liste d'aliments et de boissons
             imprimée au verso. Ici les deux cases portent « (voir liste) » :
             la liste est à composer par la personne qui monte le support. */
          contenu: [
            { label: 'quoi, qu’est-ce que',   cat: 'question', recherche: 'quoi',           picto: 38229 },
            { label: 'ne... pas / plus',      cat: 'negation', recherche: 'non',            picto: 5526 },
            { label: 'dépêche-toi',           cat: 'verbe',    recherche: 'vite',           picto: 37850 },
            { label: 'encore',                cat: 'divers',   recherche: 'encore',         picto: 37163 },
            { label: 'nourriture (voir liste)', cat: 'nom',    recherche: 'nourriture',     picto: 4610 },
            { label: 'Est-ce que c’est prêt ?', cat: 'question', recherche: 'préparer le repas', picto: 38944 },
            { label: 'vouloir',               cat: 'verbe',    recherche: 'vouloir',        picto: 5441 },
            { label: 'attends 1 minute',      cat: 'social',   recherche: 'minute',         picto: 37374 },
            { label: 'fini',                  cat: 'divers',   recherche: 'fin',            picto: 5358 },
            { label: 'boire, boisson (voir liste)', cat: 'nom', recherche: 'boire',         picto: 6061 },
            { label: 'Je, moi, mon, le mien', cat: 'pronom',   recherche: 'je',             picto: 6632 },
            { label: 'tenir',                 cat: 'verbe',    recherche: 'tenir',          picto: 32761 },
            { label: 'manger',                cat: 'verbe',    recherche: 'manger',         picto: 6456 },
            { label: 'différent, autre chose', cat: 'adjectif', recherche: 'différent',     picto: 4628 },
            { label: 'miam, délicieux',       cat: 'social',   recherche: 'bon',            picto: 4581 },
            { label: 'tu, toi, ton, le tien, vous', cat: 'pronom', recherche: 'tu',         picto: 6625 },
            { label: 'aider',                 cat: 'verbe',    recherche: 'aider',          picto: 32648 },
            { label: 'goûter',                cat: 'verbe',    recherche: 'goûter',         picto: 28205 },
            { label: 'cuisiner',              cat: 'verbe',    recherche: 'cuisiner',       picto: 2342 },
            { label: 'beurk, dégoûtant',      cat: 'social',   recherche: 'dégoût',         picto: 30964 }
          ]
        },

        /* Les quatre suivants ne viennent pas du pack : ils sont bâtis sur la
           même grammaire de colonnes, qui est ce qui rend les tableaux
           interchangeables pour un jeune qui en connaît un.
             colonne 1  les mots interrogatifs, puis « Je », puis « tu »
             colonne 2  ne... pas / plus, vouloir, puis des verbes
             colonne 3  les verbes de l'activité
             colonne 4  encore, fini, puis les mots de situation
             colonne 5  les noms de l'activité et les appréciations
           Avec deux mots interrogatifs, « Je » tombe en case 11 et « tu » en
           case 16, comme sur le ballon et le repas. */
        {
          id: 'parc',
          nom: 'Au parc',
          detail: '5 × 4 cases — toboggan, balançoire, bac à sable',
          reglages: tableau({ titre: 'TLA au parc' }),
          contenu: [
            { label: 'où',                    cat: 'question', recherche: 'où',             picto: 11603 },
            { label: 'ne... pas / plus',      cat: 'negation', recherche: 'non',            picto: 5526 },
            { label: 'courir',                cat: 'verbe',    recherche: 'courir',         picto: 6465 },
            { label: 'encore',                cat: 'divers',   recherche: 'encore',         picto: 37163 },
            { label: 'le toboggan',           cat: 'nom',      recherche: 'toboggan',       picto: 4759 },
            { label: 'quoi',                  cat: 'question', recherche: 'quoi',           picto: 38229 },
            { label: 'vouloir',               cat: 'verbe',    recherche: 'vouloir',        picto: 5441 },
            { label: 'monter',                cat: 'verbe',    recherche: 'grimper',        picto: 8226 },
            { label: 'fini',                  cat: 'divers',   recherche: 'fin',            picto: 5358 },
            { label: 'la balançoire',         cat: 'nom',      recherche: 'balançoire',     picto: 4608 },
            { label: 'Je, moi, mon, le mien', cat: 'pronom',   recherche: 'je',             picto: 6632 },
            { label: 'regarder',              cat: 'verbe',    recherche: 'regarder',       picto: 6564 },
            { label: 'descendre',             cat: 'verbe',    recherche: 'glisser',        picto: 36880 },
            { label: 'mon tour',              cat: 'divers',   recherche: 'mon tour',       picto: 7158 },
            { label: 'le bac à sable',        cat: 'nom',      recherche: 'bac à sable',    picto: 6049 },
            { label: 'tu, toi, ton, le tien, vous', cat: 'pronom', recherche: 'tu',         picto: 6625 },
            { label: 'aider',                 cat: 'verbe',    recherche: 'aider',          picto: 32648 },
            { label: 'pousser',               cat: 'verbe',    recherche: 'pousser',        picto: 6485 },
            { label: 'on rentre',             cat: 'divers',   recherche: 'rentrer à la maison', picto: 16807 },
            { label: 'c’est super',           cat: 'social',   recherche: 'super',          picto: 5397 }
          ]
        },
        {
          id: 'voiture',
          nom: 'Le trajet en voiture',
          detail: '5 × 4 cases — la ceinture, la musique, c’est long',
          reglages: tableau({ titre: 'TLA le trajet en voiture' }),
          contenu: [
            { label: 'où',                    cat: 'question', recherche: 'où',             picto: 11603 },
            { label: 'ne... pas / plus',      cat: 'negation', recherche: 'non',            picto: 5526 },
            { label: 'monter',                cat: 'verbe',    recherche: 'monter en voiture', picto: 36969 },
            { label: 'encore',                cat: 'divers',   recherche: 'encore',         picto: 37163 },
            { label: 'la voiture',            cat: 'nom',      recherche: 'voiture',        picto: 2339 },
            { label: 'quand',                 cat: 'question', recherche: 'quand',          picto: 32874 },
            { label: 'vouloir',               cat: 'verbe',    recherche: 'vouloir',        picto: 5441 },
            { label: 'descendre',             cat: 'verbe',    recherche: 'descendre de la voiture', picto: 36958 },
            { label: 'fini',                  cat: 'divers',   recherche: 'fin',            picto: 5358 },
            { label: 'la musique',            cat: 'nom',      recherche: 'musique',        picto: 24791 },
            { label: 'Je, moi, mon, le mien', cat: 'pronom',   recherche: 'je',             picto: 6632 },
            { label: 'attendre',              cat: 'verbe',    recherche: 'attendre',       picto: 36914 },
            { label: 'la ceinture',           cat: 'verbe',    recherche: 'ceinture',       picto: 32317 },
            { label: 'on arrive',             cat: 'divers',   recherche: 'arriver',        picto: 16807 },
            { label: 'j’ai mal au cœur',      cat: 'social',   recherche: 'nausée',         picto: 38403 },
            { label: 'tu, toi, ton, le tien, vous', cat: 'pronom', recherche: 'tu',         picto: 6625 },
            { label: 'aider',                 cat: 'verbe',    recherche: 'aider',          picto: 32648 },
            { label: 'regarder dehors',       cat: 'verbe',    recherche: 'regarder par la fenêtre', picto: 37487 },
            { label: 'c’est long',            cat: 'divers',   recherche: 'longtemps',      picto: 37678 },
            { label: 'toilettes',             cat: 'nom',      recherche: 'toilettes',      picto: 2430 }
          ]
        },
        {
          id: 'cuisine',
          nom: 'Faire la cuisine',
          detail: '6 × 5 cases — préparer, goûter, aimer ou pas',
          /* Plus grand que les autres : un atelier cuisine est long, il passe
             par beaucoup de gestes, et c'est le moment de la journée où un
             jeune a le plus à dire sur ce qu'il aime et ce qu'il refuse. */
          reglages: tableau({ titre: 'TLA faire la cuisine', cols: 6, lignes: 5 }),
          contenu: [
            { label: 'quoi',                  cat: 'question', recherche: 'quoi',               picto: 38229 },
            { label: 'ne... pas / plus',      cat: 'negation', recherche: 'non',                picto: 5526 },
            { label: 'se laver les mains',    cat: 'verbe',    recherche: 'se laver les mains', picto: 2443 },
            { label: 'sentir',                cat: 'verbe',    recherche: 'sentir',             picto: 25275 },
            { label: 'encore',                cat: 'divers',   recherche: 'encore',             picto: 37163 },
            { label: 'la recette',            cat: 'nom',      recherche: 'recette',            picto: 7805 },

            { label: 'où',                    cat: 'question', recherche: 'où',                 picto: 11603 },
            { label: 'vouloir',               cat: 'verbe',    recherche: 'vouloir',            picto: 5441 },
            { label: 'couper',                cat: 'verbe',    recherche: 'couper',             picto: 5975 },
            { label: 'goûter',                cat: 'verbe',    recherche: 'goûter',             picto: 28205 },
            { label: 'fini',                  cat: 'divers',   recherche: 'fin',                picto: 5358 },
            { label: 'les ingrédients (voir liste)', cat: 'nom', recherche: 'ingrédients',    picto: 24119 },

            { label: 'c’est prêt ?',          cat: 'question', recherche: 'préparer le repas',  picto: 38944 },
            { label: 'montrer',               cat: 'verbe',    recherche: 'montrer',            picto: 16823 },
            { label: 'éplucher',              cat: 'verbe',    recherche: 'éplucher',           picto: 5537 },
            { label: 'manger',                cat: 'verbe',    recherche: 'manger',             picto: 6456 },
            { label: 'mon tour',              cat: 'divers',   recherche: 'mon tour',           picto: 7158 },
            { label: 'le four',               cat: 'nom',      recherche: 'four',               picto: 2426 },

            { label: 'Je, moi, mon, le mien', cat: 'pronom',   recherche: 'je',                 picto: 6632 },
            { label: 'aider',                 cat: 'verbe',    recherche: 'aider',              picto: 32648 },
            /* le fouet dans la casserole, et la pâte versée dans le moule */
            { label: 'mélanger',              cat: 'verbe',    recherche: 'fouetter',           picto: 25738 },
            { label: 'nettoyer',              cat: 'verbe',    recherche: 'nettoyer la table',  picto: 5558 },
            { label: 'c’est chaud',           cat: 'adjectif', recherche: 'chaud',              picto: 2300 },
            { label: 'miam, délicieux',       cat: 'social',   recherche: 'délicieux',          picto: 32340 },

            { label: 'tu, toi, ton, le tien, vous', cat: 'pronom', recherche: 'tu',             picto: 6625 },
            { label: 'attendre',              cat: 'verbe',    recherche: 'attendre',           picto: 36914 },
            { label: 'verser',                cat: 'verbe',    recherche: 'verser dans le moule', picto: 15347 },
            { label: 'ranger',                cat: 'verbe',    recherche: 'ranger',             picto: 6908 },
            { label: 'c’est froid',           cat: 'adjectif', recherche: 'froid',              picto: 35557 },
            { label: 'beurk, je n’aime pas',  cat: 'social',   recherche: 'dégoût',             picto: 30964 }
          ]
        },
        {
          id: 'coloriage',
          nom: 'Faire un coloriage',
          detail: '5 × 4 cases — crayons, feutres, une autre couleur',
          reglages: tableau({ titre: 'TLA faire un coloriage' }),
          contenu: [
            { label: 'quoi',                  cat: 'question', recherche: 'quoi',           picto: 38229 },
            { label: 'ne... pas / plus',      cat: 'negation', recherche: 'non',            picto: 5526 },
            { label: 'colorier',              cat: 'verbe',    recherche: 'colorier',       picto: 2348 },
            { label: 'encore',                cat: 'divers',   recherche: 'encore',         picto: 37163 },
            { label: 'le dessin',             cat: 'nom',      recherche: 'dessin',         picto: 11238 },
            { label: 'où',                    cat: 'question', recherche: 'où',             picto: 11603 },
            { label: 'vouloir',               cat: 'verbe',    recherche: 'vouloir',        picto: 5441 },
            { label: 'dessiner',              cat: 'verbe',    recherche: 'dessiner',       picto: 8088 },
            { label: 'fini',                  cat: 'divers',   recherche: 'fin',            picto: 5358 },
            { label: 'les crayons',           cat: 'nom',      recherche: 'crayons de couleur', picto: 16855 },
            { label: 'Je, moi, mon, le mien', cat: 'pronom',   recherche: 'je',             picto: 6632 },
            { label: 'montrer',               cat: 'verbe',    recherche: 'montrer',        picto: 16823 },
            { label: 'choisir',               cat: 'verbe',    recherche: 'choisir',        picto: 30510 },
            { label: 'une autre couleur (voir liste)', cat: 'divers', recherche: 'couleurs', picto: 7075 },
            { label: 'les feutres',           cat: 'nom',      recherche: 'marqueur',       picto: 36721 },
            { label: 'tu, toi, ton, le tien, vous', cat: 'pronom', recherche: 'tu',         picto: 6625 },
            { label: 'aider',                 cat: 'verbe',    recherche: 'aider',          picto: 32648 },
            { label: 'ranger',                cat: 'verbe',    recherche: 'ranger',         picto: 6908 },
            { label: 'c’est beau',            cat: 'social',   recherche: 'joli',           picto: 11194 },
            { label: 'J’aime ça',             cat: 'social',   recherche: 'aimer',          picto: 37826 }
          ]
        }
      ]
    },

    week: {
      nom: 'Planning de la semaine',
      usage: 'Une colonne par jour, avec son code couleur, du lundi au vendredi.',
      exemple: 'Ce qu’on fait le matin et l’après-midi, affiché dans la chambre.',
      schema: SCHEMAS.week,
      propositions: [
        {
          id: 'semaine',
          nom: 'Semaine type',
          detail: '5 jours, matin et après-midi',
          reglages: function () {
            Store.setWeek({ dayCount: 5, rowsMorning: 1, rowsAfternoon: 2 });
            Store.patch({
              title: 'Ma semaine', subtitle: '',
              format: 'A4', paper: 'landscape', showMeal: true, uppercase: true
            });
          },
          contenu: [
            { label: 'école' }, { label: 'piscine' },  { label: 'musique' },
            { label: 'école' }, { label: 'atelier' },  { label: 'jeu' },
            { label: 'maison' }, { label: 'jeu' },     { label: 'dehors' },
            { label: 'école' }, { label: 'atelier' },  { label: 'livre' },
            { label: 'école' }, { label: 'cuisine' },  { label: 'musique' }
          ]
        }
      ]
    },

    month: {
      nom: 'Calendrier du mois',
      usage: 'Un mois sur une page, un pictogramme par jour.',
      exemple: 'Repérer la piscine du jeudi, un anniversaire, les vacances.',
      schema: SCHEMAS.month,
      propositions: [
        {
          id: 'reperes',
          nom: 'Les repères du mois',
          detail: 'quelques jours marqués, le reste libre',
          reglages: function () {
            Store.patch({ format: 'A4', paper: 'portrait', uppercase: true });
          },
          /* Quelques jours seulement : un calendrier rempli partout ne se lit
             plus. Les jours sont choisis pour tomber sur des jours de semaine
             différents — espacés de sept, ils s'aligneraient tous dans la même
             colonne et l'exemple aurait l'air cassé. */
          contenu: [
            { i: 2,  label: 'piscine' },
            { i: 7,  label: 'musique' },
            { i: 12, label: 'anniversaire' },
            { i: 18, label: 'dehors' },
            { i: 24, label: 'jeu' }
          ]
        }
      ]
    }
  };

  /* Les cartes de l'écran d'accueil : un support par carte. `choix` dit
     combien d'exemples ce support propose, pour que l'appel sache s'il doit
     ouvrir directement ou faire choisir. */
  function liste() {
    return Object.keys(EXEMPLES).map(function (id) {
      var e = EXEMPLES[id];
      return {
        id: id, nom: e.nom, usage: e.usage, exemple: e.exemple,
        schema: e.schema, choix: e.propositions.length
      };
    });
  }

  /* La liste est rendue dans l'ordre alphabétique : passé une demi-douzaine
     d'exemples, c'est le seul ordre où l'on retrouve un titre sans le
     chercher. `localeCompare` en français range les accents et l'apostrophe
     comme un dictionnaire, ce qu'un tri brut ne ferait pas. */
  function propositions(kind) {
    var e = EXEMPLES[kind];
    if (!e) return [];
    return e.propositions.map(function (p) {
      return { id: p.id, nom: p.nom, detail: p.detail };
    }).sort(function (a, b) {
      return a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' });
    });
  }

  /* Met le support en place et renvoie, case par case, le mot à chercher
     chez ARASAAC. Le téléchargement des pictogrammes se fait ensuite, pour
     que l'appel puisse en montrer l'avancement.
     Sans `idProposition`, on prend le premier exemple du support. */
  function preparer(kind, idProposition) {
    var ex = EXEMPLES[kind];
    if (!ex) return null;

    var prop = null;
    for (var p = 0; p < ex.propositions.length && !prop; p++) {
      if (!idProposition || ex.propositions[p].id === idProposition) prop = ex.propositions[p];
    }
    if (!prop) return null;

    // Un exemple remplace le support après confirmation. Ne jamais reprendre
    // sa photo d'en-tête, ses horaires ou ses légendes, même à type égal.
    var preferences = Store.get();
    Store.reset(kind);
    Store.patch({ font: preferences.font, nocolor: preferences.nocolor });
    prop.reglages();

    var steps = Store.get().steps;
    var termes = new Array(steps.length);
    for (var k = 0; k < termes.length; k++) termes[k] = '';

    if (!prop.contenu) {
      /* vocabulaire déjà posé par les réglages : on reprend les mots en place */
      for (var t = 0; t < steps.length; t++) termes[t] = steps[t].label || '';
      return termes;
    }

    /* On repart de cases vides : enchaîner deux exemples du même support ne
       doit pas laisser traîner les étapes du précédent. */
    for (var v = 0; v < steps.length; v++) {
      Store.patchStep(v, { label: '', pictoId: null, pictoKeyword: '', photo: null });
    }

    prop.contenu.forEach(function (c, rang) {
      var i = (typeof c.i === 'number') ? c.i : rang;
      if (i >= steps.length) return;
      Store.patchStep(i, { label: c.label, pictoId: null, pictoKeyword: '', photo: null });
      /* Couleur de la case d'un TLA : elle vient de la fonction du mot
         (pronom, verbe, question…), pas de l'agencement proposé d'office. */
      if (c.cat) Store.setCategory(i, c.cat);
      /* `picto` l'emporte sur la recherche : voir le commentaire en tête. */
      termes[i] = c.picto
        ? { mot: c.recherche || c.label, picto: c.picto }
        : (c.recherche || c.label);
    });
    return termes;
  }

  global.Exemples = {
    liste: liste,
    propositions: propositions,
    preparer: preparer
  };
})(window);
