# Journal des versions

## v3.6 — la direction artistique de la cour (monde 1) 🎨

La demande : la cour ressemble à des objets posés sur une plaque grise, pas à un vrai lieu ; refaire son rendu dans le
style « 3D douce et colorée » du jeu, sans toucher à la logique, aux niveaux, aux personnages ni au soleil. Les 8 points
de la demande sont faits dans cette phase (pas besoin d'une 2e).
- **1. Le sol** (`js/render/playground.js`) : un **bitume chaud**, gris beige rosé (`#BCAAA3`), qui prend la lumière du
  moment (orangé le soir, bleuté la nuit). Avant, 12 % de l'herbe restait mélangée au bitume : il tirait sur le vert.
  Des **taches de couleur** (2 tons), des **taches sombres**, des **fissures**, des **plaques d'égout**, des **feuilles
  mortes** sous les arbres (3 couleurs), des **jeux peints** au premier plan juste à côté du chemin (une échelle de
  cases, une rangée de ronds), les marelles et les terrains. Une **bordure** en béton nette entre le bitume et l'herbe.
  En qualité basse : ni fissures, ni feuilles, ni taches.
- **2. Les ombres** : **chaque objet a son ombre au sol** (arbres, buissons, bancs, jardinières, paniers, école, préau,
  buts, tables, plots, ballons). Le soleil est devant : elles **s'étirent vers la caméra**, plus longues quand il est bas
  (le soir) et plus pâles la nuit. Toutes les ombres d'une image en un seul dessin (elles ne s'additionnent pas où elles
  se croisent), avec un bord doux. Le **liseré doré** du soir sur le contour des objets, du côté du soleil
  (`js/render/decor.js`, pas en qualité basse). **L'occlusion ambiante est cuite** dans les images (les creux plus
  sombres, calculée sur la profondeur par `tools/make_decor.py`) : rien de plus à calculer pendant le jeu.
- **3. Un seul style** : les arbres, le buisson, le banc, le panier, l'école et les fleurs viennent maintenant des
  modèles du jeu (`godot/assets/models/cour.glb`, couleurs en aplats comme les personnages), rendus en 2 tons avec le
  contour noir. **L'école perd sa texture peinte** : elle a le même niveau de détail que le préau aux panneaux de
  couleur. La jardinière et la structure de jeux (Meshy) gardent leur forme ; leur texture est ramenée à quelques
  aplats. Le plot est fait par le script.
- **4. Les arbres et le placement** : **3 sortes** (rond, haut, buisson) et plusieurs vues de chacune (17 images en
  tout), taille variée (environ ±25 %), **en petits groupes irréguliers**, **jamais en miroir** d'un côté à l'autre (le
  plan le vérifie et décale ce qui tomberait en face). **Chaque arbre a sa base** : une grille en fonte ou un carré de
  terre (parfois fleuri) sur le bitume, de la terre dans l'herbe. Un **banc à l'ombre** de chaque groupe d'arbres ; le
  basket, les jeux, le jardin, le préau en coins. Près du chemin, seulement des objets bas (petits arbres de moins de
  3 m, buissons, bancs, jardinières), à 3,5 m au moins du milieu : **le centre reste lisible**. Derrière la bordure,
  l'herbe et ses groupes de grands arbres remplissent les côtés.
- **5. Le soleil reste dégagé** : rien ne touche son disque ni ses rayons, **avec une marge** (1,98 rayon du centre,
  les rayons vont jusqu'à 1,95). Un objet qui s'en approche s'efface avant (sur 0,35 rayon), son ombre aussi. En
  paysage, où le soleil prend plus de place, la cour s'écarte du chemin (×1,5 au plus). **Le préau** est plus bas que la
  caméra (2,3 à 2,9 m) : il ne monte jamais au-dessus de l'horizon. **L'école** est au tout début : en paysage, on la
  voit bien au départ ; sur un téléphone en hauteur, elle serait toujours dans la zone du soleil, donc elle n'y est pas.
- **6. L'horizon** : le grillage et sa rangée d'arbres identiques sont remplacés par **l'herbe** derrière la bordure,
  puis **3 plans de fond de plus en plus pâles** (des toits et des arbres, la ville avec ses immeubles et un clocher,
  les collines ; la nuit, des fenêtres allumées) et **une brume couleur du ciel** sur l'horizon. La brume du sol prend
  aussi la couleur du bas du ciel : au loin, **le sol se fond dans le ciel**. L'horizon est effacé en douceur autour du
  soleil.
- **7. La lumière** : le sol, les détails peints, les plans de fond et les images prennent la teinte orangée du coucher
  (un peu plus orangée qu'avant) et la teinte bleue de la nuit.
- **8. Les textes ne se chevauchent jamais** (`js/render/effects.js`, `js/render/hud.js`) : la bannière (« PIÈGE ! »…)
  garde sa place ; un texte qui monte (« PAS PIÉGÉ ! », « HÉ HÉ ! »…) et tomberait dessus va juste au-dessus ou juste
  en dessous, puis revient doucement à sa place quand elle se libère. Pareil entre deux textes qui montent.
- **Les crédits** : le menu pause du monde 1 dit maintenant « Jardinières et toboggan 3D : Meshy · licence CC BY 4.0 »
  (en 6 langues) ; le reste du décor est fait pour le jeu. README et `tools/make_decor.py` à jour. Pas de Meshy dans
  cette phase (aucun crédit dépensé).
- **La vitesse** : en qualité basse (au 1-7, mesurée en alternance avec la v3.5), une image se dessine en 5,1 à
  5,2 ms sur un téléphone en hauteur et 8,0 à 8,1 ms en paysage, comme la v3.5 (5,0 à 5,1 et 8,0 à 8,1) : bien plus de
  60 images/s. En qualité haute : +0,4 à +0,8 ms par image en hauteur, +0,8 à +1,2 ms en 844×390, +0,4 à +0,8 ms en
  1280×720. Pour y arriver : chaque sorte d'objet est une seule image réutilisée, et tous les détails d'une couleur au
  sol, ou toutes les ombres d'une tranche de distance, sont un seul dessin ; les ombres en aplats (un dégradé en 2
  passes coûtait 2 ms) ; l'herbe en 8 tranches ; l'horizon gardé d'une image à l'autre tant que rien ne change ; le
  liseré mis dans les copies éclairées des images (aucun dessin de plus) ; ces copies faites au plus 3 par image, et
  leurs petites copies à la demande : la 1re image d'un niveau du monde 1 prend environ 0,1 s, comme en v3.5 (0,2 s
  sans ça).
  La qualité automatique allège toujours sur les appareils lents (qualité basse : ni fissures, ni feuilles, ni taches,
  ni liseré).
- **Avant de rendre la main** (mesuré) :
  - **l'aperçu** avant / après, aux mêmes moments que l'ancien (il reste 120, 90 et 62 m sur le 1-3), en paysage et en
    hauteur : 3 images, refaites par `python3 tools/tests/apercu_cour.py <dossier de la v3.5>` (nouveau) ;
  - **la couleur moyenne du sol** (hors chemin, objets compris) : v3.5 gris-vert, (146, 163, 151) à (145, 169, 157) ;
    v3.6 chaude, (171, 153, 134) à 120 m, (178, 165, 157) à 90 m, (180, 167, 159) à 62 m sur un téléphone en hauteur,
    (175, 154, 134) à (173, 162, 152) en paysage ;
  - **une ombre sous chaque objet** : 0 objet sans ombre, aux 6 images (93 à 117 objets par image) ;
  - **rien sur le soleil** : 0 pixel changé dans sa zone (disque, rayons, marge) entre l'image avec et sans le décor, aux
    6 images ;
  - **la taille du build Poki** : ZIP 893,8 Ko → **945,0 Ko (+51,2 Ko, soit +0,05 Mo** sur les 2 Mo permis) ; au
    démarrage 1111,3 → 1197,4 Ko ; tout compris 2537,8 Ko, sous les 8 Mo. Les images 3D : `js/render/decor-data.js`,
    355 Ko, 17 objets en WebP, toutes de 512 px au plus sauf l'école (836 px) ;
  - **les tests** : `test_levels.py` **189/190** (le seul rouge est l'ancien « moins de 8 ms par image » au départ du
    1-7 : 8,5 à 10,9 ms, contre 7,8 à 8,0 ms pour la v3.5 mesurée en alternance le même jour ; rouge aussi pour la v3.4
    et la v3.5 sur cette machine), `test_poki.py` **203/203**, `compare_frames.py` contre la v3.5 : **94/94 états de
    partie identiques** (la logique n'a pas bougé), 0 différence non voulue (les images de la course infinie ne changent
    que par l'arbre 3D : sans les images 3D, elles sont identiques au pixel près), build Poki **TOUT EST OK**.
- Tests (`tools/tests/test_levels.py`) : **test 33** revu (17 objets et leurs tailles, 3 sortes d'arbres, aucun objet en
  miroir, le chemin dégagé, le crédit « Jardinières et toboggan 3D ») ; **test 34** revu (en paysage : l'école visible au
  départ et loin du soleil, le terrain, le préau, le soir le bitume orangé) ; **test 35** (nouveau) : aux 3 moments de
  l'aperçu, en hauteur et en paysage, la couleur moyenne du sol, une ombre sous chaque objet, rien sur le soleil,
  l'horizon et ses plans de fond, les 3 textes qui ne se chevauchent jamais, la vitesse en qualité basse.
  `compare_frames.py` : contre une version d'avant la v3.6, une image de la course infinie qui change est voulue si,
  sans les images 3D, elle redevient identique. Version des fichiers : `?v=3.6`.

## v3.5 — une vraie cour d'école (monde 1) 🏫

La demande : les décors du monde 1 sont mal placés (tous serrés autour de la piste, une grosse école derrière) ; créer
d'autres décors avec Meshy et tout réorganiser pour que ce soit vraiment beau.
Choix faits ensemble : **une vraie cour d'école** (une allée d'arbres, des bancs, un terrain peint au sol, un préau, un
grillage, un sol plus coloré), **l'école posée au sol, sur le côté**, et deux nouveaux modèles Meshy : **la jardinière
fleurie** et **la structure de jeux avec son toboggan**. Le préau et le grillage sont dessinés en code.
- **Le plan de la cour** (`js/render/playground.js`, réécrit) : avant, des objets semés au hasard tous les 3,2 m le long
  du chemin ; maintenant, une cour dessinée à la main, la même à chaque essai :
  - **l'allée** : un platane tous les 13,5 m de chaque côté du chemin, et entre eux des bancs et des jardinières ;
  - **à gauche** : l'école, une cible peinte au sol, des ronds de couleur, le coin des jeux (tapis de sol, toboggan) et
    le bac à sable, le préau, une table de ping-pong en béton ;
  - **à droite** : le terrain de basket peint au sol (bleu, raquettes orange, lignes blanches, cercles et lignes à
    3 points) et ses 2 paniers, des ballons, le coin jardin (une pelouse et 6 jardinières), le petit terrain de foot et
    ses 2 buts avec leurs filets, un slalom de plots, une autre table de ping-pong ;
  - **au fond** : le grillage vert (poteaux, fils), puis l'herbe et une rangée de grands arbres ;
  - **sur le chemin** : des marelles de couleur (avant : à la craie), dont une juste après le départ.
  Le plan se répète tous les 170 m (un niveau du monde 1 fait 130 à 180 m) ; l'école n'est qu'au début.
- **L'école** ne flotte plus sur l'horizon : elle est **posée au sol à gauche, au début de la cour**, sa façade vers le
  chemin, vue de trois quarts (une nouvelle image rendue depuis son modèle 3D). Devant elle, des jardinières et des
  bancs, pas d'arbre : on la voit bien, y compris sur un téléphone en hauteur. La carte du monde garde l'école de face.
- **Dessinés en code**, dans le même style (contour noir) : **le préau** (un toit de tuiles en pente qu'on voit d'en
  haut, des poteaux en bois, le mur du fond et les dessins des enfants, l'ombre, 3 bancs), le grillage, les terrains et
  tout ce qui est peint au sol, les buts, les tables de ping-pong.
- **La lumière** : le bitume, la piste et tout ce qui est dessiné en code suivent la lumière comme les images 3D (le soir
  un peu doré, la nuit bleutée) ; avant, le bitume et la piste restaient clairs sous le ciel de nuit. **La brume de la
  cour est bien plus légère** (le sol devenait blanc dès 30 m) : (distance / 150 m) ^ 1,35 au lieu de ^ 0,7, seulement
  dans le monde 1 (`S.groundFog`, demandé par `render/ground.js`). Un bitume un peu plus soutenu.
- **Rien sur le chemin** : rien à moins de 4,6 m de son milieu (les rivaux courent à moins de 2 m). Ce qui est près du
  chemin est dessiné après ce qui en est loin : un arbre de l'allée n'est jamais caché par le préau ou l'école.
- **Sur Meshy** (offre gratuite, crédits gratuits) : une image de référence par objet, puis **image → 3D « Meshy 6
  Lite »** et texture : la jardinière (233 964 triangles), la structure de jeux (126 206 triangles, faite avec l'agent
  Meshy). Licence **CC BY 4.0** comme les autres (le crédit du menu pause reste « Décor 3D : Meshy · licence CC BY 4.0 »).
- **`tools/make_decor.py`** : les 3 nouvelles images (`planter`, `play`, `schoolSide`) ; un objet dont le GLB manque
  garde maintenant son image déjà dans `js/render/decor-data.js` (avant, il disparaissait) ; `--seulement=a,b` refait
  seulement ces objets. `js/render/decor-data.js` : 297 Ko (avant : 148 Ko), 18 images.
- **La vitesse** (mesurée sur l'ordinateur de test, sans carte graphique, en alternance avec la v3.4) : la cour coûte
  environ **+0,5 ms par image sur un téléphone en hauteur**, et +0,4 à +1,9 ms en paysage (il y a bien plus à voir). Pour
  y arriver : les dégradés de la brume au sol gardés d'une image à l'autre, une seule couleur là où la brume change à
  peine, des rectangles au lieu de traits pour les poteaux et les lignes en travers, rien n'est dessiné hors de l'écran,
  les petits objets s'effacent plus tôt au loin, et une image 3D n'a plus de 2e passage pour moins de 5 % de brume.
- Tests (`tools/tests/test_levels.py`) : **test 33** revu (10 objets ; tailles de la jardinière, des jeux et de l'école ;
  plus d'école sur l'horizon ; l'école posée au sol à gauche et visible au départ, puis plus dessinée une fois passée ;
  le chemin dégagé sur tout le 1-8 ; le même décor à chaque essai ; la brume plus légère seulement dans le monde 1 ;
  l'ancien dessin sans erreur si les images ne sont pas prêtes) et **test 34** (nouveau, en paysage : le terrain de
  basket, le grillage et le préau dessinés ; le terrain bien bleu ; le soir puis la nuit, le terrain et le bitume
  s'assombrissent). **Test 10** : la comparaison « 3D forcée / dessin d'avant » finit chaque image avant d'arrêter le
  chrono (sinon Chrome comptait le dessin d'une image dans l'autre : 2,5 ms contre 12 ms selon les essais).
  Version des fichiers : `?v=3.5`.

## v3.4 — une musique par monde, et un bouton Musique dans la pause

La demande : un bouton pour la musique, à part du son, dans la pause ; une version de « Soleil en récré » par monde.
- **Une version par monde** (`js/audio/theme.js`, `STYLES`) : la même mélodie, les mêmes accords et les mêmes moments
  (le « 1, 2, 3… », les deux temps où elle se fige, le roulement), avec d'autres instruments, un autre tempo, une autre
  tonalité :
  - la cour : « Soleil en récré », celle d'origine, note pour note (vérifié : même son qu'en v3.3) ;
  - le parc : « Soleil au parc » (116 battements par minute, ré majeur) : flûte, guitare en arpèges, basse qui marche,
    percussions en bois, oiseaux toutes les 4 mesures, et un léger balancement ;
  - la plage : « Soleil à la plage » (104, sol majeur) : steel drum (les notes longues « roulent »), accords reggae à
    contretemps, basse ronde, batterie « one drop », une vague toutes les 8 mesures ;
  - la montagne : « Soleil des neiges » (112, fa majeur) : boîte à musique, nappes douces, grelots de traîneau, un
    carillon toutes les 4 mesures.
  Elles sonnent toutes aussi fort (mesuré, à 0,1 dB près) : l'équilibre avec les bruitages tient dans chaque monde.
  Chacune coûte environ 1 % d'un cœur de processeur, comme celle de la cour.
- **Dans le jeu** : `Music.theme` joue la version du monde du niveau (la course infinie et les 2 joueurs : la cour, leur
  décor) ; d'un monde à l'autre, elle change de version et repart du début.
- **Le bouton Musique**, dans la pause, à côté de « Son » : « Musique : oui / non ». Il coupe la musique du jeu et celles
  des boss, pas les bruitages ; le choix est gardé (nouvelle clé `soleil.music`). 🔊 coupe toujours tout. Les musiques
  passent maintenant par une prise à elles (`Sound.mus`). Icônes : deux croches liées, barrées quand elle est coupée.
  Les textes dans les 6 langues. En paysage, Recommencer, Carte, Son et Musique tiennent sur une ligne.
- `tools/music/render.py 1 plage` (ou `parc`, `neige`) : la version d'un monde en MP3 ; les notes y sont programmées par
  tranches, comme dans le jeu (bien plus rapide).
- Tests : **test 36** (les 4 versions et leurs mondes ; un niveau de chaque monde joue sa version et repart du début ;
  la course infinie joue celle de la cour ; « Musique : non » coupe la musique mais pas les bruitages, gardé après un
  rechargement, y compris pour la musique d'un boss ; « Musique : oui » la remet). Le test 34 joue maintenant les 4
  versions en entier (jamais saturées, jamais muettes sauf les deux temps figés) ; le test 35 vérifie qu'elles sonnent
  aussi fort (à 1 dB près). Version des fichiers : `?v=3.4`.

## v3.3.1 — des bruitages moins forts, une musique qui baisse moins pendant le chant

La demande : les bruitages du « 1, 2, 3 » (et d'autres) sont particulièrement forts.
- **Mesuré** : chaque bruitage joué seul, et comparé à la musique du jeu (sa force « M », sur 0,4 s, en LUFS). Avant : le
  « 1, 2, 3 » était 11 dB au-dessus de la musique, « SOLEIL ! » (et les pièges, même son) 14 dB, « LUNE ! » (la nuit)
  19 dB, le rayon qui grille 23 dB. Et la musique baissait de 9 dB pendant le chant : chaque bip ressortait de 20 dB.
- **Baissés** (`js/audio/sounds.js`), seulement ceux qui dépassaient : au plus **+5/+6 dB** pour ceux qu'on entend tout le
  temps (le « 1, 2, 3 » : +5 ; « SOLEIL ! » : +6,5 ; « LUNE ! » : +7 ; le cœur pendant que le soleil regarde, le saut, le
  « ouf », les étoiles, le rire, « VAS-Y ! »), au plus **+8 dB** pour les plus rares (record, mission, achat, boss, chapeau,
  pompon…), **+10 dB** pour le rayon qui grille (avec sa secousse, son flash et sa vibration). Les sons déjà discrets (les
  pas, le vent, l'avion, le troupeau…) ne changent pas.
- **Pendant le chant**, la musique du jeu et celles des boss ne baissent plus que de **4 dB** (avant : 9) : le chant reste
  bien net (environ 9 dB au-dessus) sans que la musique disparaisse à chaque fois.
- Tests : **test 35** (chaque son joué seul et mesuré avec le filtre de la norme EBU R128 : le chant entre +2 et +8 dB au-
  dessus de la musique, aucun autre au-dessus de +10,5 dB, les musiques baissent d'environ 4 dB pendant le chant ; avec les
  anciens réglages, les deux premières vérifications échouent). Version des fichiers : `?v=3.3.1`.

## v3.3 — la musique du jeu : « Soleil en récré », jouée par le code

La demande : mettre dans le jeu la musique 8-bit composée pour lui (écoutée et validée en MP3), à la place de la voix.
- **« Soleil en récré »** (`js/audio/theme.js`, nouveau) : la partition (124 battements par minute, do majeur, 32 mesures,
  une boucle de 62 s) et son petit synthé : mélodie en carré « 25 % », arpèges en carré fin, basse en triangle, batterie au
  bruit blanc, une clochette. Le thème sautillant, deux fois, puis la mélodie dit « 1, 2, 3… » ; un passage sur la pointe
  des pieds où la musique **se fige deux fois**, comme les joueurs ; un roulement qui relance le thème. Musique originale.
- **Jouée par le code**, comme les musiques des boss : aucun fichier à télécharger (+9 Ko de code dans `game.js`, au lieu
  d'un MP3 d'environ 1 Mo), et une boucle parfaite. `Music.theme` (`js/audio/music.js`) programme ses notes 0,25 s à
  l'avance, à chaque image. Mêmes moments qu'avant : pendant les parties (niveaux, course infinie, 2 joueurs), pas sur
  l'accueil ni la carte, ni pendant un boss (il a sa musique) ; plus bas pendant le chant ; coupée par 🔊, en pause, pendant
  une pub et onglet caché, puis elle reprend là où elle s'était arrêtée. Une nouvelle partie la reprend au début.
- **Son volume** : celui des musiques de boss (mesuré : environ -46 LUFS, 10 dB sous les bruitages du chant), pour qu'on
  entende toujours bien « 1… 2… 3… SOLEIL ! ». Pour la monter : `THEME_VOL` dans `js/audio/music.js`.
- Retiré : la musique en fichier de la v3.2 (`THEME_FILE`, le téléchargement après le démarrage, le fichier dans le build
  Poki, `tools/tests/musique_test.mp3`). Le build vérifie maintenant que la musique est dans le code, sans fichier audio.
- **Correction** : quand la page autour du jeu (sur Poki, une iframe) changeait sa taille pendant le chargement, la
  console pouvait afficher l'erreur « S.layoutHome is not a function » (5 chargements sur 12 dans une iframe secouée
  exprès ; elle était apparue une fois dans les tests de la v3.2). La mise en page de l'accueil attend maintenant que
  l'accueil soit chargé (`js/render/canvas.js`) : 0 sur 12.
- `tools/music/render.py` (nouveau) : joue la partition du jeu hors temps réel et en fait `dist/soleil_en_recre.mp3`, pour
  l'écouter après avoir changé une note.
- Tests : test 34 (la partition ; un tour entier joué et « écouté » temps par temps : jamais saturé, jamais muet sauf les
  deux temps figés ; elle joue note après note dans un niveau, se tait sur l'accueil, la carte et pendant un boss, s'arrête
  en pause et avec 🔊 et reprend où elle en était, baisse pendant le chant, joue à 2 joueurs, aucun fichier audio). Le test
  33 ne parle plus de musique. Test 12 : la taille du jeu change après chacun de ses scripts, aucune erreur (le test voit
  l'erreur sans la correction). Version des fichiers : `?v=3.3`.

## v3.2 — l'accueil lance les niveaux, des drapeaux pour les langues, une musique à la place de la voix

La demande : le jeu dans la langue de l'utilisateur, avec des drapeaux (et le nom dessous) ; un appui qui lance le
niveau et plus le mode infini ; les niveaux plus visibles ; plus de défi du jour ; enlever la voix du soleil et mettre
une musique (faite par toi : à m'envoyer).
- **Langues** : le jeu démarrait déjà dans la langue de l'appareil (sinon l'anglais) ; c'est toujours le cas. Le bouton
  rond de l'accueil montre maintenant le **drapeau** de la langue, et la carte des langues 6 drapeaux avec le **nom
  dessous**, écrit dans sa langue (anglais : le Royaume-Uni ; portugais : le Brésil, comme les textes). Les drapeaux
  sont dessinés en SVG dans le code (les drapeaux en emoji ne s'affichent pas sous Windows). Le bouton monte à côté
  du son (à la place du bouton 🗣️).
- **Accueil** : toucher le décor (ou Espace) ouvre la carte d'intro du **prochain niveau** (comme « JOUER »), plus la
  course infinie. Sous « JOUER / CONTINUER », un gros bouton **Niveaux** montre tes étoiles et les 4 mondes (étoiles
  du monde, ou un cadenas). « Infini » et « 2 joueurs » restent, en petit. Sur l'accueil, le dossard du coureur porte le
  numéro du prochain niveau.
- **Défi du jour retiré** (le bouton, le mode, son écran de fin, ses textes dans les 6 langues). Les missions du jour
  et la série restent.
- **Voix du soleil retirée** (la synthèse vocale de la course infinie et des 2 joueurs, son bouton 🗣️, ses phrases
  dans les 6 langues). Le chant reste écrit, avec ses sons 8-bit.
- **La musique du jeu** (`js/audio/music.js`, `Music.theme`) : tout est prêt, il manque le fichier. Elle jouera pendant
  les parties (niveaux, course infinie, 2 joueurs), pas sur l'accueil ni sur la carte, ni dans un niveau de boss (il a sa
  musique 8-bit) ; plus bas quand le soleil chante ; coupée par 🔊, en pause, pendant une pub, onglet caché. Elle se
  télécharge après le démarrage. Le build Poki l'emporte quand `THEME_FILE` est rempli (nouvelle vérification).
- Tests : test 33 (accueil → prochain niveau, langue de l'appareil et drapeau, plus de voix, la musique avec un petit
  fichier de test `tools/tests/musique_test.mp3`) ; tests 3, 4, 5, 21, 27, 29 et 30 mis à jour (plus de défi ni de
  voix, les drapeaux). Version des fichiers : `?v=3.2`.

## v3.1 — les finitions avant Poki : le jeu s'affiche deux fois plus vite

La demande : dire ce qui manque avant de lancer le jeu sur Poki, faire un tableau de statistiques et faire monter
chacune un peu. Les chiffres viennent de `python3 tools/stats/measure.py` (nouveau), sur le build Poki, avant / après.
- **Chargement** : les personnages 3D (three.js, le modèle et `render/chars3d.js` : la moitié du poids du jeu) se
  téléchargent **après** le démarrage (`js/platform/later.js`, lancé après `gameLoadingFinished`). En attendant, les
  personnages sont dessinés comme avant, puis passent en 3D. Les appareils sans WebGL 2 ou sans vraie carte
  graphique ne la téléchargent plus du tout (ils ne s'en servaient pas). Build Poki : `game.js` (le jeu) et
  `game3d.js` (la 3D, chargée après). Poids au démarrage : **774 → 354 Ko** compressés ; temps avant de pouvoir jouer
  sur un téléphone moyen en 4G lente : **4,5 → 2,3 s**.
- **Pendant le chargement** : « 1, 2, 3… » qui sautille, au lieu d'un écran vide. C'est aussi ce que les outils de
  mesure (Lighthouse, PageSpeed) comptent comme premier affichage : ils ne « voient » pas le dessin du canvas, et
  PageSpeed ne donnait pas de note de performance du tout. Lighthouse (téléphone) : performance **39 → 73**.
- **Accessibilité** : la page n'interdit plus le zoom (`user-scalable=no`) ; le jeu, lui, ne zoome toujours pas
  (`touch-action: none`). Sur Poki, rien ne change (le jeu est dans une iframe). Lighthouse : **92 → 100**.
- **Page GitHub** : le SDK Poki n'y est plus chargé. Il ne marche que sur Poki et y écrivait « Possible Unauthorized
  Game Hosting Detected » dans la console : le jeu y tourne en mode de secours, tout de suite. Bonnes pratiques
  (Lighthouse) : **96 → 100** (plus d'erreur dans la console, la 3D n'étant plus chargée sans carte graphique).
- **Dessin des personnages** : l'ombrage du haut et du short sans « clip » (exactement la même image). Pas de gain
  mesurable sur l'ordinateur de test : le temps d'une image ne bouge pas (≈ 6,3 ms, à ± 0,5 ms près).
- **Images pour Poki** : `tools/thumbnails/make.py` fait 2 captures de plus, `paysage_regard.png` (la cour, avec le
  nouveau décor) et `paysage_piege.png` (la plage) : avec `paysage_course.png`, les 3 captures de vraie partie que
  demande le formulaire de Poki. Les miniatures sont à refaire avec le nouveau décor (`--video` pour l'animée).
- **Ce qui manque avant Poki** : `docs/POKI_SUBMISSION.md`, section 8 (le formulaire « Apply now », champ par champ ;
  l'exclusivité ; les outils d'IA à mentionner).
- Tests : 11 vérifications de plus (test 32 : chargement, zoom, page GitHub, la 3D après le démarrage avec et sans
  carte graphique ni WebGL 2, tablettes en commandes tactiles, tutoriel visuel, intro du boss passable ; test 13 :
  `game3d.js` dans le build). Règles de Poki vérifiées par un test : 24 → 27 sur 28 (les miniatures se choisissent à
  l'œil). Version des fichiers : `?v=3.1` (`node tools/version.js 3.1`).

## v3.0.2 — l'école plus grande sur la carte du monde 1

La demande : l'école de la carte était petite (elle tenait dans la bande entre le bandeau et la cour) : la grossir.
- **Monde 1** : la bande de l'école est plus haute (14 % de la hauteur de l'écran, 20 % en paysage, au plus 170 px) :
  l'école fait ≈ 120 px de haut sur un téléphone en hauteur et ≈ 150 px sur un écran en paysage, au lieu de ≈ 70.
  Elle est posée au bord du bitume, porte comprise. La cour commence un peu plus bas ; les niveaux restent dans l'écran.
- **Les mondes 2, 3 et 4** gardent leur carte telle quelle.
- Tests : 2 vérifications de plus (l'école fait au moins 100 px de haut sur le téléphone du test ; les niveaux restent
  dans l'écran). Version des fichiers : `?v=3.0.2` (`node tools/version.js 3.0.2`).

## v3.0.1 — le nouveau décor partout où on le voit, et toujours la dernière version en ligne

Le retour : « ça ne marche pas, regarde sur GitHub » → « je vois encore l'ancien décor ». La mise en ligne avait marché,
mais on voyait encore les anciens arbres (les « sucettes ») à deux endroits que la v3.0 n'avait pas touchés, et un
rechargement de la page juste après la mise en ligne pouvait reprendre les anciens fichiers.

### Ce qui change
- **La carte du monde 1** : les arbres le long de la cour et l'école au fond sont les modèles 3D des niveaux (toujours
  à la lumière de midi, quel que soit le moment du dernier niveau joué). La carte est le premier écran quand on joue.
- **L'écran d'accueil, la course infinie, le défi du jour et le mode 2 joueurs** : l'arbre est l'arbre 3D, un peu plus
  loin du chemin (son feuillage est plus large). Les touffes d'herbe, les fleurs et les cailloux ne changent pas.
- **Le monde 2 (le parc)** garde ses arbres : il sera refait à son tour.
- **Toujours la dernière version** : chaque fichier du jeu porte maintenant le numéro de version dans `index.html`
  (`?v=3.0.1`). GitHub Pages fait garder chaque fichier 10 minutes par le navigateur : juste après une mise en ligne,
  un simple rechargement reprenait les anciens scripts. Avec le numéro, la nouvelle page demande de nouvelles adresses.
  Pour la prochaine version : `node tools/version.js 3.0.2` ; `tools/build-poki.js` vérifie que le numéro est celui du
  CHANGELOG (et le retire dans le build Poki, qui n'a qu'un seul `game.js`).
- **Plus solide** : si un navigateur mélange quand même des fichiers d'avant et d'après la mise à jour, le jeu ne plante
  pas : il dessine l'ancien décor.
- **Plus léger à dessiner** : les petites copies du décor (½, ¼, ⅛) sont faites une fois l'une depuis l'autre, puis
  deviennent des images toutes prêtes (ImageBitmap, que Chrome dessine plus vite qu'un canvas).
- **Le test de fluidité** (`t_perf`) mesure le même passage du niveau 1-7 deux fois et garde la meilleure, avec le même
  seuil (8 ms). L'ordinateur de test (2 cœurs, sans carte graphique) varie de plus d'1 ms d'une fois à l'autre : même la
  version d'avant la v3.0 dépassait parfois les 8 ms (mesures : 6,6 à 10,5 ms).

### Vérifié
- Tests : Poki et niveaux tout vert, dont 2 vérifications de plus (la carte du monde 1 : arbres et école 3D à la lumière
  de midi ; l'accueil : arbres 3D).
- Build Poki : « TOUT EST OK », avec la nouvelle vérification de la version.

## v3.0 — le décor 3D du monde 1, fait avec l'IA Meshy 🌳

La demande : « utilise ces outils (Meshy, Sloyd AI, PicLumen) pour refaire les décors du jeu, commence par le monde 1 ».
Choix faits ensemble avant de commencer : **Meshy seul, gratuit** (Sloyd gratuit est réservé à un usage personnel, et
les images de PicLumen gratuit n'ont pas de droits commerciaux), avec ton compte, pour refaire **les 5 objets de la cour
et l'école au fond**.

### Ce qui change dans le jeu
- **Monde 1, « La cour de récré »** : les arbres, les bancs, les paniers de basket et les plots sont des modèles 3D
  faits avec Meshy, rendus dans le style des personnages 3D : couleurs pleines au soleil, une ombre teintée de l'autre
  côté, le même contour noir, et une **ombre douce au sol**. Chaque objet a 2 images : à gauche du chemin, on le voit un
  peu depuis sa droite, et inversement. Les arbres gardent des tailles différentes.
- **L'école au loin** (nouveau) : une école de dessin animé (toit de tuiles, horloge, drapeau, porte bleue) posée sur
  l'horizon, à gauche du soleil. Elle est **derrière le soleil et derrière les collines** : elle ne cache jamais son
  visage, même sur un téléphone en hauteur. Seulement dans les niveaux du monde 1.
- **La lumière** : le décor suit le moment du niveau (un peu doré le soir, bleuté la nuit quand elle tombe) et la brume
  du lointain, comme avant.
- **Le ballon** n'est pas un modèle Meshy (c'est une sphère : inutile de dépenser des crédits) : il est fait dans le
  même outil, rouge ou jaune, avec sa couture et son reflet.
- **Le crédit** : « Décor 3D : Meshy · licence CC BY 4.0 », en petit en bas du **menu pause** d'un niveau du monde 1,
  dans les 6 langues (sans lien : règle de Poki). Aussi dans `README.md` (Crédits).

### Comment c'est fait
- **Sur Meshy** (offre gratuite) : une image par objet (texte → image), puis **image → 3D avec « Meshy 6 Lite »** (le
  seul modèle qu'on peut télécharger gratuitement), puis **la texture** (couleurs prises de l'image). L'image de l'école
  vient de l'agent Meshy. Licence de l'offre gratuite : **CC BY 4.0**, usage commercial permis en citant Meshy.
- **`tools/make_decor.py`** fabrique `js/render/decor-data.js` à partir des 5 GLB : Chrome (sans écran) ouvre
  `tools/decor3d/render.html`, qui pose chaque modèle au sol, à sa taille en mètres, et le rend avec three.js (couleur,
  normales, profondeur), 3 fois plus grand ; le script trace le contour et les traits intérieurs (là où la profondeur
  saute ou la surface se plie, sans les petits points), ajoute l'ombre au sol, réduit et écrit des images **WebP** dans
  le code (rien à télécharger pendant le jeu, et le jeu marche toujours en double-cliquant sur `index.html`).
- **`js/render/decor.js`** pose les images au sol, à l'échelle, avec la brume : un objet proche est dessiné en 2 fois
  (l'image, puis sa silhouette couleur brume) ; un objet plus loin vient d'une petite copie (½, ¼, ⅛) où la brume est
  déjà mélangée (1 seul dessin). La lumière du moment est mélangée une fois dans une copie, refaite seulement quand elle
  change.
- **Filet de sécurité** : tant qu'une image n'est pas décodée (ou si le navigateur ne lit pas le WebP), le jeu dessine
  l'objet d'avant, en code. Rien ne touche à la logique du jeu.

### Les chiffres (ordinateur de test, sans carte graphique)
- **Les modèles Meshy** : arbre 140 078 triangles, banc 61 486, panier 37 324, plot 62 178, école 465 242 (31 Mo de
  GLB en tout, pas dans le dépôt). Dans le jeu : 13 images, **148 Ko** (`js/render/decor-data.js`).
- **La vitesse** : une image du niveau 1-7 (téléphone, 5 rivaux) prend autant de temps qu'avec l'ancien décor (médiane
  6,3 ms contre 6,2 ms, mesurés tour à tour).
- **Le build Poki** : `game.js` 2 219 Ko (2 061 Ko), ZIP 765 Ko (652 Ko). Toujours « TOUT EST OK ».
- **Les tests** : 173/173 (Poki) et 153/153 (niveaux), dont 10 nouveaux pour le décor (images posées au sol, tailles,
  dessinées dans le monde 1 et pas ailleurs, l'école, l'ancien dessin si les images manquent, la lumière, le crédit).

### À savoir
- **Le panneau « Ecole »** au-dessus de la porte vient de l'image faite par Meshy : c'est du décor (illisible au loin),
  pas un texte du jeu.
- **Les mondes 2, 3 et 4** gardent leur décor dessiné en code. Pour les refaire de la même façon : faire les modèles
  sur Meshy (« Meshy 6 Lite » + texture), les ajouter dans `OBJECTS` (`tools/make_decor.py`), lancer le script, et
  les poser dans le décor du monde comme dans `js/render/playground.js`.
- **La version Godot** n'a pas encore ces modèles (elle pourrait les prendre en vrai 3D).

## v2.9 — les tenues, de « niais » à « sigma » 🕶️

La demande : « Je veux qu'il ait l'air encore plus niais avec une tête à baffe, et plus un skin coûte d'étoiles, plus
c'est un sigma », puis : « sans les lunettes de roi et avec des traits de visage marqués (nez romain, mâchoire carrée,
etc.), et change leurs tenues en mettant de vraies tenues de mec stylées, et pour les premiers skins des trucs de bof ».
Les 8 tenues ont été choisies ensemble avant de commencer, et l'image des 8 tenues a été validée avant de tout finir.

### Les 8 tenues du casier
| Prix | Tenue | Ce qu'il porte |
|---|---|---|
| gratuit | Classique | le t-shirt rose, la tête de base (encore plus niaise) |
| 10 ⭐ | Chaussettes-sandales | polo rentré dans le short, banane, chaussettes blanches montantes, sandales |
| 20 ⭐ | Premier de la classe | pull à losanges et col de chemise, grosses lunettes rondes, sac à dos, pantalon trop court |
| 35 ⭐ | Survêt' trop petit | survêtement brillant à bandes, manches et pantalon trop courts, casquette de côté |
| 50 ⭐ | Streetwear | sweat à capuche, pantalon cargo, baskets montantes, casquette à l'envers |
| 80 ⭐ | Blouson cuir | blouson de cuir ouvert, t-shirt blanc rentré, ceinture, jean, bottes, chaîne de portefeuille |
| 120 ⭐ | Doudoune | doudoune matelassée, bonnet, grosse chaîne en or avec sa médaille |
| 200 ⭐ | Le Boss | costume, col roulé, pochette, montre en or, cheveux plaqués en arrière |

### Le visage : de « niais » à « sigma »
- **Plus la tenue coûte d'étoiles, plus il a l'air sigma** (`mood`, de 0 à 1, dans `js/game/content.js`).
- **Niais (les 4 premières)** : les yeux mi-clos d'un air content de lui, qui louchent un peu, un grand sourire de
  travers, les dents de lapin, la tête penchée.
- **Sigma (de plus en plus marqué à partir de 50 ⭐)** :
  - la mâchoire carrée : le bas du crâne prend une forme de boîte, et la bouche, le nez et les joues suivent ;
  - le nez rond grandit en nez romain (une arête haute, une bosse, le bout qui tombe) ;
  - les sourcils épais et froncés, les yeux plissés, le regard en coin, la bouche droite, le menton levé ;
  - la fossette du menton pour les deux dernières ; les joues roses disparaissent.
- **Plus de lunettes de soleil** sur la tenue la plus chère.

### Partout
- **Le casier**, la fiche, l'essai d'une tenue (pub récompensée), la carte, la course, les 2 joueurs.
- **Les rivaux** portent aussi les nouvelles tenues, chacun avec ses couleurs : Léo et Max en chaussettes-sandales,
  Zoé et Nino en premier de la classe, Inès en survêt', Tom en streetwear, Lila en blouson cuir, Sam en doudoune ;
  Hugo et Jade gardent la tenue classique. Leur pastille (carte du niveau) prend la couleur de leur veste.
- **Les sauvegardes** : chacun garde la tenue qui avait le même prix (Casquette → Chaussettes-sandales, Tennis →
  Premier de la classe, Touriste → Survêt' trop petit, Pyjama → Streetwear, Vampire → Blouson cuir, Dino → Doudoune,
  Roi du Soleil → Le Boss), achetée ou portée.
- **Les 6 langues** : les noms des tenues en anglais, espagnol, portugais, allemand et italien. Dans le casier, les mots
  trop longs pour la carte se coupent proprement.
- **Le dessin d'avant** (le filet de sécurité, sans vraie carte graphique) dessine aussi les nouvelles tenues, de dos :
  sac à dos, capuche, bonnet, casquettes, chaussettes et chevilles, bandes du survêt', ceinture, montre…
- **La version Godot** a les mêmes tenues, sur les mêmes morceaux. Du visage, elle n'a que les morceaux : les dents de
  lapin des tenues « bof », le nez romain et la fossette des tenues stylées. La mâchoire carrée, les sourcils, les
  paupières, le regard et la bouche ne sont que dans la version web (ils sont dessinés par le shader de three.js).
  `runner.glb`, `essai-godot/` et `godot/data/levels.json` (les rivaux) ont été refaits.

### Comment c'est fait
- **Les vêtements sont de vrais morceaux du modèle** (`godot/blender/runner.py`), montrés ou cachés selon la tenue :
  - 35 morceaux de plus : les hauts (col de polo, veste de survêt', sweat, blouson, doudoune, costume, col roulé),
    les chaussures (sandales, baskets montantes, bottes, chaussures de ville), les chaussettes (montantes, courtes),
    les chevilles nues, le haut rentré, le bonnet, les casquettes tournées, les lunettes, le sac, la banane, la ceinture,
    les chaînes, la montre, le nez romain, la fossette, les cheveux plaqués ;
  - 4 matières de plus : les manches longues (`Sleeve`), les vestes (`Jacket`), le métal (`Chrome`) et les montures
    de lunettes (`Frame`).
- **Le visage « sigma »** est réglé dans le shader (`js/render/chars3d.js`) : la mâchoire, le nez romain qui grandit
  et les sourcils froncés, en plus du regard, de la bouche et des paupières.
- **Chaque personnage ne dessine que les morceaux de sa tenue.** Le modèle contient toutes les tenues, mais la carte
  graphique ne calcule que les triangles de celle qu'on porte. Résultat : un personnage coûte maintenant **16 000 à
  21 000 triangles**, contre 30 000 pour tous en v2.8.
- **Corrigé** : le modèle web revient aux mètres au chargement. gltfpack range les positions en nombres entiers et
  cache la mise à l'échelle dans les os : tout ce qui était réglé en mètres (le motif des tenues, le regard, la
  bouche) était faux. C'est ce correctif qui fait marcher le pull à losanges, et il est aussi dans la PR #11 (les pois
  et les rayures des anciennes tenues).

### Les chiffres (ordinateur de test, sans carte graphique)
- **Le modèle web** : 64 658 triangles pour toutes les tenues (30 146 en v2.8), mais 16 254 (Classique) à 21 340
  (Doudoune) dessinés par personnage. `js/render/chars3d-model.js` : 701 Ko (425 Ko).
- **Le build Poki** : `game.js` 2 061 Ko (1 756 Ko), ZIP 652 Ko (522 Ko). Toujours « TOUT EST OK ».
- **La version Godot** : `runner.glb` 4,4 Mo (2,3 Mo), `essai-godot/` 44,7 Mo (14,7 Mo compressés).

### À savoir
- **Les accessoires des anciennes tenues** (couronne, capes, capuche et queue du dino, bonnet de nuit, chapeau de
  paille, bandeau) sont encore dans le modèle, cachés : plus aucune tenue ne s'en sert. Les enlever allégerait le
  modèle web d'environ 100 Ko.
- **L'atelier du personnage** (`tools/atelier/`, pas dans le jeu) propose encore les anciennes tenues comme point de
  départ.

### Vérifié
- `test_levels.py` : 142/143. Le seul rouge est l'ancien temps par image (« moins de 8 ms », 9,3 ms), rouge aussi sur
  main sur cet ordinateur de test. Le test de sauvegarde vérifie maintenant que l'ancienne Casquette devient les
  Chaussettes-sandales.
- `test_poki.py` : 173/173 (l'essai d'une tenue se fait avec le Blouson cuir). Build Poki : TOUT EST OK.
- `test_godot.py` : 8/8, 7/7, 11/11 (la statue souple avec le Boss, la doudoune, le streetwear).
- `compare_frames.py` contre main : l'état du jeu est identique sur les 94 images. Les images changent quand des
  rivaux sont à l'écran (ils ont de nouvelles tenues).
- Les 8 tenues rendues de face, de dos et en gros plan, dans le casier (français et allemand) et dans une course du
  1-7.

## v2.8 — les personnages 3D dans la version web 🧍

La demande : « tu peux pas mettre les personnages sur la version web ». Après l'étape 2 de Godot, les personnages
souples n'existaient que dans `essai-godot/`. Le choix fait avant de commencer : **les vrais personnages 3D**, avec les
mêmes modèles et la même physique souple que la version Godot, **partout** : la course, les rivaux, le casier, la
carte, les 2 joueurs, le fantôme et l'accueil.

### Ce qui est fait
- **Les personnages de la version Godot, dans le jeu web** (`js/render/chars3d.js`). Le modèle vient de
  `godot/blender/runner.py`, allégé pour le web. Il a le même contour noir, la même ombre nette et les 8 tenues avec
  leurs accessoires (couronne et cape du roi, cape du vampire, capuche et queue du dino, bonnet de nuit, chapeau de
  paille…). Le numéro du dossard est écrit dans le dos (défi du jour, J1 et J2).
- **La souplesse** : la physique de `godot/scripts/floppy.gd`, traduite en JavaScript avec la même table de réglages.
  Quand tu démarres, quand tu t'arrêtes net au « SOLEIL ! » ou pendant la toupie du « OUPS ! », les bras, la tête, l'épi,
  les rubans, la cape, le bonnet et la queue partent sur leur lancée, puis reviennent en tremblotant. En courant, la
  cape et les rubans flottent derrière.
- **Les animations** :
  - la course, au rythme de la foulée du jeu ;
  - la statue, bras levés en V ;
  - le « OUPS ! » ;
  - grillé : tout le corps tourne au charbon ;
  - la victoire : toi à la fin d'un niveau, et les rivaux qui font la fête une fois arrivés ;
  - la toupie du « OUPS ! » fait vraiment tourner le corps.
- **Partout** :
  - toi, de dos ;
  - les rivaux, chacun vu depuis son couloir ;
  - les 2 joueurs ;
  - le fantôme, transparent ;
  - de face : le casier et sa fiche, l'icône de la carte et l'accueil.
- **Comment ça marche** :
  - three.js (licence MIT) dessine chaque personnage dans un petit canvas hors de l'écran.
  - L'image est ensuite recopiée dans le canvas du jeu, à la place et à la taille du dessin d'avant. L'ordre de dessin,
    les ombres au sol, les étincelles, les prénoms et les bulles ne changent donc pas.
  - Tous les morceaux d'un personnage forment un seul maillage : 2 dessins par personnage (la couleur, puis le contour).
- **Toujours rien à télécharger pendant le jeu.** Le jeu marche encore en double-cliquant sur `index.html` :
  - three.js est réduit à ce qui sert (`js/vendor/three-lite.js`, 585 Ko, avec ses licences) ;
  - le modèle est compressé et rangé dans le code (`js/render/chars3d-model.js`, 425 Ko) ;
  - `tools/web3d/build.js` refait ces deux fichiers.
- **Le build Poki** : `game.js` passe de 713 Ko à 1 756 Ko, et le ZIP de 233 Ko à 522 Ko. C'est moins que les 2 à
  2,5 Mo annoncés avant de commencer. Toujours « TOUT EST OK » : sous 8 Mo, aucune adresse externe, aucun `console.log`.

### Le filet de sécurité : le dessin d'avant
Le dessin d'avant (en 2D) reste dans le jeu. Il revient tout seul dans ces cas :
- sans WebGL 2 (vieux appareils), ou si le chargement rate ;
- **sans vraie carte graphique**, quand WebGL est dessiné par le processeur (SwiftShader, llvmpipe…). La 3D y serait
  très lente, donc le modèle n'est même pas chargé ;
- **si l'appareil est trop lent** : il est déjà en qualité basse et la 3D prend encore plus de 9 ms par image pendant
  2,5 s. Le dessin d'avant revient alors jusqu'au rechargement de la page ;
- `?chars=2d` dans l'adresse force le dessin d'avant ; `?chars=3d` force la 3D (pour les essais).

### Aussi
- **Le dossard suit maintenant le dos arrondi.** Avant, la chemise passait au travers. C'est corrigé aussi dans la
  version Godot : `runner.glb` et `essai-godot/` ont été refaits.
- **Corrigé (le défaut existait depuis la v2.4)** : en qualité moyenne et basse, les textes qui s'envolent
  (« 🛷 Inès s'assoit · encore 2 », « Max GRILLÉ ! »…) étaient retirés au hasard, comme la poussière. Ces textes servent
  à jouer : ils ne sont plus jamais retirés. Le défaut a été trouvé parce qu'un test ratait quand l'ordinateur de test
  ralentissait.
- **three.js et le hasard** : three.js tire ses identifiants internes au hasard. Il a maintenant son propre petit
  générateur, pour ne pas changer le hasard visuel du jeu.
- **Corrigé juste après la fusion** : à l'arrêt, au bout de quelques secondes, la tête vue de dos tournait de plus en plus, et
  la cape, la queue, l'épi ou le bonnet ne revenaient plus en place. Le mélangeur d'animations de three.js ne réécrit un
  os que si sa valeur change ; ce qu'on ajoutait par-dessus (la tête tournée, la physique souple) s'additionnait donc
  d'une image à l'autre. Chaque os repart maintenant de la sortie de l'animation à chaque image.
- **Corrigé aussi** : les pois de la tenue Touriste et les rayures du Pyjama étaient du « bruit » (des milliers de petits
  points). gltfpack range les positions du modèle en nombres entiers et cache la mise à l'échelle dans les os : le motif,
  réglé en mètres, était des milliers de fois trop serré. Au chargement, le modèle revient aux mètres.

### Les chiffres (ordinateur de test, sans carte graphique)
- **Le modèle web** : 30 146 triangles, toutes les tenues comprises. Le modèle Godot en a 76 020. L'allègement vient
  de `RUNNER_LOD=0.6` (`godot/blender/toolkit.py`).
- **Le travail du processeur** (les poses et la physique souple) : de 0,10 à 0,16 ms par personnage et par image.
- **Le dessin 3D lui-même** n'a pas pu être mesuré sur une vraie carte graphique. Sans elle, il prend environ 22 ms par
  personnage : c'est pour ça que le jeu garde le dessin d'avant sur ces machines.
- **Le chargement** : sur l'ordinateur de test, les personnages 3D sont prêts en même temps que la page, vers 0,35 s.
  Sans carte graphique, la page met environ 10 ms de plus à se charger qu'en v2.7.

### Tests
- `test_levels.py` : 143 vérifications, dont 3 nouvelles. La 3D est forcée (cet ordinateur n'a pas de vraie carte
  graphique) et le test vérifie trois choses :
  - toi et les rivaux du 1-7 sont bien dessinés en 3D ;
  - les poses et la physique demandent moins de 0,5 ms par personnage ;
  - l'image coûte au plus 1,5 ms de plus que le dessin d'avant, les deux étant mesurés en alternance.
  - **Résultat : 142/143.** Le seul rouge est l'ancien test du temps par image (8 ms visées au 1-7) : 9,5 ms. Il est
    rouge aussi pour la v2.7 sur cette machine aujourd'hui. En alternance, 4 essais chacun : v2.7 de 8,5 à 10,2 ms,
    v2.8 de 8,2 à 9,6 ms. Le chemin du dessin d'avant est identique (voir `compare_frames.py`) : c'est la machine,
    comme en v2.6.
- `test_poki.py` : **173/173**. Un défaut du test est corrigé : l'attente du chargement regardait à chaque image du
  navigateur, alors que certains tests coupent les images. Elle ne pouvait donc réussir qu'au tout premier coup d'œil.
  Elle regarde maintenant toutes les 50 ms.
- `compare_frames.py` contre la v2.7 : **94/94 images identiques et 94/94 états de partie identiques.** Sur
  l'ordinateur de test, le jeu garde le dessin d'avant. Le test prouve donc que le filet de sécurité est exactement
  l'ancien dessin, et que rien n'a changé dans la partie.
- Simulation : **199/199**, exactement les mêmes chiffres qu'en v2.7.
- `test_godot.py` : **8/8, 7/7 et 11/11** (avec le dossard corrigé).
- Build Poki : TOUT EST OK.
- **Vérifié à l'œil**, dans Chrome sans carte graphique, avec `?chars=3d` :
  - la course, les rivaux, la statue, grillé, la victoire ;
  - le casier (les 8 tenues), la fiche du roi, la carte ;
  - la course libre et les 2 joueurs ;
  - le build Poki.
- **La vidéo** a été enregistrée image par image, en avançant l'horloge du jeu à la main : l'ordinateur de test est trop
  lent pour la 3D en temps réel.

### Pas encore vérifié
- **Sur un vrai téléphone, avec une vraie carte graphique** : la fluidité, et si le filet de sécurité se déclenche trop
  ou pas assez. Sur iPhone, recopier l'image 3D dans le canvas peut coûter plus cher : le filet de sécurité est là pour
  ça. Voir les vérifications rapides dans `docs/TESTS.md`.
- **La lisibilité** : on doit toujours voir d'un coup d'œil qui est arrêté, qui court et qui est grillé.

## Godot, étape 2 — les personnages souples (la version web ne change pas)

La demande : se concentrer sur les personnages (le soleil reste comme il est), avec une capture et une vidéo du jeu
Poki « Plonky » : des personnages « très ressemblants à l'image », et surtout des **articulations et des mouvements
flasques, pas raides**, comme dans la vidéo ; n'importe quel logiciel gratuit ; « passe tout le temps qu'il faut ».

**Ce qui n'est pas fait, exprès** : copier le héros de Plonky, même avec quelques changements. Il appartient à un autre
jeu, et Poki peut refuser (ou retirer) un jeu dont le héros copie celui d'un autre. On garde **nos** personnages (toi et
les enfants de la cour, avec leurs tenues), refaits dans le même genre de style, avec le même genre de mouvements.

### Ce qui est fait
- **Le rendu de dessin animé** : un contour noir d'épaisseur constante à l'écran (`shaders/ink.gdshader`), des couleurs
  franches et une ombre nette, éclairée depuis la caméra (`shaders/cartoon.gdshader`) ; les cheveux ont un petit reflet
  net. Le soleil et les décors ne changent pas.
- **Un modèle qui se plie** (`blender/runner.py`) : bras, jambes, cou et manches sont des tuyaux continus, pliés en
  douceur ; 25 os (colonne en 3 morceaux, cou, épaules, l'épi en 2 morceaux, les rubans du bandeau en 2 morceaux).
- **La souplesse** (`scripts/floppy.gd`) : chaque os suit son animation au bout d'un ressort. Quand le corps s'arrête
  net, démarre ou fait la toupie, les bras, la tête, l'épi et les rubans partent sur leur lancée, dépassent et
  reviennent en tremblotant. À vitesse constante, rien ne traîne ; le tremblement de la statue secoue le corps sans
  faire gigoter les bras.
- **Les animations refaites** : la course (bras mous, avant-bras en retard), la statue **bras levés en V** comme dans la
  version web (les bras tremblotent en arrivant, puis plus rien ne bouge), la victoire (grand V à chaque saut, les bras
  retombent mollement), le « OUPS ! » tout mou. Les boucles n'ont plus d'à-coup : l'export tenait la 1re pose une image
  de trop, et la physique amplifiait cet à-coup à chaque foulée.
- **Corrigé** : pendant le « OUPS ! », tu reculais plus vite que la caméra et tu fonçais vers l'écran (la tête
  remplissait l'écran) ; la caméra recule maintenant avec toi. La visière des casquettes (Léo, Max) est relevée : on
  voit leurs yeux.
- **Les 5 tenues spéciales du casier ont leurs accessoires** (les mêmes idées que dans la version web) :
  - **paille** : grand chapeau de paille à ruban rouge, t-shirt orange à pois blancs ;
  - **pyjama** : bonnet de nuit qui retombe sur le côté, pompon blanc qui rebondit, rayures, manches longues ;
  - **vampire** : cape noire doublée de rouge, col rouge dressé derrière le cou ;
  - **dino** : capuche verte à épines orange, épines dans le dos, gants verts, queue qui se balance ;
  - **roi** : couronne dorée à pierre rouge, cape violette doublée de blanc, col d'hermine.
- **Le vent de la course** : la cape, les rubans du bandeau, le bonnet de nuit et la queue partent en arrière quand tu
  cours, et retombent en se balançant quand tu t'arrêtes.
- **Le labo des mouvements** (`?view=lab`) : il court puis s'arrête net, la toupie, la victoire, l'attente, toi avec
  les 5 enfants de la cour en rang, ou les 8 tenues du casier en rang (`&set=casier`) ; avec ou sans la physique, sous
  plusieurs angles.

### Les chiffres
- `tools/tests/test_godot.py` : moteur identique à la version web (**8/8**), le 1-1 joué jusqu'aux résultats dans les
  6 langues et le « OUPS ! » au bon moment (**7/7**), et les personnages souples (**11/11**) : à l'arrêt net, les
  membres partent sur leur lancée (pic d'environ 11 m/s), puis plus rien ne bouge 3,2 s plus tard (0,003 m/s), pour
  toi, Zoé et ses rubans, la cape du vampire, la queue du dino et le bonnet de nuit ; toutes les scènes du labo
  tournent sans erreur.
- La physique souple coûte environ 0,05 ms par personnage et par image sur ordinateur (mesuré avec les 8 tenues du
  casier, capes comprises) ; elle ne calcule que les morceaux que la tenue porte.

### Pas encore fait
- Le casier lui-même (choisir sa tenue) n'existe pas encore dans la version Godot : les 8 tenues se voient dans le labo
  et dans `?view=outfits&all=1`.
- Les sons ; les autres niveaux, mondes et modes (voir l'étape 1).
- Pas encore essayé sur un vrai téléphone (seulement dans Chrome, sans carte graphique).

## Godot, étape 1 — le jeu en 3D, avec Blender et Godot (la version web ne change pas)

La demande : des personnages plus « souples », dans un vrai style de dessin animé, faits avec **Blender** et
**Godot** (le premier essai en 2D était raté). Avant de commencer, 4 questions, et les réponses :
- Blender pour les modèles **et** tout le jeu refait dans Godot ;
- le style : **3D douce et colorée** ;
- le visage : **vu de trois quarts** (pendant la course, on voit un peu son visage de côté) ;
- à refaire : le coureur et les rivaux (avec les 8 tenues du casier), le soleil (visage, rayons, expressions) et les
  décors (cour, parc, plage, montagne).

C'est un gros chantier, fait par étapes (une PR par étape). La version web reste celle qui est en ligne tant que la
version Godot n'est pas au moins aussi complète.

### Étape 1 : ce qui est fait
- **Les outils**, gratuits : Blender 5.3 (les modèles sont écrits en Python : `godot/blender/`) et Godot 4.7 (rendu
  « compatibilité », WebGL 2, sans fils d'exécution : pas besoin des réglages spéciaux du serveur, donc prévu pour
  GitHub Pages et Poki ; essayé ici dans Chrome).
- **Le coureur** (`runner.py`) : grosse tête ronde, grands yeux brillants, joues roses, frange, mèches dans la nuque et
  épi en crochet ; un squelette et 5 animations (course, repos, statue, grillé, victoire). Les tenues changent les
  couleurs ; la casquette, le bandeau, les poignets, la bande et le dossard s'affichent ou non. **Les enfants de la
  cour** (Léo, Zoé, Hugo, Jade, Max) sont prêts.
- **Le soleil** (`sun.py`) : de dos, l'épi en spirale ; il se retourne vraiment ; 5 humeurs (calme, il chante, il
  surveille avec les paupières à moitié fermées, fâché avec les yeux rouges, il rit la bouche grande ouverte) ;
  12 rayons en deux tons qui ne tournent qu'au vrai retour (le « ding », avec l'anneau vert) et quand on gagne.
- **La cour** (`cour.py`) : piste corail avec ses couloirs, ligne de départ, damier et arche d'arrivée, herbe,
  barrières, arbres, buissons, fleurs, bancs, panier de basket, l'école au fond, collines et nuages (qui passent
  derrière le soleil, jamais devant).
- **Le rendu doux** (`shaders/soft_toon.gdshader`) : ombre teintée de lilas, petit reflet, liseré de lumière.
- **Le niveau 1-1 jouable** (`scripts/level.gd`, `scripts/hud.gd`) :
  - le moteur est **traduit ligne à ligne** de `js/game/` (mêmes réglages, mêmes dés dans le même ordre, mêmes calculs
    sur 32 bits) : la partie se déroule **exactement** comme dans la version web ;
  - la carte d'intro, le chant (étoile « POW » derrière le vrai signal, mot piège rayé), « OUF ! », « OUPS ! » et la
    toupie, la bannière « PIÈGE ! », « DÉPART ÉCLAIR ! », la barre jusqu'à l'arrivée avec les rivaux, ta place, la
    main ou la touche Espace du tutoriel, les rivaux qui arrivent, la fête et les résultats (étoiles une par une,
    classement, Rejouer) ;
  - **les 6 langues**, avec les textes de la version web (`tools/export_i18n.js` les copie : rien n'est réécrit) ;
  - comme dans la version web, **rien ne passe devant le visage du soleil** : un petit texte qui tomberait dessus
    descend juste sous lui (le chant reste au-dessus).
- **La caméra** : derrière toi et un peu sur la droite ; ta tête tourne vers elle, et on voit un peu ton visage de
  côté. Le soleil est toujours au même endroit du ciel, juste au-dessus de l'horizon, en portrait comme en paysage.
  Toi, tu cours dans le couloir de droite, les rivaux à ta gauche : en 3D, ils ne te cachent jamais.

### Les chiffres
- **Moteur identique** à la version web sur 8 essais (`tools/tests/test_godot.py`) ; le 1-1 joué jusqu'aux résultats
  dans les 6 langues, sans erreur, et le « OUPS ! » au bon moment : **8/8 et 7/7**.
- **Poids** de la version web Godot (`essai-godot/`) : 42,8 Mo, dont le moteur 39,5 Mo ; **environ 13 Mo à
  télécharger** une fois compressé (gzip). C'est surtout le moteur Godot : on pourra le réduire plus tard (un moteur
  compilé sans les parties inutiles). La version web actuelle, elle, fait moins de 1 Mo.
- `tools/export_godot.py` refait `essai-godot/` et y met les licences à livrer avec le jeu (Godot et ses composants,
  la police Fredoka).

### Pas encore fait (prochaines étapes)
- Les sons et la musique.
- Les accessoires des 5 tenues spéciales (chapeau de paille, pyjama, vampire, dino, roi) : elles ont pour l'instant
  leurs couleurs, sans accessoire.
- Les autres niveaux, le parc, la plage et la montagne, les tentations du monde 2, les boss, la carte, le casier, les
  missions, la course infinie, le défi du jour, les 2 joueurs, la sauvegarde, le SDK Poki.
- Les émojis des textes sont enlevés (la police n'en a pas) : ils reviendront en dessins.
- Pas encore essayé sur un vrai téléphone (seulement dans Chrome, sans carte graphique).

## v2.7 — les graphismes ✨

La demande : retravailler les graphismes dans le code (le coureur, les rivaux, le soleil avec ombres, reflets et
petites animations, la lumière du coucher de soleil, les effets quand on gagne ou qu'on est grillé), **et** prendre des
images d'artistes gratuites (Kenney), avec des captures avant/après. « Fais tout ça ».

### La règle qui change
- Jusqu'ici : « tout est dessiné en code, rien n'est téléchargé ». Maintenant, le jeu contient **7 petites images
  d'effets** du « Particle Pack » 1.1 de **Kenney** (kenney.nl). Elles sont en licence **CC0** (domaine public) : libres
  pour un jeu publié, même vendu, sans obligation de citer. On les cite quand même, dans le README.
- Elles sont réduites et rangées **dans le code** (`js/render/sprites-data.js`, 22 Ko). Toujours **rien à télécharger**
  pendant le jeu, et le jeu marche toujours en double-cliquant sur `index.html`. `tools/make_sprites.py` refait ce
  fichier à partir du pack (copie GitHub « Calinou/kenney-particle-pack » : le site de Kenney n'était pas joignable
  depuis l'espace de travail).
- **Pourquoi pas les personnages de Kenney** : ils ne vont pas avec le jeu, où le coureur est vu de dos, dans son propre
  style. Les personnages restent dessinés en code ; on prend les effets.

### Nouveau
- **Les effets** (`js/render/effects.js`, avec `js/render/sprites.js` qui teint et dessine les images) :
  - la poussière et la fumée en vraies bouffées (de la couleur du sol, avec le relief de l'image) ;
  - des étincelles à 4 branches qui scintillent (étoiles ramassées, combos, feux d'artifice du boss, verglas) ;
  - des traits de vitesse doux ;
  - des confettis qui se retournent en tombant, et des confettis brillants ;
  - les gouttes de boue et de sueur ont un reflet.
- **Grillé** : des braises montent avec la fumée et le point où le regard brûle palpite. Trois petites étincelles
  tournent autour de la tête (toi, les rivaux, le duo). Le BOUM d'un rival qui craque fait un éclair.
- **Gagné** : une lueur dorée, une gerbe d'étincelles de toutes les couleurs et des scintillements autour du coureur
  (fin de niveau, record battu en course infinie, manche gagnée à 2 joueurs).
- **Le coureur et les rivaux** (`js/render/characters.js`) :
  - un ombrage doux (le corps, les bras et les jambes ont l'air ronds) ;
  - un reflet brillant sur les cheveux et les chaussures, et une ombre au sol plus douce ;
  - un petit balancement d'un pied sur l'autre en courant, et l'épi qui rebondit.
- **Le soleil** (`js/render/sun.js`) :
  - des rayons en deux tons, comme du papier plié, et une ombre douce sur le bord ;
  - un reflet brillant en haut à gauche, **sous** le visage pour ne rien cacher, et un 2e petit éclat dans les yeux ;
  - de temps en temps, un scintillement sur le bord, toutes les 4,5 s, sans aucun rapport avec le jeu ;
  - la Lune a les mêmes retouches, en plus doux.
- **La lumière du soleil bas**, le soir et un peu le matin (`pal.dusk`, `js/render/palette.js`) :
  - l'horizon s'allume, et une brume dorée couvre les collines ;
  - le haut des personnages prend un liseré doré, et les ombres s'allongent vers nous ;
  - la nuit, la Lune donne un liseré froid.

### Ce qui ne change pas
- **Les signaux** : les yeux, le demi-tour, les rayons qui tournent et l'anneau vert du « ding » restent les seuls
  signaux. Rien de nouveau ne tourne au repos et il n'y a aucun anneau. Le reflet du soleil est sous son visage, loin de
  l'œil du faux dos (à droite). Le scintillement du bord arrive toutes les 4,5 s, quoi qu'il se passe.
- **Le jeu** : aucune règle, aucun réglage, aucun niveau ne change. `compare_frames.py` le vérifie maintenant image par
  image : l'état de la partie est identique (voir Tests).

### La vitesse et la qualité automatique
- **Mesure.** Elle a été faite sur l'ordinateur de test, **sans carte graphique** : c'est le pire cas, car tout le
  dessin passe par le processeur. Le dessin coûte **+22 à +38 %** en qualité haute, **+18 %** en moyenne et **+1 %** en
  basse. Sur un téléphone ou un PC, le dessin passe d'habitude par la carte graphique, où ces effets coûtent bien moins.
  Ce n'est pas encore vérifié sur un vrai téléphone.
- **Ce qui disparaît en baissant la qualité** :
  - en qualité moyenne : l'ombrage en dégradés et l'ombre longue ;
  - en qualité basse : on revient au dessin d'avant. Plus de reflets, de liseré ni de lueur du soir, et les particules
    redeviennent des ronds.
  - La qualité automatique baisse d'elle-même si le téléphone ralentit (`js/render/quality.js`).
- **Ce qui a été accéléré pendant la mise au point** :
  - les bouffées ne tournent plus image par image : le jeu choisit l'une de 4 copies déjà tournées d'un quart de tour ;
  - les images teintées sont gardées en ImageBitmap ;
  - la lueur de l'horizon est rangée dans le dégradé du ciel.
  - Résultat : les particules sont devenues presque 2 fois moins chères à dessiner.

### Tests
- `compare_frames.py` compare maintenant aussi **l'état du jeu** à chaque image : la position et la vitesse de chacun,
  ce que fait le soleil, le résultat. Contre une version d'avant la v2.7, toutes les images changent, et c'est voulu :
  ce sont les graphismes. Ce qui doit rester identique, c'est la partie. **Contre la v2.6 : 94 images différentes
  (voulues), 94/94 états de partie identiques.** Pour la suite, comparer avec la v2.7.
- `test_levels.py` : **140/140** (le temps par image : 7,84 à 7,86 ms pour 8 ms visées, au 1-7).
- `test_poki.py` : **173/173**.
- Simulation : **199/199**, mêmes chiffres qu'en v2.6.
- Build Poki : TOUT EST OK, `game.js` 730 Ko (232 Ko compressé).

### Pas encore vérifié
- **Sur un vrai téléphone** : la fluidité en qualité haute, et la lisibilité. Le reflet du soleil et l'ombre longue ne
  doivent jamais gêner pour voir s'il regarde.
- Les captures avant/après ont été faites dans un navigateur de test, toujours en qualité haute.

## v2.6 — le monde 4 « La montagne » ⛰️

La demande : « Maintenant, crée le monde 3, ou le 4 s'il est déjà créé. » La plage existait : voici la montagne. Les
pièges choisis par le joueur (« Pièges du jeu ») : **la descente et le verglas** (déjà dans la course infinie)
arrivent dans les niveaux, **les luges à l'arrivée** (comme les transats), **le reflet sur le lac gelé**, et les
pièges actuels. Rien d'autre. Le détail est dans `docs/WORLD4_DESIGN.md`.

### Nouveau
- **Le monde 4 « La montagne »**, 8 niveaux : La descente ⛷️, Le verglas 🧊, Les luges 🛷, Le lac gelé ❄️, Le slalom 🚩,
  Le chalet 🏠, La grande course de la montagne 🏂, et le boss **le Soleil des Neiges** ❄️. Il se débloque avec 12 ★ du
  monde 3 (« MONDE 4 DÉBLOQUÉ ! La montagne t'attend ⛰️ »). Le monde 5 reste « Bientôt ».
- **La descente** dans les niveaux : on court 1,3 × plus vite et on freine mal (0,4 s pour s'arrêter). On la voit : le
  sentier plus sombre avec des chevrons ▼, l'horizon qui penche, le vent. « DESCENTE ! » la 1re fois.
- **Le verglas** dans les niveaux : on glisse longtemps (0,6 s pour s'arrêter). Des plaques bleu pâle qui brillent,
  visibles de loin. « VERGLAS ! » la 1re fois.
- **La nouvelle règle de la montagne : près de la glace ou dans une descente, lâche dès le « 3 ».** C'est juste et
  vérifié : celui qui le fait (et attend le « ding ») gagne tous les niveaux de la montagne, à chaque essai. Pour ça, pas
  de chant express ni de bégaiement là où il y a du verglas. Grillé en glissant, la carte de fin le dit : « Lâché 0,13 s
  trop tard sur le verglas ! » et « Sur le verglas, lâche beaucoup plus tôt ».
- **Les luges** à l'arrivée (une de moins que d'enfants, comme les transats) : dessinées en luges, 🛷 dans le HUD,
  « 🛷 Inès s'assoit · encore 2 », « PLUS DE LUGE ! ».
- **Le lac gelé** : le reflet du soleil derrière un nuage se lit sur un lac gelé, toujours un peu visible au bout du
  sentier ; la glace ne bouge pas. « Sur le lac gelé, tu vois s'il te regarde ».
- **Le Soleil des Neiges** : bonnet rayé à pompon et masque de ski (de dos, on voit la sangle ; fâché ou pendant l'œil du
  faux dos, il remonte son masque), un air de montagne 8-bit (132 bpm), un son de pompon, et 6 coups spéciaux : « LE
  NUAGE DE NEIGE », « L'AVALANCHE DE PIÈGES », « LE RECOMPTAGE GLACÉ », « LE TROUPEAU DE SKIEURS », « LA DESCENTE
  EXPRESS » (son demi-tour est long : on s'arrête à temps sur la glace en lâchant dès le « 3 ») et « CACHE-CACHE ».
- **Le décor de la montagne** (`js/render/mountain.js`, tout dessiné en code) : neige, sentier de neige tassée, sommets
  enneigés à l'horizon (jamais devant le visage du soleil), sapins, bonshommes de neige, rochers, piquets de slalom,
  barrières, skis plantés, un chalet qui fume, un pylône de télésiège, quelques flocons (moins en qualité basse). Et sa
  page sur la carte : neige, sommets, lac gelé, sapins, traces de ski, chalet.
- **6 langues** pour tout ce qui est nouveau (bannières, luges, lac gelé, boss, noms et consignes des 8 niveaux).

### Changé
- **Les cerveaux voient le sol glissant** (`js/game/rivals.js`, `js/game/match.js`) : au « 3 », sur un sol glissant ou à
  moins de 9 m, ils lâchent tout de suite (`slick` : l'expert, le robot prudent et les rivaux « réguliers » et
  « prudents » toujours, le moyen 3 fois sur 4, le débutant une fois sur 2, Max le Fonceur une fois sur 3 : il glisse et
  se fait griller). Dans les mondes 1 à 3, rien ne glisse : **leurs résultats n'ont pas bougé d'un chiffre**.
- Le texte de fin du monde 3 dit maintenant « Monde 3 terminé ! La montagne t'attend ⛰️ ».
- Le reflet du nuage est dessiné après le sol du niveau (sinon une plaque de verglas lointaine pouvait cacher le visage
  reflété). Rien ne change ailleurs : au parc il n'y a pas de nuage, à la plage pas de sol glissant (et la cour est
  identique image par image).

### La difficulté (simulation, 300 essais par profil)
- Moyen : **54, 53, 49, 46, 41, 35, 31, 17 %** (le 4-1 est plus dur que le 2e niveau de la plage, 57 %, et plus facile
  que le Soleil Vacancier, 18 % ; le Soleil des Neiges est le dernier boss : visé 10–20 %).
- Expert : 97 à 100 %. Robot prudent : 1 à 11 %, jamais ★★★. La nuit fait perdre au plus 1 % des essais du moyen ; elle
  laisse aussi le temps à l'expert, qui anticipe toujours sur la glace. Durées : 37 à 40 s, boss 46,5 s.
- Le détail et les raisons (plaques courtes, rivaux qui arrivent pour que les luges comptent, pourquoi le moyen anticipe
  3 fois sur 4) : `docs/DIFFICULTY.md`.

### Tests
- `tools/simulate.js` : le monde 4 (objectifs, durées, nuit, robot prudent, début plus dur que la plage) ; **199
  vérifications**, toutes vertes. Les mondes 1 à 3 donnent exactement les mêmes chiffres qu'en v2.5.1.
- `test_levels.py`, tests 28 à 32 : la montagne juste (40 essais sur 40 pour celui qui lâche dès le « 3 » sur la glace,
  sur les 8 niveaux), la physique et l'écran de la descente et du verglas, la carte, les luges, le lac gelé, le boss, les
  6 langues ; le test 6 attend maintenant le monde 4 verrouillé et le monde 5 « Bientôt ». **139/140** : le seul rouge
  est le temps par image (8,3 ms pour 8 ms visées, au 1-7) ; il est rouge aussi avec la v2.5.1 sur la même machine (8,0
  à 9,7 ms), la montagne coûte autant que la cour et la plage.
- `test_poki.py` : **173/173** (le test des langues vérifie aussi toutes les phrases de la montagne). Le build Poki :
  TOUT EST OK. `compare_frames.py` contre la v2.4 : 18 images identiques, 76 différences voulues, **0 non voulue**.

### Pas encore vérifié
- **Sur un vrai téléphone** : voit-on le verglas assez tôt ? Comprend-on « lâche dès le 3 » ? La simulation suppose qu'un
  joueur moyen anticipe 3 fois sur 4 : si la montagne est trop dure ou trop facile, c'est ce chiffre qu'il faut revoir
  (`slick` du moyen), avant les niveaux.
- **L'air de montagne et le pompon** : écoutés seulement par les tests (ils vérifient qu'ils jouent).
- **Les traductions** de la montagne (noms du boss, bannières, consignes) : à faire relire (`docs/POKI_SUBMISSION.md`).

## v2.5.1 — la nuit et la 2e chance, la difficulté réglée sur un vrai joueur

Le retour du joueur après la v2.5 : « Quand on met la pub seconde chance, la nuit continue de descendre ; la nuit tombe
aussi beaucoup trop vite à partir du niveau 7. »

### Corrigé : la 2e chance quand la nuit tombe
- Avant : « +10 s de jour ». Le soleil remontait à peine, continuait de descendre, et la nuit retombait 10 s plus tard.
- Maintenant : après la vidéo, **le soleil remonte** (en 1,6 s, bien au-dessus de l'horizon) **et ne se couche plus**
  pendant cet essai. La barre de la nuit disparaît. Le bouton dit « 🎬 Le soleil remonte », et « LE SOLEIL RESTE
  LEVÉ ! » s'affiche (6 langues).
- Pareil après une 2e chance quand on a été grillé dans un niveau avec la nuit : sinon la nuit pouvait tomber juste
  après la pub.
- Quand la nuit tombe, le gros titre dit « LA NUIT TOMBE ! » (et plus de transat : « PLUS DE TRANSAT ! »), plus
  « GRILLÉ ! » : on n'a pas bougé devant le soleil.

### Changé : la difficulté, réglée sur un vrai joueur
- **Pourquoi la nuit tombait trop vite.** Le joueur « moyen » de la simulation lisait le mot en 0,28 s. Sur un vrai
  téléphone, lire « SOLEIL ! » (et pas « SOLDES ! », qui commence pareil) prend plutôt 0,36 s. Les demi-tours étaient
  donc trop courts pour lire à temps : on s'arrêtait à chaque « 3 » par prudence… et la nuit, réglée sur ce moyen trop
  rapide, tombait avant l'arrivée. Avec un joueur à 0,36 s, la nuit faisait perdre jusqu'à 3 essais réussis sur 4.
- **Le moyen est recalibré** : il lit le mot en 0,36 s et repart au « ding » en 0,29 s (le débutant lit en 0,45 s).
- **Les demi-tours sont plus longs** presque partout (+0,04 à +0,14 s ; le 1-1 et le 1-3 gardent à peu près les leurs) :
  le temps de lire le mot, puis de freiner.
- **Les nuits sont plus longues** : de +2 à +10 s (1-7 : 35,8 → 40,5 s ; boss du monde 1 : 39,6 → 49 s ; boss de la
  plage : 48 → 58 s). La nuit fait perdre au plus 5 % des essais du moyen (vérifié par la simulation) ; elle punit
  toujours celui qui s'arrête à chaque « 3 » et attend le « ding » même après un mot piège.
- Niveau 1-2 plus doux pour les débutants (demi-tour 0,77 s). Quelques niveaux un peu plus courts pour rester sous
  42 s, et 50 s pour le boss (2-5, 2-7, 2-8, 3-7). Défi du 2-6 : « Finis en moins de 42 s » (au lieu de « Arrive 1er », trop facile ici :
  les rivaux craquent). Objectif du 3-5 : 2 départs éclair (au lieu de 3).
- La courbe du moyen reste celle voulue : cour 100 → 32 % (boss), parc 73 → 28 %, plage 65 → 18 %. Expert ≥ 98 %.

### Tests
- `tools/simulate.js` : nouvelle vérification « la nuit ne fait presque jamais perdre le moyen (au plus 5 %) » ; le
  robot prudent n'a « presque jamais ★★★ (au plus 2 %) » (il gagne parfois une course quand tous les rivaux se sont
  fait griller) ; `REF_W1` réglée à nouveau ; **148 vérifications**.
- `test_poki.py`, test 31 : la nuit tombe, 🎬, le soleil remonte et ne se couche plus (25 s plus tard, toujours pas de
  nuit), et pareil après avoir été grillé. Vérifié avec l'ancien « +10 s » : le test le voit. **173 vérifications**.

### Pas encore vérifié
- Le ressenti sur un vrai téléphone : 0,36 s est une estimation (lire un mot et lâcher, sur téléphone). Si la nuit tombe
  encore trop vite, ou si c'est devenu trop facile, il suffit de le dire : tout se règle dans `levels/world*.js`
  (`night`, `turn`).

## v2.5 — les nouveaux pièges, le monde 3 « La plage » et la courbe de difficulté

Le retour du joueur : « Le faux dos, c'est le seul bon piège. Les autres ne sont pas dangereux : on a juste à
s'arrêter. » La v2.5 rend la prudence coûteuse et ajoute de faux signaux pour partir. Seuls les pièges choisis par le
joueur ont été faits. Le détail de chaque piège est dans `docs/TRAPS_DESIGN.md`, la courbe dans `docs/DIFFICULTY.md`,
la plage dans `docs/WORLD3_DESIGN.md`.

### Changé
- **Plus de « SO »**, partout (niveaux, course infinie, défi du jour, 2 joueurs, tutoriel, 6 langues) : le chant est
  « 1… 2… 3… » puis le mot. C'est le mot qui prévient ; l'hésitation devient le « 3… » qui dure. Les demi-tours sont un
  peu plus longs pour lire, réagir et freiner (niveaux +0,05 à +0,10 s, course infinie 0,50 s, 2 joueurs 0,65 s). Le
  dé de l'ancien « SO » est encore tiré : la suite des dés ne bouge pas.
- **Le « ding » du vrai retour dès le monde 1** (`SIGNAL_WORLD = 1`), avec les « DÉPART ÉCLAIR ! ».
- **Le niveau 1-4 s'appelle « Le recomptage »** (Max le Fonceur est toujours à battre) ; le 1-3 « Avant la nuit ».
- Tous les niveaux ont été réglés à nouveau (demi-tours, nuits, longueurs) : voir le tableau de `docs/DIFFICULTY.md`.

### Nouveau : la prudence coûte cher
- 🌅 **Le coucher du soleil** (du 1-3 au boss de la plage) : le soleil descend, le ciel passe au soir, une barre
  « jusqu'à la nuit » ; « LA NUIT TOMBE ! » = perdu. 🎬 2e chance : +10 s de jour.
- 🏖️ **Les transats** (plage 1, 4, 7) : un transat de moins que d'enfants ; le dernier arrivé a perdu, sans 2e chance.
- 🍦 **La glace qui fond** (plage 2, 6, boss) : une boule fond toutes les 4 s, les boules qui restent donnent les
  étoiles ; à l'arrivée, **la montagne de boules**. Le cornet ne cache jamais le soleil (6 boules dessinées, « ×n »).

### Nouveau : les faux signaux
- 🔁 **Le recomptage** (dès le 1-4 ; course infinie dès 50 m) : il recompte « 1… 2… » **en te regardant** : il ment.
- ✈️ **L'avion menteur** (plage dès le 3-3 ; course infinie dès 90 m) : une banderole « SOLEIL ! » pendant le chant
  (faux arrêt, on perd du temps) ou « ALLEZ-Y ! » pendant le regard (faux départ, grillé). Ce n'est jamais le soleil
  qui parle, et le mot de la banderole n'est jamais le mot de départ.
- 💧 **Le reflet dans l'eau** (plage dès le 3-5 ; course infinie dès 150 m) : le nuage cache le soleil, son reflet dans
  l'eau (le sable mouillé à la plage) montre son visage, l'œil du faux dos et l'anneau vert du « ding ».

### Nouveau : les rivaux
- 📣 **La fausse alerte** (dès le 1-7) : un rival qu'on voit crie « IL REGARDE PAS ! VAS-Y ! ». C'est une blague.
- 🐑 **Le troupeau** (2-7 et 3-7, niveaux seulement) : trois rivaux repartent ensemble… « TOUS GRILLÉS ! ». Un obstacle,
  jamais un objectif d'étoile. Un rival peut maintenant partir devant (`z0`).

### Nouveau : le monde 3 « La plage » (12 ★ du monde 2 pour l'ouvrir)
- 8 niveaux : Les transats, La glace qui fond, L'avion menteur, Le volley de plage, Le reflet dans l'eau, Le château
  de sable, La grande course de la plage, et le boss **le Soleil Vacancier 🏖️** (chapeau de paille, lunettes en cœur,
  musique calypso, 6 coups spéciaux, « Mon chapeau !! »).
- Décor dessiné en code (`js/render/beach.js`) : la mer, le sable mouillé, parasols, palmiers, châteaux de sable,
  ballons, seaux, coquillages, tour de maître-nageur, marchand de glaces, mouettes ; la page de la plage sur la carte.
- Les mondes 4 et 5 restent « Bientôt ».

### Règles respectées
- Chaque piège a un indice **qu'on voit** (jamais la couleur seule, jamais le son seul) ; aucun n'imite le « ding ».
- Les nouveautés tirent dans une 3e suite de dés (`mixSeed(graine, 7000 + cycle)`) : les niveaux et le défi du jour
  restent les mêmes pour tout le monde ; jamais `Math.random()` dans la logique.
- Tous les textes en 6 langues, sans jeu de mots français ; les mots du chant viennent de `L.chant`.
- Rien de téléchargé, les effets coûteux suivent la qualité automatique, rien dans la zone de la pilule Poki.

### Corrigé en route
- Un « 3 » juste après un mot piège effaçait le jugement de ce piège (le robot prudent avait ★★★ au 1-1).
- `S.Levels` n'exposait pas les boules qui tombent ni la montagne de glace (getters `plocs`, `cone`, `mountain`).
- Un 2e message sur la carte attendait la fin du 1er (0,9 s) : le test de la carte en tient compte.

### Tests
- `tools/simulate.js` : le monde 3, le robot prudent (profil `patient`), la référence `REF_W1` réglée en v2.5 ;
  **126 vérifications**, toutes vertes.
- `test_levels.py` : tests 19 à 27 (faux signaux, rivaux, la plage, son boss, la course infinie, le défi du jour
  identique pour deux joueurs) ; **112 vérifications**.
- `test_poki.py` : test 30 (plus de « SO », ni écrit ni dit, dans les 6 langues et tous les modes ; vérifié en
  remettant exprès un « SO… » : le test le voit) ; **168 vérifications**.
- Le test du conseil de fin (course infinie) tombait parfois : un encouragement « presque » (record, rang, moment de
  la journée à quelques mètres) passe avant le conseil du faux signal, c'est voulu. Il refait maintenant une partie
  jusqu'à voir le conseil, et vérifie qu'on n'a jamais le conseil générique à la place.
- `compare_frames.py` : contre la v2.4, les 14 images de la course infinie (sans chant à l'écran, de 0 à 900 m) sont
  identiques ; 76 des 80 images des niveaux changent, et c'est voulu (plus de « SO », coucher du soleil). Pour la suite,
  comparer avec la v2.5.

### Pas encore vérifié
- Le ressenti sur un vrai téléphone (lisibilité du reflet et des banderoles, sons, musique du boss), et la fréquence des
  faux signaux en course infinie sur de vraies parties. La liste des vérifications à faire est dans `docs/TESTS.md`.

## v2.4 — étape Poki 3 : sans partage, grands écrans, qualité automatique, daltoniens, 6 langues, dossier Poki

### Retiré
- **Tout le partage** (« personne ne va l'utiliser ») : bouton Partager, image à envoyer, grille d'emojis, story, journal des événements de la partie. `js/ui/share.js` et `js/ui/story.js` sont supprimés ; le défi du jour garde seulement le jour, l'essai et la distance. Plus aucun lien ni presse-papiers (test 12).

### Nouveau
- **Plein écran** : c'est le bouton de Poki, on n'en ajoute pas. **Grands écrans** : l'interface grandit avec la fenêtre (jusqu'à ×1,6, variable CSS `--uiz` = `S.uiZoom`), le canvas aussi ; si la fenêtre change beaucoup pendant une partie (plein écran, rotation), le jeu se met en pause (test 25).
- **Pas fixe de 1/120 s** (`js/main.js`) : le même joueur fait **exactement** la même partie à 30, 60 ou 120 images par seconde (test 26).
- **Qualité d'image automatique** (`js/render/quality.js`) : haute / moyenne / basse (résolution, particules, distance du décor), qui baisse si l'appareil rame et remonte s'il va bien, seulement pendant un moment calme (jamais pendant que le soleil se retourne). Réglage « Qualité : Auto / Haute / Basse » dans le menu pause (test 27).
- **Daltoniens** : le vrai signal (« SOLEIL ! ») a une étoile « POW » derrière lui, un mot piège démasqué perd l'étoile et se fait **rayer** (en plus de passer au vert et de trembler). Au début, piège et vrai signal se ressemblent toujours : il faut LIRE le mot, comme avant. Les étoiles vides de la carte sont plus petites et sombres. Vérifié en vision simulée (protanopie, deutéranopie, tritanopie) et par le test 28.
- **6 langues** : français, anglais, espagnol, portugais (Brésil), allemand, italien (`js/core/lang/*.js`, `js/core/i18n-apply.js`). La langue de l'appareil, sinon l'anglais ; bouton rond « FR » sur l'accueil pour changer, sans recharger, mémorisé. **Le chant change avec la langue** : SOLEIL ! / RED LIGHT! / ¡POLLITO! / BATATINHA! / SONNE! / STELLA!, 12 mots pièges qui commencent pareil dans chaque langue, même rythme partout (même partie, même défi du jour : test 29). La voix parle la langue choisie. Les mots pièges d'un niveau sont maintenant des numéros dans la liste de la langue (`levels/README.md`).
- **Dossier Poki** : `docs/POKI_SUBMISSION.md` (5 titres internationaux, titre réglable dans `GAME_TITLE` de `js/core/config.js`, descriptions EN/FR, commandes, catégories, règles de Poki, traductions à faire relire, ce qu'il te reste à faire).
- **Miniatures et vidéo** fabriquées à partir du vrai jeu : `python3 tools/thumbnails/make.py [--lang fr] [--video]` (carrés 1024 px, paysage 1920×1080, portrait 1080×1920, avec et sans titre, miniature animée 1080×1080 à 60 i/s). Mode vitrine `index.html?showcase=race|title` (dev seulement, retiré du build).

### Tests
- `test_poki.py` : tests 25 à 29 (grands écrans, même partie à toutes les vitesses, qualité, daltoniens, langues) ; 162 vérifications.
- `test_levels.py` : les tests de sauvegarde écrivent l'ancienne sauvegarde au chargement (plus fiable qu'un rechargement juste après un `localStorage.setItem`).
- `compare_frames.py` : 88/94 images identiques à la v2.2 ; les 6 autres sont les images où le vrai signal ou un mot piège est à l'écran (étoile « POW » / mot rayé) — sans ces deux dessins, les 94 sont identiques.
- En anglais, le chant est maintenant « RED LIGHT! » : les textes anglais qui parlaient de « SO » et « SOLEIL » ont suivi.

## v2.3 — étape Poki 2 : 4 corrections et les pubs récompensées

### Corrigé (vérification de la v2.2)
- **Un message ne cache plus « Touche l'écran pour rejouer »** (`js/ui/toast.js`). Sur un écran de fin (fin de course, défaite ou victoire d'un niveau, fin du mode 2 joueurs), les petits messages (« Série de 1 jour : +1 ⭐ », « Mission : +6 ⭐ »…) se placent juste au-dessus du panneau, jamais sur un bouton ni sur la consigne du bas. Le message ne se rétrécit plus non plus quand il est long (`width:max-content`).
- **La pilule Poki, à gauche OU à droite, avec un seul réglage** : `PILL.side` dans `js/platform/flow.js`. À droite, la colonne des boutons ronds se décale vers la gauche (variable CSS `--pr`), et le canvas laisse la place en haut à droite. `?debug=1&pill=1` dessine la zone en rouge pour la comparer à la vraie pilule dans le Poki Inspector ; `&pillside=right` essaie l'autre côté sans toucher au code. Explications : `docs/POKI_INTEGRATION.md`, section 6.
- **Une pub qui démarre en retard** (après les 5 s d'attente) ne passe plus par-dessus un jeu qui tourne : le jeu se fige, le son se coupe, les entrées sont bloquées, sans aucun événement pendant la pub ; à la fin, la partie est en pause (`gameplayStop` part alors). Aucune nouvelle pub n'est demandée tant que le SDK n'a pas répondu à la précédente.
- **Typographie française** : une espace insécable avant « ! ? : ; », à l'intérieur des « » et entre un nombre et son unité (« 0,08 s »), dans TOUS les textes français, avec une règle commune (`typoFr` / `typoAll`, `js/core/i18n.js`). Un « ! » ne peut plus se retrouver seul sur une ligne (carte d'intro du niveau 3 en paysage).
- **Accueil** : « Niveaux », « Infini » et « 2 joueurs » tiennent toujours dans leur bouton (`fitRow`, `js/ui/home.js`) : le texte rapetisse un peu, puis l'icône s'efface si ça ne suffit pas (640×360, 360×640…).

### Nouveau : les pubs récompensées (🎬) — `js/ui/reward.js`
- **2e chance** (niveaux et course infinie) : après « GRILLÉ ! », un bouton « 🎬 2e chance » (« 🎬 Continuer » en course infinie) à côté de « Réessayer » / « Rejouer ». Vidéo vue jusqu'au bout : on reprend EXACTEMENT là où on a été grillé, à l'arrêt, le soleil de dos, avec 1 s de protection (l'anneau). Une seule par essai / par partie. Jamais dans le défi du jour, en 2 joueurs, ni dans le niveau 1 en douceur. Ensuite, la ★★★ (défi) n'est plus possible (c'est écrit sur l'écran de résultats) et le meilleur temps n'est pas enregistré. En course infinie, rien n'est compté deux fois (partie, distance du jour, bonus de record et de rang) et le record se compare à celui d'avant la partie. Logique du niveau : `Match.revive` (`js/game/match.js`), la simulation ne l'utilise pas.
- **×2 ⭐** : sur l'écran de résultats, quand le niveau vient de rapporter des ⭐ pour le casier, « 🎬 ×2 ⭐ » à côté de « Suivant ». Une fois par résultat.
- **Essayer une tenue** : dans le casier, toucher une tenue pas encore achetée ouvre une fiche (« Acheter », et « 🎬 Essayer »). La tenue est portée tout de suite pour la PROCHAINE partie (niveau ou course libre), avec un badge « Essai », puis « Tu l'as aimée ? ». Jamais enregistrée comme achetée, oubliée au rechargement.
- **Les règles de Poki** sont respectées partout et mesurées par les tests : bouton normal vert, à gauche, plus large et aussi haut ; bouton 🎬 violet (jamais vert) avec l'icône caméra et une phrase « Regarde une courte vidéo pour… » ; récompense seulement si la vidéo a été vue jusqu'au bout ; jamais deux fois (jetons, double clic) ; pas de message sur les bloqueurs de pub ; jeu figé et muet pendant la vidéo ; **aucun bouton 🎬 en mode de secours** (sans SDK).
- Correction trouvée en route : après une pub récompensée, l'écran invisible qui bloque les clics pendant les pubs restait en place. Il disparaît maintenant à la fin de toute pub.

### Tests
- `tools/tests/test_poki.py` : 10 nouveaux tests (15 à 24) pour les 4 corrections et les 3 récompenses, dont les règles de Poki mesurées sur les boutons (couleur, taille, position, icône, phrase) ; le faux SDK sait maintenant montrer une vidéo récompensée, la refuser, n'en avoir aucune, et démarrer une pub en retard.
- `tools/tests/test_levels.py` : le test « Lâché 0,xx s trop tard » accepte l'espace insécable.

## v2.2 — étape Poki 1 : les fondations

Retours de la phase 2 : rien à signaler (la section était vide), donc rien à corriger avant de commencer.

### Nouveau
- **SDK Poki** branché proprement : `js/platform/poki.js` est le seul fichier qui lui parle (`init`, `loadingFinished`, `gameplayStart`, `gameplayStop`, `commercialBreak`, `rewardedBreak` prête mais pas utilisée, `movePill`). Il retient l'état (chargement, arrêté, en jeu, pub), ignore les événements en double ou pendant une pub, et a un **mode de secours** : sans SDK (double-clic hors ligne, bloqueur de pub, SDK qui ne répond pas), tout se passe comme si tout allait bien, sans erreur ni attente (2,5 s au plus au chargement).
- **Les événements partent tout seuls, au bon moment, dans tous les modes** (`js/platform/flow.js`) : `gameplayStart` au premier appui (jamais au chargement, jamais à l'affichage de la carte d'intro), `gameplayStop` à chaque arrêt (grillé, victoire, pause, fin de manche, onglet caché), `commercialBreak` avant Rejouer, Suivant, Recommencer, Reprendre et la Revanche du mode 2 joueurs. Une pub ne peut ni coûter ni donner un essai du défi du jour. Le tableau complet est dans `docs/POKI_INTEGRATION.md`.
- **Pendant une pub** : le jeu est figé, tout le son est coupé (effets, musique du boss, voix), l'écran et le clavier sont bloqués et tout est relâché. Après : le son revient (s'il était coupé par le joueur, il le reste), les entrées aussi, sans appui fantôme.
- **Vraie pause** : bouton ⏸ à côté du bouton son pendant la partie, **Échap** ou **P**. Menu dans le style du jeu : Reprendre, Recommencer (le niveau), Carte (ou Accueil), Son. Défi du jour : pas de Recommencer, « Abandonner le défi ». Pause automatique si l'onglet est caché ou si la fenêtre perd le focus. À la reprise : 1 seconde de grâce (le monde reste figé, un anneau se remplit, le joueur repart à l'arrêt et ne peut pas être grillé).
- **La page ne défile jamais** : Espace, flèches, Page suivante et la molette sont bloqués (sauf dans le casier, qui défile à l'intérieur).
- **Première expérience** :
  - 1re visite : ni titre, ni accueil, ni carte. Le niveau 1 s'affiche « prêt » et attend : une **main animée** montre le geste sur téléphone et tablette, une **touche Espace dessinée** sur PC. Un appui et on joue (moins de 3 secondes après l'ouverture).
  - **Niveau 1 en douceur** : si le soleil te voit bouger, pas de défaite : « OUPS ! », tu recules de 6 m en faisant la toupie, le soleil rigole (« VU ! »), puis la main lève le doigt : « LÂCHE ! ». Tutoriel visuel presque sans texte (« MAINTIENS », « LÂCHE ! », « REPARS ! »).
  - Après le niveau 1 : petite célébration avec les étoiles gagnées, puis directement la petite carte d'intro du niveau 2.
  - Après le niveau 2 : écran de résultats, puis Suivant → **la carte se présente** (les niveaux apparaissent un par un, « TA CARTE ! », une main montre ton niveau : « À toi ! »).
  - **Joueur qui revient** : accueil express avec un gros « CONTINUER – Niveau X » (un appui), et les autres modes plus petits (Niveaux, Infini, 2 joueurs).
- **Consignes selon l'appareil** : « Touche pour commencer » sur téléphone, « Clic ou Espace pour commencer » sur PC (cartes d'intro, de défaite, fin du défi). La 1re course infinie montre aussi la main (ou la touche Espace).
- **Zone de la pilule Poki** : sur téléphone, dans l'iframe de Poki, le coin en haut à gauche reste libre (les textes du haut à gauche se décalent de 56 px). Les boutons sont tous à droite.
- **Build Poki** : `node tools/build-poki.js` fabrique `dist/poki/` (index.html, un seul `game.js`, style.css) et `dist/soleil-poki.zip`, sans le mode debug, et vérifie tout (adresses externes, liens sortants, `localStorage` dans un try/catch, `console.log`, taille, `node --check`, fichiers entiers après le retrait du debug).
- **Mode debug** (version dev seulement) : `index.html?debug=1` affiche à l'écran chaque événement SDK avec son heure, les enchaînements interdits en rouge ; `&fakead=1` simule une pub de 2 s.

### Changé
- **La carte d'intro d'un niveau attend un appui** (avant : elle partait toute seule après 1,9 s). C'est cet appui qui lance la partie et envoie `gameplayStart`.
- **Partage sans adresse** : le texte et l'image de partage ne contiennent plus l'adresse de la page. Dans une iframe (Poki), le bouton « Image » est caché (le téléchargement y est bloqué) et le partage copie le texte.
- **Accueil** : « CONTINUER » (vert) remplace le gros « NIVEAUX » ; « Niveaux », « Infini » et « 2 joueurs » sont de petits boutons sur une ligne.
- **Échap** : pendant une partie, il ouvre le menu pause (qui a « Carte »). Ailleurs, il fait comme avant (carte → accueil, casier → fermé, fin de partie → accueil, niveau hors partie → carte).
- Pendant une partie, ⏸ prend la place de 🗣️ (et de 🏠 en mode Niveaux : le menu pause a « Carte »).

### Architecture
- Nouveaux fichiers : `js/platform/poki.js` (couche SDK), `js/platform/debug.js` (dev seulement, retiré du build), `js/platform/flow.js` (quand on est « en jeu », pauses pub, démarrage, appareil, pilule), `js/ui/pause.js` (pause), `js/ui/onboard.js` (premiers pas, « Continuer »), `js/render/tuto.js` (main et touche Espace dessinées). 63 scripts dans `index.html` (62 dans le build).
- `js/game/match.js` : niveau « en douceur » (`soft: { back: 6 }` dans les données du niveau) : événement `oops` au lieu de la défaite, recul animé, il faut lâcher pour repartir. Les autres niveaux suivent exactement le même code qu'avant.
- `js/audio/sounds.js` : `Sound.silence(raison, oui/non)` coupe tout le son pour le jeu (pub, pause, onglet caché) sans toucher au choix 🔊 du joueur (`Sound.quiet`).
- `js/main.js` : la boucle ne fait plus avancer le monde pendant une pause ou une pub ; elle synchronise `gameplayStart` / `gameplayStop` à chaque image.
- Nouvelle sauvegarde `soleil.onboard` (0 → 3). Les anciennes sauvegardes (record, parties, niveaux) passent directement à 3 : aucun ancien joueur ne revoit les premiers pas.
- Nouveaux textes en français et en anglais dans `js/core/i18n.js`.

### Simulation : le niveau 1 change, rien d'autre
- `REF_W1`, niveau 1 : le débutant le finit maintenant **100 %** du temps (avant : 66 %), car il ne peut plus perdre. Il prend en moyenne 0,4 « OUPS ! » par essai et finit en 27 s. Le contrôle « le débutant réussit le niveau 1 à 40-70 % » devient « au moins 90 % » et « en moins de 45 s ».
- Les 7 autres niveaux du monde 1 et tout le monde 2 n'ont pas bougé d'un chiffre (même sortie de `node tools/simulate.js` qu'en v2.1, à part la ligne du niveau 1).

### Inchangé (vérifié)
- Le jeu se dessine exactement comme avant : **94 images sur 94 identiques** contre la v2.1 (course infinie et monde 1, boss compris, `tools/tests/compare_frames.py`). Le niveau 1 aussi pour un bon joueur ; seuls changent ses nouveautés (main, « OUPS ! »), qui n'apparaissent pas dans ces images.
- Tests du mode Niveaux 66/66, anciennes suites vertes (V4 30/30, V3 55/55, mode solo V2 et test rapide V4 sans erreur), aucune erreur JavaScript.
- Nouveau : `tools/tests/test_poki.py`, 76/76 (tous les moments du tableau, tous les cas limites, avec et sans SDK, et le build Poki lui-même).

## v2.1 — nouveau look « jeu mobile »

### Changé
- **Boutons** : couleurs vives, gros contours, relief en bas et icônes blanches dessinées en SVG (aucune image téléchargée). Les boutons ronds (son, voix, casier, accueil) sont bleus.
- **Accueil** : logo « 1, 2, 3… SOLEIL ! » en relief (contour bleu, ombre bleu nuit), gros bouton bleu « NIVEAUX » avec un rond ▶, « Défi du jour » orange, « Course infinie » violet, « 2 joueurs » rose. Les infos du haut deviennent des pastilles (rang, record, missions, étoiles, série).
- **Casier** : panneau turquoise, rang dans un bandeau bleu, missions et médailles sur des cartes blanches, tenues sur une petite scène violette avec leur prix (⭐).
- **Carte des niveaux** : tuiles orange en relief avec leur numéro et 3 étoiles au-dessus, tuiles marron avec un cadenas doré pour les niveaux fermés, chemin de pavés blancs, bandeau bleu et onglets ronds pour les mondes.
- **Cartes** (intro, défaite, victoire, fin de partie, 2 joueurs) : panneau bleu en relief (rose pour les boss). Gros bouton vert « Suivant », « Rejouer » orange, « Carte » blanc ; « Partager » vert et « Image » orange en fin de partie.
- Petits téléphones et paysage : les boutons de l'accueil se compactent pour laisser de la place au logo et ne pas passer sous les boutons ronds.

### Architecture
- Nouveau fichier `js/ui/icons.js` : les icônes en SVG (`S.icon(nom)`, `S.setIcon(bouton, nom)`), chargé avant les écrans.
- `css/style.css` : couleurs de boutons en classes (`c-blue`, `c-green`, `c-orange`, `c-purple`, `c-pink`, `c-white`), chacune avec 4 teintes (reflet, face, bas, contour).
- `js/render/hud.js` : `drawLogo()` dessine le logo une fois par taille, puis le recopie (rapide).
- Les textes des boutons n'ont plus d'emoji devant (l'icône est dessinée à côté), en français et en anglais.

### Inchangé (vérifié)
- Le jeu lui-même se dessine exactement comme avant : 94 images sur 94 identiques (course infinie et monde 1, `tools/tests/compare_frames.py`). L'outil de comparaison coupe maintenant le son, pour que le boss donne toujours les mêmes images.
- Tests du mode Niveaux 66/66, anciennes suites vertes, aucune erreur JavaScript.

## v2 — phase 2 : le monde 2 « Le parc » et les tentations

### Nouveau
- **Les tentations** : pendant que le soleil te regarde, il essaie de te faire bouger. Elles sont décrites niveau par niveau dans les données (lesquelles, à quelle fréquence, lesquelles sont forcées à quel cycle), et se combinent sans se gêner (jamais deux au même endroit de l'écran).
  - ⭐ **étoile tentatrice** : une étoile dorée qui scintille et tinte devant toi ; au vrai retour, elle s'envole (« Pfff… ») ;
  - 🙃 **faux retour** : il tourne à moitié en grinçant… puis revient d'un coup : « HA ! » ;
  - 🤧 **éternuement** : « Aaah… AAAH… ATCHOUM ! », les yeux fermés (« > < »), mais toujours tourné vers toi ;
  - 😜 **moqueries** : 12 bulles en français et en anglais, tirées sans se répéter ;
  - 🪰 **mouche** : elle bourdonne, se pose sur ta tête, tu trembles ;
  - 💥 **rival qui craque** : le rival le plus proche bouge, flash, « BOUM », grosse fumée.
- **La règle, jamais contredite** : « Tant que le soleil est tourné vers toi, NE BOUGE PAS, quoi qu'il arrive. » La carte de défaite dit quelle tentation t'a eu (« Il était encore tourné vers toi ! », « Faux retour ! Attends le « ding » 🔔 »…).
- **Le « ding » du vrai retour**, toujours le même : son « ding-ding », visage complètement caché, rayons qui font un tour rapide, anneau vert. Les fausses fins ne l'imitent jamais en entier.
- **Résister rapporte** : popup « SANG-FROID ! », +1 ⭐ par tentation résistée (versées si tu finis), compteur dans les résultats.
- **Départ éclair** : repartir moins de 0,35 s après le « ding ». Nouveaux objectifs `quick` (« Fais 3 départs éclair ») et `resist`.
- **Première rencontre** : une indication très courte au-dessus du coureur, une seule fois par tentation (`soleil.temptSeen`).
- **Faux dos dans les niveaux** : activable, avec une fréquence, ou forcé à un cycle. Un gros œil dépasse (bien visible sur téléphone, cercle rouge qui pulse) : « HMM… », puis « HOP ! ». Les rivaux peuvent se faire avoir.
- **Boue placée à la main** dans les niveaux (`mud: [[début, fin]]`) : vitesse ×0,55, démarrage lent. Elle ralentit aussi les rivaux. Gros « SPLOTCH » à l'entrée, éclaboussures et bruits mouillés à chaque pas.
- **Monde 2 « Le parc »** : 8 niveaux (33 à 39 s pour le joueur moyen, 46 s pour le boss), dont le **BOSS « Le Soleil Farceur »** 🤡 (lunettes-nez-moustache, musique de cirque 8-bit, 6 farces annoncées, victoire « Mon nez !! » avec feu d'artifice).
- **Décor du parc** : pelouses, allée en gravier, bancs, réverbères, fontaine, kiosque, chênes, sapins, bouleaux, cerisiers en fleurs, massifs de fleurs, un cerf-volant, et des pigeons qui s'envolent quand tu arrives.
- **Carte** : le parc (étang avec canards, fontaine, chemin des 8 niveaux). Il se débloque avec **12 étoiles du monde 1** : animation (cadenas qui saute, confettis, « MONDE 2 DÉBLOQUÉ ! »), puis la carte bascule sur le parc. Onglets pour passer d'un monde à l'autre.
- **Sons** (tous synthétisés, rien à télécharger) : ding, grincement, « HA », éternuement, moquerie, scintillement, « Pfff », boum, splotch, pigeons, « boing », sang-froid, départ éclair, bourdonnement de la mouche.
- **Simulation** : trait « sang-froid » pour les 3 profils et les rivaux, tentations, faux dos et boue. Tableau des deux mondes dans `docs/LEVELS.md`.
- **Tests automatiques** du monde 2 (8 groupes, 26 vérifications) dans `tools/tests/test_levels.py`, et un outil qui compare le dessin du jeu image par image avec une ancienne version (`tools/tests/compare_frames.py`).

### Changé (architecture)
- **Deuxième suite de dés** (`lookConfig` dans `js/game/match.js`) : tout ce qui est nouveau dans le regard (tentations, faux dos) tire ses dés dans une suite à part, `mixSeed(graine, 5000 + n)`. Les 16 dés du chant ne bougent pas : le monde 1 donne exactement les mêmes parties qu'en phase 1.
- **Le soleil d'un niveau** a deux états de plus pour le faux dos (`peek`, `hop`) et un 2e regard (`sun.second`). Le vrai retour passe par une seule fonction, `trueReturn()`, qui émet `return` puis `clear`.
- **Les cerveaux** (`js/game/rivals.js`) ont deux réglages de plus par profil : `crack` (craquer) et `learn` (une tentation déjà vue fait moins craquer), plus les tables `TEMPT_K` et `CRACK_AT`. `Match.create` accepte `brainSeen` (tentations déjà connues).
- **Mondes** : un monde peut demander des étoiles d'un autre (`need` dans `levels/worlds.js`). `Levels.worldOpen()` le vérifie.
- **Décor par monde** : `drawLevelDecor` et `tintLevel` (`js/render/tempt.js`) choisissent le décor et la palette selon le monde. `render/ground.js` : la flaque est sortie de `drawPatches` dans `drawPuddle`, qui sert aussi aux flaques des niveaux.
- **Musique** : `Music.start(morceau)` choisit entre `cool` (le boss du monde 1, inchangé) et `farceur`.
- **Nouveaux fichiers** : `levels/world2.js`, `js/render/park.js` (décor du parc), `js/render/tempt.js` (dessins des tentations), `docs/WORLD2_DESIGN.md`.
- **Nouvelles clés de sauvegarde** : `soleil.temptSeen`, `soleil.worldsShown`, `soleil.lastLevel`. Les anciennes sont relues telles quelles, et la progression du monde 2 va dans `soleil.levels`, au même format.
- **Accueil** : le bouton « ▶ NIVEAUX » affiche le total d'étoiles des deux mondes et le nom du monde le plus avancé.
- **Carte** : le monde 2 n'est plus « Bientôt » ; les mondes 3 à 5 le restent.

### Inchangé (vérifié)
- **Monde 1** : la simulation donne exactement les mêmes chiffres (écart 0 point sur 24 lignes). Les niveaux se dessinent pixel pour pixel comme en phase 1 (80 images comparées sur 5 niveaux, portrait et paysage, avec le nouvel outil `tools/tests/compare_frames.py`). Le « ding » et les « DÉPART ÉCLAIR ! » ne commencent qu'au parc (`SIGNAL_WORLD`).
- **Course infinie** : pixel pour pixel identique (boue, verglas, descente, décor, 14 images comparées).
- Défi du jour, casier, tenues, rangs, mode 2 joueurs, partage : anciennes suites de tests vertes.

## v2 — phase 1 : les niveaux (monde 1 « La cour de récré »)

### Nouveau
- **Mode Niveaux**, devenu le bouton principal de l'accueil (« ▶ NIVEAUX », avec le total d'étoiles).
- **Carte du monde**, dessinée en canvas :
  - la cour de récré, l'école et un chemin à la craie ;
  - 8 niveaux, avec étoiles gagnées et cadenas, et le boss au bout ;
  - ton personnage, avec ta tenue, sur le dernier niveau débloqué ;
  - les mondes 2 à 5 visibles mais verrouillés (« Bientôt ») ;
  - au clavier : flèches et Entrée.
- **Moteur de niveaux** (`js/game/match.js`), sans affichage et partagé avec la simulation :
  - ligne d'arrivée ;
  - victoire ou défaite ;
  - 3 étoiles par niveau (finir, objectif, défi) ;
  - une graine par essai : la disposition reste fixe, mais le rythme du chant varie.
- **Écrans du mode Niveaux** :
  - carte d'intro de 1 à 2 s, passable d'un tap ;
  - HUD : barre de progression avec les rivaux, position « 2e/4 », distance restante ;
  - carte de défaite : « Lâché 0,08 s trop tard ! », « À 6 m de l'arrivée ! », relance en moins d'une seconde ;
  - résultats : classement, étoiles qui s'allument une par une avec son et confettis, boutons Suivant, Rejouer et Carte.
- **Rivaux** :
  - 10 enfants, 3 personnalités (Prudent 🐢, Fonceur ⚡, Régulier 🎯), décisions humaines et avec graine ;
  - quand ils sont grillés : tout noirs, fumée, chute ou colère, bulle « Nooon ! », retour au départ, et le soleil rigole ;
  - indicateur de ceux qui sont derrière toi.
- **8 niveaux** :
  1. Premiers pas (tutoriel intégré) ;
  2. Les hésitations ;
  3. La pluie de pièges ;
  4. Le Fonceur ;
  5. Le bégaiement ;
  6. Le chant express ;
  7. La grande course ;
  8. **BOSS « Le Soleil Cool »**.
- **Le boss** : il met ses lunettes, il y a une musique 8-bit (baissée pendant le chant), ses coups spéciaux sont annoncés, et sa barre de vie se vide. Victoire : lunettes envolées, feu d'artifice et fanfare.
- **Décor du monde 1** : piste rouge dans une cour en bitume, marelles à la craie, bancs, paniers de basket, plots, ballons.
- **Simulation** `tools/simulate.js` : 3 profils de joueurs, 300 essais par niveau. Les objectifs de difficulté sont vérifiés automatiquement (voir `docs/LEVELS.md`).
- **Progression sauvegardée** (`soleil.levels`). Les nouvelles étoiles rapportent des ⭐ pour le casier.

### Changé
- **Projet découpé** en dossiers et fichiers (`js/core`, `audio`, `game`, `render`, `modes`, `ui`), avec un seul objet global, `window.Soleil`. Il marche toujours en double-cliquant `index.html`.
- **Physique** : le pas de physique est sorti dans `js/game/physics.js` (`kinStep`). Elle est partagée par la course infinie, les niveaux, les rivaux et la simulation, avec les mêmes valeurs.
- **Accueil** : « Partie libre » s'appelle maintenant « ♾️ Course infinie ». Le défi du jour reste juste en dessous.
- **Ligne d'arrivée** : `drawFinish` accepte une distance, et sert au mode 2 joueurs et aux niveaux.

### Inchangé (vérifié par les anciennes suites de tests)
- Course infinie : rangs, missions, médailles, boss, fantôme, étoiles flottantes, nuage, descente, voix.
- Défi du jour (le même pour tout le monde), partage en texte et en image, mode 2 joueurs, casier et tenues.
- Les anciennes sauvegardes sont relues telles quelles.
