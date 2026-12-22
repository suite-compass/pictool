# Pictool — supports visuels

Application web locale pour fabriquer des supports visuels de communication
(CAA) : recherche de pictogrammes ARASAAC par mot, grille modifiable, ajout
de photos et de texte, export PDF en A4 ou A3.

L’accueil propose cinq types de supports.

- **Séquentiel** — une tâche décomposée en étapes numérotées.
- **Cartes** — une planche de cartes carrées à découper.
- **TLA** — un tableau de langage assisté, à code couleur.
- **Planning** — une semaine, une colonne par jour avec son code couleur.
- **Calendrier** — un mois imprimable, un pictogramme par jour.

---

## Ouvrir l'application

**Double-cliquez sur `index.html`.** C'est tout : aucune installation, aucun
compte, aucun serveur. L'application s'ouvre dans votre navigateur.

Une connexion Internet permet de chercher et de charger les pictogrammes
ARASAAC. Sans connexion, vous pouvez travailler avec vos textes et vos
photos. Si une image manque au moment de créer le PDF, Pictool vous propose
de revenir à la planche ou de poursuivre l’export.

---

## Commencer ou reprendre un support

À la première ouverture, choisissez un des cinq supports. **Commencer**
ouvre une planche vierge. **Voir un exemple** propose un modèle à modifier.
Vous pouvez aussi utiliser **Ouvrir** pour reprendre un fichier Pictool.

Le **logo Pictool** et **Nouveau** ramènent au choix des supports depuis
n’importe quel onglet. Votre travail reste disponible dans **Revenir à mon
support**. Si vous choisissez une nouvelle planche alors que le support en
cours contient du texte ou des images, Pictool propose d’en garder une
copie avant le remplacement. Vous pouvez encore annuler.

| Support | Exemple fourni |
|---|---|
| Séquentiel | huit au choix : les mains, les dents, les toilettes, la douche, s'habiller, le pyjama, mettre la table, une journée |
| Cartes | neuf au choix : une activité répétée quatre fois, et huit listes de vocabulaire — aliments, boissons, couleurs, vêtements, ingrédients, émotions, jouets, parties du corps |
| TLA | neuf au choix : le tableau de base, l'interaction générale, le bain, le ballon, le repas, le parc, le trajet en voiture, la cuisine, le coloriage |
| Planning | une semaine type, matin et après-midi |
| Calendrier | un mois avec quelques repères |

Quand un support propose plusieurs exemples, le bouton s'appelle
« Voir un exemple… » et ouvre d'abord la liste des propositions, classée
par ordre alphabétique.

Charger un exemple par-dessus un support en cours demande confirmation.

## Remplir la planche

Sélectionnez une case, puis cherchez un mot dans **Pictogrammes**. La croix
efface la recherche. ARASAAC reçoit le mot saisi. Évitez les noms et adresses.

Le repère indique la destination du prochain dessin, par exemple **Étape 3
sur 6** ou **Mardi matin**. Sur téléphone, touchez une vignette de la
mini-planche pour changer de destination sans quitter la recherche.

Une coche indique le dernier dessin choisi. Vous pouvez le réutiliser.
Pictool passe à la prochaine case sans image lorsqu’il en reste une après
la sélection. Pour des cartes identiques, une seule vignette commande
toutes les copies. Les légendes longues passent sur plusieurs lignes dans
les résultats.

## Retrouver les réglages

La première rubrique porte le nom du support et s’ouvre automatiquement
à sa création. Les autres se déplient avec leur flèche, comme dans
Com’On et Time’On.

- **Mise en page** regroupe le format A4 ou A3, le sens du papier et les cadres.
- **Texte et couleurs** réunit la police, la taille, les majuscules, la couleur du titre
  et, sur un planning ou un calendrier, celle des jours.
- **Changer de support** permet de passer à un autre type depuis l’éditeur.
- **À propos de Pictool** affiche les crédits à l’écran uniquement.

## Fabriquer un séquentiel

1. **Titre** : saisissez-le en haut (ex. « Se laver les mains »), avec si besoin
   une consigne en sous-titre.
2. **Nombre d'étapes et orientation** se trouvent dans **Réglages → Séquentiel**. L'orientation
   *horizontale* bascule le papier en paysage, la *verticale* en portrait ; vous
   pouvez ensuite changer le sens du papier librement.
3. **Remplir une étape** : cliquez l'étape pour la sélectionner, tapez un mot
   dans **Pictogrammes**, puis cliquez sur un dessin. La prochaine étape sans
   image est sélectionnée si elle existe. Vous pouvez aussi glisser un pictogramme
   directement sur une étape.
4. **Texte** : écrivez directement dans l'étape. Le mot-clé ARASAAC est
   pré-rempli, il reste modifiable.
5. **Photo** : bouton appareil photo sur l'étape. Utile pour photographier le
   matériel ou les lieux réels de l'établissement.
6. **Réordonner** : poignée de glissement sur l'étape, flèches ← → sur écran
   tactile, ou `Alt` + flèches au clavier.
7. **Exporter en PDF** : bouton en haut à droite. Le fichier est enregistré dans
   vos téléchargements.

### Réglages utiles

| Réglage | À quoi ça sert |
|---|---|
| Colonnes | « Automatique » équilibre les lignes ; forcez une valeur pour obtenir une vraie bande séquentielle sur une seule ligne. |
| Position du texte | *Dessous* pour une bande horizontale, *Texte à gauche* pour une séquence verticale affichée au mur (l'image est alors à droite, dans son propre cadre). |
| Taille du texte | S à XL, selon le niveau de lecture. |
| Couleur du titre | Une teinte de la palette derrière le titre, sur les cinq types de support. Sert à repérer un support d'un coup d'œil sur un mur ; à vous d'en décider le sens. |
| Texte en majuscules | Quand les capitales se déchiffrent mieux que les minuscules. |
| Cadre autour des étapes / du titre | Les cadres noirs épais renforcent le contraste ; à décocher pour un rendu plus épuré. |
| Terminer par « C'est fini ! » | Encadré vert de fin de tâche, à décocher si la séquence s'enchaîne sur autre chose. |
| Version noir & blanc | Pictogrammes en contour, pour économiser l'encre ou faire colorier. |

### Conventions de rédaction

Les étapes se formulent à la **première personne du singulier** : « Je prends
une taie », « Je plie la taie en quatre ». Le champ de texte le rappelle en
affichant « Je… ».

Le contraste prime sur la couleur : cadres et flèches sont en noir épais, les
numéros en pastilles noires. Les couleurs Cognacq-Jay habillent l'application,
pas le support imprimé — ce qui compte sur la planche, c'est la lisibilité.

Le niveau de détail dépend de qui s'en sert : une même tâche peut mériter
4 étapes ici et 8 ailleurs. Dupliquez un support avec « Enregistrer » puis
ajustez.

---

### Ajouter une photo

Deux chemins, au choix :

- le **bouton appareil photo** sur la carte, ou « Photo » dans la barre sur
  téléphone — il ouvre l'appareil photo ou la galerie ;
- sur ordinateur, **glissez le fichier image directement sur une carte**.

Dans les deux cas la photo est **réduite à 1200 pixels** avant d'être stockée :
une photo de smartphone de 4032 × 3024 est ramenée à 1200 × 900, soit environ
25 Ko. Elle ne déborde jamais de sa case, et elle ne quitte jamais l'appareil.

Si vous lâchez un fichier **à côté** d'une carte, l'application vous le signale
au lieu de laisser le navigateur ouvrir l'image à la place du support.

## Fabriquer une planche de cartes à découper

1. Choisissez **Cartes à découper** sur l’accueil.
2. Réglez le nombre de **cartes par page** : « 4 grandes » donne des cartes de
   9,5 cm, le format des cartes déjà en service ; « 12 » couvre une
   demi-journée de planning ; « 16 » sert aux listes de vocabulaire.
3. Choisissez le **contenu** : « Le même picto » répète une seule carte sur
   toute la page (c'est l'usage le plus courant), « Toutes différentes » permet
   de remplir chaque carte séparément.
4. Cliquez la carte, cherchez un mot dans **Pictogrammes**, puis cliquez le pictogramme.
   En mode « Le même picto », les autres cartes se mettent à jour toutes seules.
5. **Exporter en PDF**, puis couper le long des cadres noirs.

Avec deux réglages — la grille et le contenu — une planche est prête en trois
clics. Les suivants servent à des usages plus précis.

### Le bandeau sous le pictogramme

Le bandeau prend l'une des dix couleurs de la palette, ou aucune. **C'est vous
qui décidez de ce que chaque couleur veut dire** : l'application ne propose que
les teintes. Sans bandeau, le pictogramme occupe toute la carte.

À titre d'exemple, le code en usage à l'IME où Pictool a été écrit :

| Couleur | Usage sur place |
|---|---|
| Rouge | Activité (atelier, piscine, sortie). |
| Gris | Vie quotidienne (repas, toilette, transport). |
| Vert | Un prénom, pour une planche de 4 photos identiques. |

Rien n'oblige à le reprendre : sept autres couleurs attendent le code qui vous
convient.

Le libellé s'écrit dans le bandeau, en capitales. Avec un bandeau, le
pictogramme perd un peu de place : la carte reste carrée, et le bandeau est
pris à l'intérieur.

### Pour un planning journalier

Le dépliant « Pour un planning journalier » ajoute, séparément, ce qui
distingue une carte de planning d'une simple vignette :

- **Numéroter les cartes** — numéro en pastille noire, en haut à gauche ;
- **Heure sur chaque carte** — à saisir carte par carte (« 9h30 ») ;
- **Pastille du jour** — « LU », « MA »… dans la couleur du jour, en haut à
  droite.

Avec « Toutes différentes », 12 cartes et un bandeau rouge, on reconstitue une
demi-journée complète : les cartes se collent ensuite sur la bande verticale au
mur, et descendent dans « fini » une fois l'activité terminée.

### Les cartes sont carrées

Quelle que soit la grille ou le format de papier, les cartes sont carrées :
leur côté est le plus petit des deux espaces disponibles, en largeur et en
hauteur. Il reste donc parfois du blanc sur les côtés de la planche — c'est
voulu : des cartes carrées restent interchangeables d'une planche à l'autre,
et les pictogrammes ARASAAC sont eux-mêmes carrés.

Les cartes débordent légèrement des marges des autres supports (8 mm au lieu
de 12) pour atteindre exactement 9,5 cm en 2 × 2 sur A4.

## Fabriquer un TLA (tableau de langage assisté)

Un TLA est un tableau de mots du quotidien : on y compose une phrase en
pointant les cases, de gauche à droite. C'est le support le plus cadré de
l'application — l'agencement et les couleurs sont proposés d'office, pour
qu'une personne non formée à la CAA obtienne un tableau juste.

1. Choisissez **Tableau de langage** sur l’accueil.
2. Cliquez **« Proposer un tableau de base »**. En une trentaine de secondes,
   toutes les cases sont remplies avec le vocabulaire du quotidien et leurs
   pictogrammes. **Commencez toujours par là**, puis ajustez.
3. Réglez le nombre de **colonnes** et de **lignes** : 3 × 2 pour débuter,
   6 × 4 pour un usage courant, 8 × 6 pour un vocabulaire large.
4. Pour changer un mot : touchez la case, cherchez le mot dans **Pictogrammes**, cliquez le
   pictogramme.

### Le code couleur

Les couleurs suivent la **clé de Fitzgerald**, la convention que suivent
TD Snap et ARASAAC. Les repères appris dans TD Snap valent donc ici aussi :

| Couleur | Catégorie | Exemples |
|---|---|---|
| Jaune | Pronoms | je, tu, elle |
| Vert | Verbes | vouloir, aller, manger |
| Bleu | Descriptifs | content, grand |
| Orange | Noms | maman, eau |
| Rose | Mots sociaux | oui, bonjour |
| Violet | Questions | où, quoi |
| Rouge | Négation | non, arrête |
| Gris | Divers | encore, ici |

Les colonnes vont du pronom au nom, dans l'ordre de construction d'une
phrase ; la dernière ligne porte les mots outils, communs à toutes les
phrases.

**Pour changer la couleur d'une case** : touchez la case, puis sa catégorie
dans « Couleur de la case sélectionnée ».

> Tobii ne publie pas les valeurs exactes des couleurs de TD Snap (ses
> tableaux sont des images). Ce sont donc les teintes de la convention, choisies
> assez soutenues pour rester lisibles à l'impression. Comparez avec votre
> TD Snap : si une catégorie diffère, elle se corrige en une ligne dans
> `js/layout.js`.

### Quand un pictogramme ne correspond pas

La recherche ARASAAC tombe parfois à côté, surtout sur les mots courts et les
homographes : « on » renvoyait l'interrupteur anglais *ON*, « aussi »
renvoyait « pendant ». Trois garde-fous sont en place :

1. **Le pictogramme dont le mot-clé correspond vraiment est préféré**, au lieu
   du premier résultat venu.
2. **Quelques mots sont redirigés** vers un terme équivalent : « on » cherche
   « nous », dont le pictogramme — un groupe de personnes — convient très bien
   au pronom. Ces redirections sont dans `TLA_SEARCH`, au début de
   `js/layout.js`, et s'ajoutent en une ligne.
3. **Les cases douteuses sont nommées** après le remplissage : un message liste
   les mots dont le pictogramme porte un autre libellé. Mieux vaut les
   vérifier que laisser un contresens sur une planche imprimée.

Sur 68 mots du vocabulaire de base, 64 obtiennent une correspondance exacte.

S'il manque vraiment un pictogramme, ou si celui d'ARASAAC ne convient pas,
deux solutions : chercher un synonyme (« content » plutôt que
« heureux »), ou utiliser le **bouton photo** de la case pour mettre votre
propre image. C'est souvent le meilleur choix pour les mots abstraits et pour
ce qui est propre à l'établissement.

Quand vous remplacez le pictogramme d'une case, **le mot suit** s'il venait du
pictogramme précédent. Un texte que vous avez écrit vous-même — une phrase de
séquentiel, ou un mot volontairement différent du pictogramme comme « on » sur
un pictogramme nommé « nous » — n'est jamais écrasé.

### Si des pictogrammes n'apparaissent pas

ARASAAC limite le nombre d'images qu'une même adresse Internet peut
télécharger en peu de temps, et se montre plus strict avec les **VPN** et les
réseaux d'établissement, dont l'adresse est partagée entre beaucoup
d'utilisateurs. Un remplissage automatique peut donc laisser quelques cases
sans image là où tout fonctionnait la veille.

Ce n'est pas une panne de l'application :

- la case garde son mot et affiche l'invite « Pictogramme ou photo » plutôt
  qu'une image cassée ;
- les mots concernés sont **nommés dans le message** affiché en fin de
  remplissage ;
- il suffit de rappuyer sur « Proposer un tableau de base » un peu plus tard,
  ou de compléter les cases une par une.

Si le problème persiste sur les mêmes mots, c'est que le fichier manque
réellement chez ARASAAC : mettez alors votre propre photo sur la case.

### Deux réglages à connaître

- **Bande de phrase en haut** : l'espace où se posent, ou se pointent, les mots
  que l'on assemble. À garder dans presque tous les cas.
- **Rappel des couleurs en bas** : la légende, utile à l'adulte qui
  accompagne. À décocher pour gagner de la place sur un petit tableau.

### Ce qui ne bouge pas

Dans un TLA, **la position d'un mot ne doit jamais changer** : elle se
mémorise, comme on mémorise les touches d'un clavier. Les boutons de
déplacement sont donc volontairement désactivés pour ce support.

En revanche, changer le nombre de colonnes **réorganise les couleurs** : la
répartition dépend de la largeur du tableau. Le contenu des cases, lui, est
conservé.

## Fabriquer un planning de la semaine

1. Choisissez **Planning de la semaine** sur l’accueil.
2. Mettez un prénom en titre, et ajoutez une **photo** avec
   « Ajouter une photo… » : elle s'affiche à côté du titre.
3. Réglez les **jours affichés** (lundi–vendredi, +samedi, ou 7 jours), puis le
   **nombre d'activités** de chaque demi-journée : deux le lundi matin, trois
   le mardi matin, une seule le mercredi… La ligne **Tous** règle la semaine
   entière d'un coup. **0** laisse la demi-journée libre.
4. La **ligne « repas »** sépare matin et après-midi ; décochez-la si elle ne
   sert pas.
5. Remplissez chaque carte comme pour un séquentiel : cliquez la carte, puis le
   pictogramme.

Les demi-journées ont la même hauteur toute la semaine, et la ligne « repas »
reste droite. Une activité seule prend donc toute la place de sa demi-journée.
À l'inverse, plus une demi-journée est remplie, plus les cartes rapetissent : à
partir de cinq activités dans la même journée, préférez une feuille **A3**.

### La couleur des jours

Au départ : lundi bleu, mardi rouge, mercredi jaune, jeudi violet, vendredi
vert, samedi orange, dimanche rose. Pour reprendre votre propre code, ouvrez
**Texte et couleurs → Couleur des jours**, touchez un jour, puis sa couleur.
**Couleurs de départ** annule tout.

Le réglage vaut pour le planning, les noms de jours du calendrier et la pastille
du jour des cartes à découper. Ce navigateur s'en souvient pour vos prochains
supports ; un support déjà enregistré garde les siennes.

Les cartes restent blanches à cadre noir pour que le pictogramme reste bien
lisible.

Changer de type conserve le titre, le format et la taille du texte, mais
remplace le contenu : enregistrez avant de basculer si besoin.

## Fabriquer un calendrier du mois

1. Choisissez **Calendrier du mois** sur l’accueil.
2. Réglez le **mois** et l'**année** : le titre (« Novembre 2026 ») se met à
   jour tout seul, et la grille s'adapte au nombre de jours.
3. Ajoutez une **photo** si besoin : elle se place en haut à gauche.
4. Cliquez une case, puis un pictogramme. L'étiquette se pré-remplit.

Les cases avant le 1er et après le dernier jour restent grisées. Les noms de
jours reprennent le code couleur du planning.

Un seul pictogramme par jour pour l'instant : les journées à deux repères
(« IME » + « réunion » par exemple) restent à faire.

## Changer la police d'écriture

Le réglage **Police d'écriture**, dans **Texte et couleurs**, propose deux
choix. Il s'applique au support entier, écran et PDF.

**Arial** (par défaut) — le choix neutre. Il ne coûte rien au fichier :
Helvetica, sa jumelle métrique, fait partie des quatorze polices intégrées au
format PDF, et n'a donc pas besoin d'y être embarquée.

**Luciole** — une police **conçue pour les personnes déficientes visuelles**,
née de deux ans de collaboration entre le Centre Technique Régional pour la
Déficience Visuelle et le studio typographies.fr. Lettres plus ouvertes,
formes mieux différenciées, empattements supprimés là où ils gênent. Pour qui
déchiffre encore, le gain est réel.

Elle alourdit le PDF d'environ **25 Ko** : la bibliothèque n'y place que les
caractères réellement utilisés. Et son fichier n'est téléchargé par
l'application que si vous la choisissez — un support en Arial ne paie rien.

Luciole étant plus large qu'Arial, le texte y est automatiquement réduit d'un
cran pour tenir dans les cases : c'est normal, la mise en page reste juste.

> Luciole © Laurent Bourcellier & Jonathan Perez, 2019.
> Licence Creative Commons Attribution 4.0 (CC BY 4.0) — <https://luciole-vision.com>

Il n'y a **pas d'italique** : sur un support destiné à un lecteur en
difficulté, les lettres penchées dégradent la lisibilité. Tout est en gras,
comme avant.

## Enregistrer et rouvrir un support

| Besoin | Commande |
|---|---|
| Retrouver le support en cours sur cet appareil | La sauvegarde automatique conserve le dernier support dans le même navigateur à la même adresse, si le stockage est disponible. |
| Conserver une version modifiable | **Enregistrer** ou **Ctrl + S** télécharge une copie au format `.pictool.json`. Sur téléphone, ouvrez **Fichier**. |
| Reprendre une copie | **Ouvrir** recharge le fichier Pictool, y compris les photos. |
| Imprimer | **Exporter en PDF** crée le document imprimable. Conservez aussi la copie modifiable pour vos prochaines corrections. |

Si la sauvegarde automatique échoue, un avertissement reste visible jusqu’à
la prochaine sauvegarde réussie. **Téléchargez une copie modifiable avant
de fermer la page.** Vérifiez sa présence dans vos téléchargements.

Les photos sont incluses dans les copies et dans les PDF qui les affichent.
Tenez-en compte avant de partager un fichier.

---

### Navigateurs anciens

La planche est dimensionnée en millimètres réels à l'aide des **requêtes de
conteneur**, une fonction des navigateurs apparue en 2022. Sur un navigateur
plus ancien — cela arrive sur les postes d'établissement, dont les mises à
jour sont parfois figées — l'application recalcule elle-même l'échelle, et le
support reste correct.

Si vous constatez malgré tout une planche déformée, la première chose à faire
est de mettre le navigateur à jour.

## Thème clair ou sombre

Le bouton ☀ / ☾ de la barre du haut bascule entre les deux. **Par défaut,
l'application suit le réglage de votre téléphone ou de votre ordinateur** ;
dès que vous touchez au bouton, votre choix l'emporte et il est retenu pour
les fois suivantes.

**La planche ne change jamais.** Elle représente une feuille de papier : fond
blanc, texte noir, dans les deux thèmes. Le PDF produit est strictement
identique — vérifié à l'octet près. Seule l'interface autour s'assombrit.

Pictool partage son habillage avec **Com'On**, l'application de communication
par images : mêmes gris, même bouton de thème, même comportement. Chacune
garde sa couleur et son logo, pour qu'on les distingue d'un coup d'œil dans la
barre d'onglets — **orange pour Pictool**, vert pour Com'On, comme leurs
icônes.

Les boutons orange portent un **texte foncé** et non blanc : du blanc sur cet
orange ne serait lisible qu'à 2,5:1, loin du minimum de 4,5:1. En foncé on
atteint 6,5:1.

## Sur téléphone et tablette

Sur petit écran, **Fichier** donne accès à **Nouveau**, **Ouvrir** et
**Enregistrer une copie modifiable**. Le bouton **PDF** reste directement
accessible. Dépliez **Titre et consigne** pour saisir le titre et le sous-titre.
Une fois le volet refermé, touchez le titre pour le modifier.

Les onglets **Pictogrammes**, **Planche** et **Réglages** remplacent les
panneaux latéraux de l’ordinateur. Au-dessus de la feuille, la barre tactile
permet de modifier le texte et d’ajouter une photo. Les commandes dépendent
du support.

- **Vider** retire le contenu de la case en gardant sa place.
- **Supprimer** retire une étape du séquentiel et réduit leur nombre.
- Les flèches déplacent la carte quand le support le permet.

Le zoom concerne uniquement l’écran. Au-delà de 100 %, faites défiler la
feuille pour atteindre les deux bords. Un nouveau support s’ouvre à 100 %.
Le zoom ne change ni les dimensions d’impression ni les couleurs de la feuille.

**À propos de Pictool** se trouve en bas des **Réglages**. Comme dans
Time'On et Com'On, la flèche ouvre et referme le volet. Le texte entre dans
la zone visible à l'ouverture. L'information sur les photos reste visible
au-dessus du volet, même quand il est fermé.

**Les appuis rapides ne zooment plus.** iOS interprète deux appuis rapprochés
comme un double-tap et zoome la page. Sur des commandes qu'on actionne en
rafale — ajouter des étapes, régler une grille, enchaîner les cases — l'écran
partait au zoom à la moindre hésitation. Ce geste est désormais neutralisé sur
les boutons, les champs et les cartes — **et sur le fond de la page**, ce qui
restait à faire : une tape qui rate la cible de trois pixels tombe entre deux
boutons, et elle comptait quand même pour un double-tape. **Le zoom à deux
doigts reste disponible** : seul le double-tap est supprimé.

**Et les champs des panneaux sont à seize pixels au doigt.** Même cause que
l'étiquette d'une case : sous seize pixels, iOS zoome d'office sur le champ
touché. Le corps de texte de Pictool est à quatorze, ce qui convient à une
fenêtre d'ordinateur et condamnait tous ses champs sur un téléphone. La règle
ne vaut que sur écran tactile ; la mise en page de bureau n'y perd rien.

**Le texte s'écrit dans la barre, pas dans la case.** À l'échelle du papier,
l'étiquette d'une case fait 6 px sur un téléphone. La toucher déclenchait le
zoom automatique du navigateur — un comportement d'iOS, qui agrandit d'office
tout champ de moins de 16 px, et que l'on retrouve donc dans Safari comme dans
Chrome ou Brave sur iPhone, tous bâtis sur le même moteur. La barre d'actions
porte maintenant un champ de saisie à taille normale : touchez une case, puis
écrivez son mot dans la barre. Écrire une phrase y est aussi nettement plus
confortable.

Le repère de sélection est tracé **à l'intérieur** du cadre, pour ne jamais
mordre sur la carte voisine — dans le calendrier, les cases ne sont espacées
que de 1,2 mm.

Le bouton photo ouvre directement l'appareil photo ou la galerie : on peut
photographier une étape sur place et l'intégrer au support dans la foulée.

---

## Mettre l'application en ligne

Le dossier est un site statique : aucun serveur ni base de données n'est
nécessaire, l'hébergement est gratuit.

**Le plus simple — Netlify Drop :** allez sur <https://app.netlify.com/drop> et
glissez-y le dossier. Vous obtenez une adresse publique en quelques secondes.
Créez le compte gratuit qu'on vous propose ensuite : sans compte, l'adresse est
provisoire. Pour mettre à jour le site, on reglisse le dossier.

**Pour une adresse durable — GitHub Pages :** un peu plus long la première
fois, mais l'historique des versions est conservé et les mises à jour se font
en une commande. Dans le dossier `Pictool` :

```bash
git init -b main
git add .
git commit -m "Pictool : premiere version publique"
```

Créez ensuite un dépôt vide sur <https://github.com/new> (public, sans README),
puis :

```bash
git remote add origin https://github.com/VOTRE-COMPTE/pictool.git
git push -u origin main
```

Enfin, dans le dépôt : *Settings → Pages → Source : Deploy from a branch →
main / (root)*. L'adresse `https://votre-compte.github.io/pictool/` est en
ligne au bout d'une minute. Les mises à jour suivantes :
`git add . && git commit -m "..." && git push`.

Le dossier contient un fichier vide nommé `.nojekyll` : il demande à GitHub
Pages de publier les fichiers tels quels. Ne le supprimez pas.

**Avant chaque mise en ligne, incrémentez le numéro de version** dans
`index.html` : il apparaît sur la feuille de style et sur chaque script, sous
la forme `?v=2`, et doit porter partout le même numéro. Sans cela, un
navigateur qui connaît déjà le site peut servir l'ancienne version pendant une
dizaine de minutes, et le site paraît ne pas s'être mis à jour.

### Ce qu'il vaut mieux ne pas publier

Le `.gitignore` écarte les outils de test locaux, les réglages des éditeurs,
les dossiers `.claude/` et `.codex/` ainsi que les notes de travail internes.
Il exclut aussi le dossier `photos/`, les PDF, les supports `.pictool.json`
et leurs copies numérotées, qui peuvent contenir des photos et des prénoms.

Gardez les supports personnels en dehors du dépôt. Avant de publier, vérifiez
la liste des fichiers avec `git status`. Les règles du `.gitignore` ne retirent
pas les fichiers que Git suit déjà.

### Deux précautions

- **HTTPS obligatoire** (c'est le cas chez Netlify comme chez GitHub Pages) :
  sans lui, le bouton photo n'ouvre pas l'appareil photo des téléphones.
- **Ne pas publier le logo ni le nom de la Fondation** sans accord : en ligne,
  l'outil n'engage que son auteur. Les couleurs de la charte habillent
  l'interface, c'est tout.

### Ce qui reste privé

Les photos que vous ajoutez **restent sur votre appareil**, y compris
quand l'application est en ligne : elles sont converties et stockées dans votre
navigateur, et incluses uniquement dans le PDF et le fichier `.pictool.json` que
vous produisez vous-même. La recherche et le téléchargement des pictogrammes
utilisent ARASAAC.

C'est un point important pour des supports concernant des mineurs accompagnés.

---

## Licence des pictogrammes

Les pictogrammes proviennent d'[ARASAAC](https://arasaac.org), sous licence
**Creative Commons BY-NC-SA**. La mention obligatoire est imprimée
automatiquement en pied de chaque page et ne peut pas être retirée :

> Les symboles pictographiques utilisés sont la propriété du Gouvernement
> d'Aragon et ont été créés par Sergio Palao pour ARASAAC
> (https://arasaac.org) qui les distribue sous licence Creative Commons
> (BY-NC-SA).

Conséquences pratiques : usage **non commercial** uniquement (éducatif,
thérapeutique, accessibilité), et tout support dérivé doit être partagé sous la
même licence. Pour la signalétique d'un bâtiment, ARASAAC demande en plus
d'afficher son logo.

Cette licence porte sur les **pictogrammes**, pas sur l'application : Pictool ne
contient aucun pictogramme, il les télécharge au moment de la recherche. Le
code peut donc être partagé sous la licence que vous voulez.

## Crédits

Le volet **À propos de Pictool** réunit à l'écran la présentation, la mention
ARASAAC et les crédits.

> **Pictool** — application libre d'accès, pour les professionnels comme pour
> les familles, pour fabriquer les supports visuels du quotidien.
>
> Conçu par Julien, éducateur spécialisé — développé avec l'assistance de
> Claude (Anthropic) et de ChatGPT (OpenAI).

Volontairement : un prénom et une fonction, sans adresse de contact et sans
mention d'établissement. En ligne, l'outil n'engage que son auteur, pas la
Fondation. Le **nom complet** ne figure qu'à un seul endroit, le fichier
`LICENSE`, où il identifie le titulaire du copyright.

Les supports imprimés, eux, ne portent **que** la mention ARASAAC : c'est la
seule qui soit obligatoire, et une planche doit rester lisible.

## Licence de la police Luciole

La police **Luciole**, proposée en option, est l'œuvre de **Laurent Bourcellier
et Jonathan Perez** (2019), sous licence **Creative Commons Attribution 4.0
International (CC BY 4.0)**. Elle autorise explicitement l'usage, y compris
commercial, et la redistribution gratuite, à condition d'en citer les auteurs.

La mention figure à trois endroits : sous le réglage de police dans
l'application, dans ce README, et en tête de `lib/luciole.js`, qui contient le
fichier de police. Ces mentions doivent être conservées.

Site officiel : <https://luciole-vision.com>

## Licence du code

Pictool est publié sous licence **MIT** (fichier `LICENSE`) : n'importe quel
établissement peut l'utiliser, l'installer sur son propre hébergement, le
modifier et le redistribuer, sans rien demander ni rien devoir. En contrepartie
l'outil est fourni **sans garantie** — c'est ce que dit le texte en majuscules
de la licence, et c'est ce qui protège l'auteur.

Trois obligations seulement pour qui réutilise le code :

- conserver le fichier `LICENSE` et la mention de copyright ;
- conserver la mention de copyright de **jsPDF** (`lib/jspdf.umd.min.js`), la
  bibliothèque PDF embarquée, elle aussi sous licence MIT ;
- conserver la mention de copyright de la police **Luciole**
  (`lib/luciole.js`), sous CC BY 4.0 — voir la section plus haut.

À savoir : la licence MIT autorise aussi un usage commercial. Pour le code ce
n'est pas gênant, mais les **pictogrammes** restent en CC BY-NC-SA : un produit
payant qui afficherait des pictogrammes ARASAAC serait en infraction avec leur
licence, pas avec celle-ci.

---

## Organisation des fichiers

```
index.html            interface
css/app.css           mise en forme ; la planche est dimensionnée en millimètres réels
js/layout.js          géométrie commune à l'aperçu et au PDF (source unique de vérité)
js/fonts.js           choix de la police, chargement de Luciole à la demande
js/exemples.js        un support déjà rempli pour chaque type, et l'écran d'accueil
js/arasaac.js         recherche ARASAAC et téléchargement des images
js/store.js           modèle du support, sauvegarde automatique, photos
js/editor.js          rendu et édition de la grille, commun à tous les types
js/type-cards.js      planche de cartes à découper
js/type-tla.js        tableau de langage assisté
js/type-week.js       planning hebdomadaire
js/type-month.js      calendrier mensuel
js/pdfexport.js       fabrication du PDF A4 / A3 (séquentiel, et aiguillage)
js/app.js             assemblage de l'interface
lib/jspdf.umd.min.js  bibliothèque PDF (embarquée, aucune dépendance réseau)
lib/luciole.js        police Luciole en base64 (CC BY 4.0), chargée à la demande
tools/serve.ps1       serveur local facultatif, pour tester comme en ligne
```

L'aperçu à l'écran et le PDF partagent la même géométrie (`js/layout.js`) et
sont tous deux calculés en millimètres : ce que vous voyez correspond à ce qui
sort de l'imprimante.

### Serveur local facultatif

```bash
powershell -ExecutionPolicy Bypass -File tools\serve.ps1
```

Puis ouvrez <http://localhost:8099/>. Utile pour tester dans les conditions
d'une mise en ligne, mais inutile au quotidien.

---

## Et ensuite

Le cahier des charges complet est dans `CLAUDE.md`, à la racine du dossier.
Voici ce qu'il reste à faire, dans l'ordre retenu.

Les cinq types de support couvrent l'essentiel du besoin. Ce qui reste n'est
que du confort, à prendre dans l'ordre qu'on voudra :

**1. Mention sous le libellé** des cartes (salle, plage horaire, « si
internat »), en italique dans le bandeau, comme sur les cartes existantes.

**2. Deux pictogrammes par jour** dans le calendrier, pour les journées à
double repère.

**3. Étapes de décision** dans le séquentiel : losange de question avec
sorties OUI (vert) et NON (rouge), et retour possible vers une étape
antérieure.

### Choix déjà arbitrés

- **ARASAAC uniquement.** Les pictogrammes PCS de Boardmaker sont
  propriétaires et exclus.
- **Pas de grands formats** (A2, A1, A0) dans cette version : un support tient
  sur une feuille A4 ou A3.
- **Cartes carrées**, quitte à perdre un peu de place sur la planche : les
  pictogrammes ARASAAC sont carrés et les cartes doivent rester
  interchangeables d'une planche à l'autre.
- **Pas de bande du jour** (bande murale « en cours » / « fini ») : elle se
  fabrique très bien sans logiciel. Abandonné le 27/11/2026.
- **Pas de cartes au format carte bancaire** : abandonné le 27/11/2026, c'était
  le seul support qui aurait imposé des cartes non carrées.
- **Pas de compteur de visites, pas d'analytics.** Écarté le 29/11/2026, pour
  deux raisons. D'abord la promesse de confidentialité : « seules les requêtes
  de recherche de pictogrammes sortent de l'appareil » est l'argument le plus
  solide de l'outil auprès d'un établissement, et le moindre script de mesure
  la rendrait fausse. Ensuite la fiabilité : les domaines d'analytics sont
  bloqués par les bloqueurs de traqueurs (VPN, Safari et Firefox par défaut,
  réseaux d'établissement) — sur un test de six services, quatre étaient déjà
  injoignables. Les chiffres obtenus auraient été un plancher d'ampleur
  inconnue.
- **Pas de bibliothèque interne.** Les supports s'enregistrent en fichiers
  `.pictool.json` à ranger à côté des PDF, dans vos propres dossiers : avec des
  photos et des prénoms, mieux vaut que rien ne s'accumule dans le navigateur.
- **Deux publics**, un seul outil : les réglages avancés restent masqués
  derrière les réglages simples, pour qu'une famille puisse s'en servir sans
  formation.
