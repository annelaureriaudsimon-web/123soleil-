# Tests

## Tests automatiques

Astuce : si les tests de sauvegarde échouent avec le Chromium de Playwright, lance-les avec ton Chrome : `CHROME=/chemin/vers/chrome python3 tools/tests/test_levels.py`.

| Quoi | Commande | Ce qui est vérifié |
|---|---|---|
| Simulation des 32 niveaux | `node tools/simulate.js` | Expert au moins 95 % partout, menace dans les 10 premières secondes, durées (25–35 s dans la cour, 30–42 s au parc, à la plage et à la montagne, boss ≤ 45 s / ≤ 50 s), boss du moyen (15–35 % / 10–30 % / 10–20 % / 10–20 %), progression régulière, **niveau 1 en douceur : le débutant le finit au moins 90 % du temps, en moins de 45 s** (v2.2), le 1-3 à environ 85 % pour le moyen, chaque monde qui commence plus dur que le début du précédent mais plus facile que son boss, **le robot prudent** (v2.5 : presque jamais ★★★, au plus 2 % ; au plus 50 % à la fin de la cour, au plus 20 % ensuite), et **monde 1 identique à sa référence** `REF_W1` (réglée en v2.5.1), et (v2.5.1) **la nuit ne fait presque jamais perdre le moyen** (au plus 5 % de ses essais, dans chaque niveau ; le moyen lit le mot en 0,36 s, comme un vrai joueur). v2.6 : les mêmes vérifications pour la montagne, et le monde 4 qui commence plus dur que le 2e niveau de la plage. **199 vérifications, toutes vertes** (v2.6 ; les mondes 1 à 3 donnent exactement les mêmes chiffres qu'en v2.5.1). v2.7 (graphismes) : 199/199, mêmes chiffres qu'en v2.6. |
| Intégration Poki dans un vrai navigateur | `python3 tools/tests/test_poki.py` (Playwright, faux SDK `tools/tests/fake_poki_sdk.js`) | 203 vérifications (v3.4 : + le test 36, une musique par monde et le bouton Musique ; + 1 au test 35) ; v3.3.1 : 197 ( + le test 35, l'équilibre des bruitages et de la musique) ; v3.3 : 194 ( + le test 34, la musique « Soleil en récré » ; + 1 au test 12, la taille du jeu qui change pendant son chargement ; le test 33 ne parle plus de musique) ; v3.2 : 189 (+ le test 33 ; les vérifications du défi du jour et de la voix retirées ou remplacées) ; v3.1 : 184 (+ le test 32, les finitions avant Poki, et la 3D du build) ; avant : 173 (v2.5 : + le test 30, plus de « SO » ; v2.5.1 : + le test 31, la 2e chance quand la nuit tombe), détaillées plus bas. **173/173**, aucune erreur JavaScript (v2.7 aussi). **v2.8 : 173/173.** Un défaut du test est corrigé : l'attente du chargement regarde toutes les 50 ms, et plus à chaque image du navigateur, que certains tests coupent. |
| Build Poki | `node tools/build-poki.js` | Fabrique `dist/poki/` et `dist/soleil-poki.zip`, puis vérifie : aucune adresse externe sauf le SDK, aucun lien sortant, `localStorage` toujours dans un try/catch, aucun `console.log` ni code de debug, moins de 8 Mo, `node --check` sur chaque JS, et chaque fichier entier après le retrait du debug ; v3.3 : la musique du jeu est dans le code, sans fichier audio. **TOUT EST OK.** |
| **Tableau de statistiques** (v3.1) | `node tools/build-poki.js` puis `python3 tools/stats/measure.py` (≈ 3 min ; Lighthouse : `npx lighthouse`, ou `LIGHTHOUSE=/chemin/vers/cli`) | Sur le build Poki, avec le faux SDK : les 4 notes Lighthouse (téléphone), le poids au démarrage (compressé), le temps avant de pouvoir jouer (téléphone moyen simulé : processeur ÷4, 4G lente), le temps d'une image (niveau 1-7), les erreurs de la console. Écrit `dist/stats.json` : à comparer avant / après une modification |
| Mode Niveaux dans un vrai navigateur | `python3 tools/tests/test_levels.py` (Playwright) | 140 vérifications (v2.5 : les 3 mondes, les faux signaux, les rivaux, la plage, la course infinie ; v2.6 : la montagne, tests 28 à 32), détaillées plus bas. **139/140 sur la machine de test, aucune erreur JavaScript** : le seul rouge est le temps par image (8,3 ms pour 8 ms visées au 1-7). Il est rouge aussi avec la v2.5.1 sur cette machine (8,0 à 9,7 ms) : c'est la machine, pas la montagne (mesuré : la montagne coûte autant que la cour et la plage, 7 à 11 ms selon les essais). **v2.7 : 140/140** (7,84 à 7,86 ms par image ; cette mesure varie d'un essai à l'autre, voir la vitesse du dessin dans `CHANGELOG.md`). **v2.8 : 143 vérifications**, dont 3 pour les personnages 3D. Cet ordinateur n'a pas de vraie carte graphique, donc le jeu y garde le dessin d'avant ; le test force la 3D et vérifie : toi et les rivaux du 1-7 dessinés en 3D, les poses et la physique à moins de 0,5 ms par personnage (0,10 à 0,16 ms), l'image à au plus 1,5 ms de plus que le dessin d'avant (les deux mesurés en alternance). **142/143** : le seul rouge est l'ancien temps par image (9,5 ms pour 8 ms visées). Il est rouge aussi pour la v2.7 sur cette machine le même jour (8,5 à 10,2 ms). **v3.5 : 165 vérifications** (test 33 revu pour la vraie cour d'école, test 34 nouveau : la cour en paysage et ses couleurs le soir et la nuit ; test 10 : la comparaison « 3D forcée / dessin d'avant » finit chaque image avant d'arrêter le chrono). **v3.6 : 190 vérifications** (tests 33 et 34 revus, test 35 nouveau : la direction artistique de la cour). **189/190, aucune erreur JavaScript** : le seul rouge est encore l'ancien temps par image au départ du 1-7 (8,5 à 10,9 ms ; la v3.5, mesurée en alternance le même jour, 7,8 à 8,0 ms). **164/165 sur la machine de test, aucune erreur JavaScript** : le seul rouge est l'ancien temps par image au départ du 1-7 (8,1 à 9,6 ms pour 8 ms visées, selon les essais) ; la v3.4, mesurée le même jour sur cette machine, est rouge aussi (8,2 à 10,5 ms). Mesurées en alternance, 4 fois chacune : 6,6 ms (v3.4) contre 7,1 ms (v3.5) au départ du 1-7 ; la nouvelle cour coûte environ 0,5 ms de plus par image sur un téléphone en hauteur. |
| Comparaison avec la version d'avant, image par image | `python3 tools/tests/compare_frames.py <dossier de la version d'avant>` | La course infinie et le monde 1 se dessinent exactement pareil (même graine, même hasard visuel, même robot ; SDK coupé, joueur qui revient). **94/94 images identiques** contre la v2.1 ; contre la v2.2 : 88/94, les 6 autres étant les images avec le vrai signal ou un mot piège à l'écran (étoile « POW » / mot rayé, v2.4). **v2.5 contre la v2.4 : 18/94 identiques, 76 différences voulues** (les images des niveaux : plus de « SO », coucher du soleil), **0 non voulue** ; les 14 images de la course infinie sont identiques. **v2.6 contre la v2.4 : pareil (18 + 76, 0 non voulue)** : la montagne ne change rien aux autres mondes. **v2.7** : le test compare aussi **l'état de la partie** à chaque image (position et vitesse de chacun, ce que fait le soleil, le résultat). Contre une version d'avant la v2.7, toutes les images changent, et c'est voulu (les graphismes) : ce qui doit rester identique, c'est la partie. **Contre la v2.6 : 94 différences voulues, 0 non voulue, 94/94 états de partie identiques.** Pour la suite, comparer avec la v2.7. **v2.8 contre la v2.7 : 94/94 images identiques, 94/94 états de partie identiques.** Sans vraie carte graphique, le jeu garde le dessin d'avant : le test prouve que ce filet de sécurité est exactement l'ancien dessin, et que three.js ne change pas le hasard visuel du jeu (il a son propre générateur). **v3.6 contre la v3.5 : 94/94 états de partie identiques** (la logique n'a pas bougé), 94 différences voulues, 0 non voulue : les 80 images des niveaux (la cour) et les 14 de la course infinie, dont l'arbre 3D est le nouvel arbre ; le test vérifie que, sans les images 3D, ces 14 images sont identiques au pixel près. |
| **Version Godot** (en préparation) | `python3 tools/tests/test_godot.py <chemin de Godot 4.7>` | Le moteur traduit en GDScript joue **exactement** comme la version web : 8 essais (1-1 ×3, 1-2, 1-3, 1-5, 1-6 ×2 avec 4 cerveaux) comparés ligne à ligne (mots du chant, regards, OUF, OUPS, rivaux grillés, positions toutes les 0,5 s, résultat, y compris une nuit qui tombe). Puis le **niveau 1-1 jouable**, sans écran : un cerveau le joue jusqu'aux résultats dans les **6 langues**, sans erreur de script, et un joueur qui court encore quand le soleil se retourne reçoit « OUPS ! » à 4,24 s, sans jamais être grillé. Enfin, **les personnages souples**, dans le labo des mouvements : à l'arrêt net (la statue), les bras, la tête et l'épi partent sur leur lancée (pic de vitesse), puis plus rien ne bouge 3,2 s plus tard (toi, Zoé avec ses rubans, la cape du vampire, la queue du dino, le bonnet de nuit du pyjama) ; les autres scènes du labo (dont les 8 tenues du casier en rang) et le labo sans la physique souple tournent sans erreur. **8/8, 7/7 et 11/11.** (Les tentations du monde 2 arriveront avec leur étape.) |
| Syntaxe | `for f in js/*.js js/*/*.js levels/*.js tools/*.js; do node --check $f; done` | Aucune erreur de syntaxe (76 fichiers du jeu + les outils ; le build Poki le refait). v2.8 : 77 fichiers du jeu, plus `tools/web3d/*.js`. |

### Ce que vérifie `test_poki.py` (v2.2, v2.3 : tests 15 à 24 pour les corrections et les pubs récompensées, v2.4 : tests 25 à 29, v2.5 : test 30, v2.5.1 : test 31, v3.1 : test 32, v3.2 : test 33, v3.3 : test 34, v3.3.1 : test 35, v3.4 : test 36)

- **v3.4** — 36 une musique par monde : les 4 versions (la cour, le parc, la plage, la montagne), chacune son tempo, et le monde 5 prendra celle de la cour ; un niveau de chaque monde joue sa version et repart du début (d'un niveau à l'autre, sans repasser par la carte) ; la course infinie joue celle de la cour ; le bouton Musique de la pause : « Musique : non » coupe la musique, pas les bruitages, et le choix est gardé (même après un rechargement, et pour la musique d'un boss) ; « Musique : oui » la remet. Les tests 34 et 35 couvrent aussi les 4 versions (jouées en entier ; aussi fortes à 1 dB près).

- **v3.3.1** — 35 l'équilibre : chaque bruitage joué seul, hors temps réel, et mesuré avec le filtre « K » de la norme EBU R128 (force « M », sur 0,4 s), comparé à la musique du jeu : le chant (1, 2, 3, SOLEIL, LUNE) entre +2 et +8 dB au-dessus d'elle, aucun autre bruitage au-dessus de +10,5 dB, et les musiques (la nôtre et celles des boss) ne baissent que d'environ 4 dB pendant le chant. Avec les réglages d'avant la v3.3.1, les deux premières vérifications échouent.

- **v3.3** — 34 la musique « Soleil en récré », jouée par le code : la partition (32 mesures de 16 pas, 124 battements par minute, une boucle de 62 s, des accords connus) ; un tour entier joué hors temps réel et « écouté » temps par temps (jamais saturé, jamais muet, sauf les deux temps où elle se fige) ; dans le jeu : muette sur l'accueil, joue note après note dans un niveau, s'arrête en pause (plus une note) et avec 🔊 et reprend là où elle s'était arrêtée, se tait pendant un boss et sur la carte, la partie suivante (course infinie) la reprend au début, plus bas pendant le chant, joue à 2 joueurs, aucun fichier audio téléchargé.

- **v3.2** — 33 un appui sur l'accueil (décor ou Espace) ouvre le prochain niveau, plus la course infinie ; la langue de l'appareil toute seule (un téléphone en italien), avec son drapeau sur le bouton rond ; plus de voix (rien n'est dit pendant une course, plus de bouton 🗣️). Test 3 : les niveaux en grand avec les 4 mondes ; test 29 : les 6 drapeaux avec leur nom dessous.

- **v3.1** — 32 les finitions avant Poki : la page n'interdit plus le zoom (le jeu bloque le sien : `touch-action: none`) ; « 1, 2, 3… » pendant le chargement, compté comme plus grand affichage (LCP) puis retiré ; la page GitHub ne demande pas le SDK Poki (console vide) ; la 3D n'est téléchargée qu'après `gameLoadingFinished` et seulement avec une vraie carte graphique (dans l'ordre, avec `?v=`), jamais sans WebGL 2 ; tablettes (1024×768, 768×1024) en commandes tactiles ; tutoriel visuel à la 1re visite ; intro du boss passable. Test 13 : `game3d.js` se charge dans le build.

- **v2.5.1** — 31 la 2e chance quand la nuit tombe : au 1-7, on ne bouge plus jusqu'à la nuit ; la carte propose « 🎬 Le soleil remonte » ; après la vidéo, « LE SOLEIL RESTE LEVÉ ! », le soleil remonte bien haut en 2 s, et 25 s plus tard la nuit n'est toujours pas retombée ; pareil après une 2e chance quand on a été grillé. Vérifié avec l'ancien « +10 s de jour » : le test le voit (la nuit retombe).

- **v2.5** — 30 plus de « SO » : dans les 6 langues, une 1re partie (tutoriel), deux courses libres (dont une depuis 170 m : recomptages, avions, reflets, boss), le défi du jour, les 2 joueurs et 8 niveaux des 3 mondes (hésitations, bégaiement, express, nuage, les 3 boss) ; le chant n'affiche que « 1 », « 2 », « 3 », des mots pièges et le vrai mot ; ni le chant, ni les petits textes, ni la voix ne disent l'ancien début (« SO… », « RED… », « PO… », « BA… », « STE… », ni « SOOOO… ») ; aucun texte de la langue ne le contient. Vérifié en remettant exprès un « SO… » dans le chant et dans un texte : le test le voit.

- **v2.4** — 25 grands écrans (1920×1080, 2560×1440, 2560×1080, 1680×1050, 1024×768 : interface agrandie, rien ne dépasse ; pause si la fenêtre change beaucoup) ; 26 même partie, même temps et même place à 30, 60 et 120 images/s ; 27 qualité qui baisse sur un processeur ralenti ×4 et ×6, seulement à un moment calme, et le réglage du menu pause ; 28 daltoniens (étoile « POW » mesurée en pixels derrière le vrai signal et le piège au début, plus d'étoile et un trait blanc sur le piège démasqué) ; 29 langues (les 6 langues ont tous les textes de l'anglais, les phrases des niveaux, missions et tenues, 12 mots pièges qui commencent comme le vrai signal ; même niveau joué par le même robot = même résultat au 1/10 000 de seconde dans les 6 langues ; même défi du jour ; bouton « FR » → carte des 6 langues → Deutsch sans recharger ; langue mémorisée ; pas de bouton de langue en partie).

- **1re visite** : directement le niveau 1 « prêt » (pas de titre, d'accueil ni de carte), main ou touche Espace, prêt en moins de 3 s ; rien ne bouge et aucun `gameplayStart` sans appui ; un appui → `gameplayStart`, une fois.
- **Niveau 1 en douceur** : « OUPS ! » au lieu de la défaite, il faut lâcher pour repartir ; à la fin, pas d'écran de résultats ni de pub, la petite carte d'intro du niveau 2 ; après le niveau 2, Suivant → la carte se présente, sans pub.
- **Joueur qui revient** : gros « CONTINUER – Niveau 3 », autres modes plus petits ; la carte d'intro attend l'appui.
- **Pause** dans chaque mode : Échap, P, bouton ⏸ ; menu (Recommencer le niveau / Carte, Recommencer / Accueil, pas de Recommencer dans le défi) ; monde figé ; reprise = `commercialBreak` + `gameplayStart` + 1 s de grâce immobile ; Recommencer ; Carte et Accueil sans événement de plus.
- **Pub** : jeu figé (le temps du jeu ne passe pas), son coupé, écran bloqué, clavier ignoré ; après : `gameplayStart`, son rendu, aucun appui fantôme ; le son coupé par le joueur le reste ; une pub ne change pas l'essai du défi.
- **Cas limites** : appui pendant le ralenti de la défaite, double tap très rapide sur Rejouer (une seule pub, un seul essai, relance en quelques ms), onglet caché et fenêtre quittée (une seule pause, un seul `gameplayStop`), casier ouvert depuis l'écran de fin, défi déjà joué, retour à la carte en plein niveau, 2 joueurs (GO, fin de manche, Revanche).
- **Sans SDK, bloqueur de pub, SDK qui ne répond pas** : le jeu marche pareil ; dans le dernier cas, le titre s'affiche pendant l'attente (2,5 s au plus).
- **La page ne défile jamais** (Espace, flèches, Page suivante, molette ; le casier défile à l'intérieur) ; **mode debug** (journal à l'écran, doublon affiché en rouge).
- **Dans une iframe** (comme sur Poki) : zone de la pilule protégée sur tactile, pas de décalage à la souris ; **aucune trace du partage** (v2.4 : ni bouton, ni lien, ni presse-papiers). v3.3 : la taille du jeu change pendant son chargement (provoqué après chacun de ses scripts, comme une page Poki qui se met en place autour de l'iframe) : aucune erreur, l'accueil est là.
- **Le build Poki** (`dist/poki`) dans le navigateur, avec et sans SDK : 1re visite, appui, pause, reprise, et aucun mode debug dedans.
- **Le journal de tous les tests** : jamais deux fois le même événement de suite, rien pendant une pub, rien avant `gameLoadingFinished`.

### Ce que vérifie la suite Playwright

Monde 1 (phase 1) :
- le parcours accueil → carte → niveau → résultats → niveau suivant ;
- la défaite chiffrée et la relance en moins d'une seconde ;
- la graine : même essai = mêmes événements ;
- le mot piège forcé, et l'absence de `Math.random()` dans le moteur, les cerveaux, la physique et les niveaux (monde 2 compris) ;
- l'équité : l'expert réussit 120 essais sur 120 sur chaque niveau ;
- les rivaux grillés, puis renvoyés au départ ;
- les cadenas, la plage verrouillée par les étoiles du parc, la montagne par celles de la plage (v2.6), « Bientôt » (monde 5) et le clavier sur la carte ;
- les anciennes sauvegardes intactes ;
- la mise en scène du boss ;
- l'anglais, le paysage et le petit écran ;
- le temps par image ;
- v2.8 : les personnages 3D, la 3D étant forcée (dessinés en 3D, ce qu'ils demandent au processeur) ;
- v3.0 → v3.6 (tests 33 et 34) : le décor 3D du monde 1 (v3.6 : 17 objets dont 3 sortes d'arbres, posés au sol, à la
  bonne taille), la vraie cour d'école : le chemin dégagé (rien à moins de 3,5 m de son milieu, sur tout le 1-8), aucun
  objet en miroir de l'autre côté à la même distance, le même décor à chaque essai, la brume plus légère seulement dans
  le monde 1 ; en paysage, l'école posée au sol à gauche et bien visible au départ, loin du soleil, le terrain de basket
  (bien bleu) et le préau ; le soir et la nuit, le terrain et le bitume s'assombrissent comme les objets, et le soir le
  bitume prend la teinte orangée ; la carte garde l'école de face ; le crédit Meshy (jardinières et toboggan) dans la
  pause du monde 1.
- v3.6 (test 35) : la direction artistique de la cour, aux 3 moments de l'aperçu (il reste 120, 90 et 62 m), en hauteur
  et en paysage : la couleur moyenne du sol n'est pas un gris neutre (chaude) ; une ombre sous chaque objet dessiné ;
  aucun décor sur le soleil ni ses rayons (la zone du soleil, marge comprise, identique au pixel près avec et sans le
  décor) ; l'horizon a ses plans de fond ; « PIÈGE ! », « PAS PIÉGÉ ! » (même lancé pile sur la bannière) et « HÉ HÉ ! »
  ne se chevauchent jamais (60 images) ; en qualité basse, une image de la cour en moins de 16 ms.

v2.6, la montagne (tests 28 à 32) :
- **la montagne juste** : le joueur qui lâche dès le « 3 » sur un sol glissant (au mot ailleurs) et attend le « ding » gagne **40 essais sur 40** sur chacun des 8 niveaux, sans jamais être grillé en glissant ; l'expert au moins 95 sur 100 ; le robot prudent au plus 6 sur 30 ;
- **la descente et le verglas** : le bon sol au bon endroit (et rien de glissant à la plage), 10,4 m/s dans la descente, 0,2 / 0,3 / 0,6 s pour s'arrêter (depuis 8 m/s), les cerveaux qui lâchent dès le « 3 » près de la glace ; à l'écran : « DESCENTE ! » (l'horizon penche, le vent), « VERGLAS ! » ; grillé en glissant : « Lâché … trop tard sur le verglas ! » et « Sur le verglas, lâche beaucoup plus tôt » ;
- **la carte et le décor** : la montagne verrouillée (« Gagne 12 ★ dans le monde 3… »), l'animation à 12 étoiles, la neige de sa page et des bords du sentier, les 3 luges du 4-3 (« 🛷 Inès s'assoit · encore 2 »), le lac gelé sous le nuage (« Sur le lac gelé, tu vois s'il te regarde ») ; le monde 5 « Bientôt » (test 6) ;
- **le Soleil des Neiges** : intro, bonnet et masque, air de montagne (132 bpm), coups spéciaux annoncés, victoire, monde 4 terminé ;
- **les 6 langues** : tous les textes de la montagne, les noms et consignes des 8 niveaux traduits, le « 3 » écrit dans chaque consigne (le test 29 de `test_poki.py` vérifie aussi toutes les phrases des niveaux).

v2.5 (tests 19 à 27) :
- **les faux signaux** (moteur) : le recomptage « 1… 2… » pendant le regard, l'avion « ALLEZ-Y ! » (jamais le mot de départ) et l'avion « SOLEIL ! » pendant le chant, le nuage et son reflet ; bouger pendant l'un d'eux = grillé, avec la bonne explication ; les niveaux d'avant tirent les mêmes dés ;
- **à l'écran, dans les 6 langues** : ce qu'on voit (le « 1 » du recomptage, la banderole, les yeux du soleil cachés par le nuage et visibles dans la flaque), ce qui grille, le conseil de fin ;
- **les rivaux** : la fausse alerte (un rival qu'on voit crie, lui ne bouge pas ; sa bulle porte son prénom) et le troupeau (3 rivaux, tous grillés, une seule annonce « TOUS GRILLÉS ! », jamais avec moins de 3 rivaux) ; l'expert les ignore, le moyen s'y fait griller ;
- **la plage juste** : l'expert réussit au moins 95 essais sur 100 de chaque niveau ; le robot prudent au plus 3 sur 30 ;
- **la carte** : la plage verrouillée (« Gagne 12 ★ dans le monde 2… »), l'animation à 12 étoiles, son sable ;
- **les transats et la glace** : sans transat, perdu sans 2e chance ; une boule fond toutes les 4 s, les étoiles viennent des boules qui restent, la montagne à l'arrivée ;
- **le Soleil Vacancier** : intro, chapeau et lunettes en cœur, calypso (144 bpm), coups spéciaux annoncés, victoire, monde 3 terminé ;
- **la course infinie** : le recomptage jamais avant 50 m, l'avion jamais avant 90 m (v3.2 : le défi du jour retiré) (mêmes faux signaux, au même cycle) pour deux joueurs, le conseil de fin qui nomme le faux signal.

Monde 2 (phase 2) :
- **la règle** : bouger pendant l'éternuement (yeux fermés), le faux retour (à moitié tourné), l'œil du faux dos ou l'étoile = grillé, avec la bonne explication ;
- **le « ding »** n'arrive qu'aux vrais retours (710 vrais retours et 266 faux dos sur 125 essais) ; un faux dos passe toujours par l'œil avant le « HOP ! » ; les 6 tentations apparaissent ;
- **l'équité** : l'expert réussit au moins 95 essais sur 100 sur chacun des 8 niveaux du parc ;
- **la boue** : ×0,55 de la vitesse max, pour toi comme pour les rivaux ;
- **la carte** : monde 2 verrouillé avec le bon message, animation à 12 étoiles, niveau 1 ouvert et niveau 2 fermé, onglets ;
- **résister rapporte** : indication la 1re fois seulement, « SANG-FROID », ⭐ bonus versées, départs éclair comptés, progression du monde 2 sauvegardée ;
- **le Soleil Farceur** : intro, lunettes-nez-moustache, musique de cirque, farces annoncées, victoire ;
- **les textes** : tous les nouveaux textes existent en français et en anglais (aucun « undefined »).

### Le reste du jeu n'a pas bougé

| Quoi | Résultat |
|---|---|
| Anciennes suites de la course infinie, du défi du jour, des 2 joueurs, du casier et des tenues | v2.2 : V4 30/30, V3 55/55, mode solo V2 et test rapide V4 sans erreur. En 2 joueurs, deux vérifications suivent le changement voulu de la v2.2 : pendant le match, ⏸ remplace 🏠 et Échap ouvre la pause (qui a « Accueil »). |
| Course infinie, comparée image par image à la version d'avant (`compare_frames.py`) | 14 images sur 14 identiques au pixel près (portrait et paysage, de 0 à 900 m : boue, verglas, descente, décor). |
| Niveaux 1, 3, 5, 7 et 8 du monde 1, comparés image par image à la version d'avant (`compare_frames.py`) | 80 images sur 80 identiques au pixel près (portrait et paysage, boss compris). |
| Simulation | v2.2 : seul le niveau 1 change (débutant 66 % → 100 %, niveau en douceur). Les 7 autres niveaux du monde 1 et tout le monde 2 : mêmes chiffres qu'en v2.1, à 0 point près. |

## La v3.6 : 4 vérifications rapides (la direction artistique de la cour)

1. **Le début d'un niveau du monde 1**, sur ton PC (en paysage) : le sol est un bitume chaud (gris beige rosé) avec des
   taches, des fissures et des jeux peints ; l'école est à gauche, loin du soleil ; chaque arbre a sa grille ou son
   carré de terre, et chaque objet son ombre, qui s'étire vers toi.
2. **L'horizon** : plus de grillage ; l'herbe, puis des toits, la ville et son clocher, les collines, de plus en plus
   pâles, et le sol se fond dans le ciel. Rien ne touche le soleil ni ses rayons, même au loin.
3. **Le soir** (niveau 1-7 ou 1-8) : tout prend une teinte orangée, les ombres s'allongent, un liseré doré borde les
   arbres et les bancs du côté du soleil ; la nuit, tout bleuit.
4. **Un piège évité** : « PAS PIÉGÉ ! » ne passe jamais sur « PIÈGE ! » (il se place juste au-dessus ou en dessous).

## La v3.5 : 4 vérifications rapides (la vraie cour d'école)

1. **Le début d'un niveau du monde 1**, sur ton PC (en paysage) : l'école est posée au sol à gauche, le terrain de
   basket peint en bleu à droite, le grillage vert et des arbres au fond, une marelle de couleur juste devant toi.
2. **En courant** : l'allée de platanes, les bancs et les jardinières fleuries ; à gauche la cible, le toboggan sur son
   tapis, le bac à sable, le préau (toit de tuiles, dessins des enfants) puis une table de ping-pong ; à droite le coin
   jardin, le petit terrain de foot et ses buts, le slalom de plots. Rien ne gêne les rivaux sur le chemin.
3. **Sur ton téléphone en hauteur** : l'école se voit au départ, à gauche ; le jeu reste fluide.
4. **Le soir et la nuit** (niveau 1-7 ou 1-8) : la cour se dore puis bleuit, sol compris (avant, il restait clair).

## La v3.4 : 3 vérifications rapides (une musique par monde, le bouton Musique)

1. **Un niveau de chaque monde** : la cour a sa musique d'origine ; le parc, une flûte et des oiseaux ; la plage, un steel
   drum et du reggae ; la montagne, une boîte à musique et des grelots. Toutes se figent aux mêmes moments.
2. **La pause** : « Musique : non » coupe la musique, les bruitages restent ; le choix est gardé la fois suivante.
3. **🔊** coupe toujours tout, musique comprise.

## La v3.3.1 : 2 vérifications rapides (les bruitages)

1. **Un niveau, puis la course infinie** : le « 1, 2, 3… SOLEIL ! » s'entend bien, sans faire sursauter ; la musique ne
   disparaît plus pendant le chant, elle baisse juste un peu.
2. **Se faire attraper** : le rayon qui grille reste le moment le plus fort, mais sans couvrir tout le reste.

## La v3.3 : 4 vérifications rapides (la musique « Soleil en récré »)

1. **Un niveau** (pas un boss) : la musique démarre ; elle baisse pendant « 1… 2… 3… SOLEIL ! », puis revient.
2. **Pause et 🔊** : elle s'arrête ; à la reprise, elle repart là où elle en était.
3. **Un boss** : c'est sa musique à lui ; **l'accueil et la carte** : pas de musique.
4. **La course infinie et les 2 joueurs** : elle joue, et repart du début à chaque nouvelle partie.

Son volume est celui des musiques de boss (sous les bruitages) : s'il te paraît trop bas ou trop fort, c'est un seul nombre
(`THEME_VOL`, `js/audio/music.js`).

## La v3.2 : 5 vérifications rapides (accueil, langues, musique)

Note : la voix du soleil et le défi du jour ont été retirés en v3.2 : dans les listes plus anciennes ci-dessous, saute les
étapes qui en parlent.

1. **Accueil** : touche le décor (ou Espace) : la carte d'intro du prochain niveau s'ouvre, pas la course infinie.
2. **Niveaux** : sous « JOUER / CONTINUER », le gros bouton bleu « Niveaux » montre tes étoiles et les 4 mondes.
3. **Langues** : le bouton rond en haut montre le drapeau de ta langue ; touche-le : 6 drapeaux avec leur nom dessous.
4. **Plus de voix** : en course infinie, le soleil ne parle plus ; plus de bouton 🗣️ en haut.
5. **Musique** : elle est arrivée en v3.3 (voir plus haut).

## La v2.8 : 6 vérifications rapides (les personnages 3D)

L'ordinateur de test n'a pas de vraie carte graphique : la 3D n'y a été vue qu'en la forçant, lentement. C'est donc sur
ton téléphone et ton PC qu'il faut regarder.

1. **Fluidité** : joue le 1-7 (5 rivaux) sur ton téléphone. Si ça saccade, la qualité baisse d'elle-même. Si ça saccade
   encore, les personnages redeviennent des dessins plats après quelques secondes : c'est le filet de sécurité.
   Dis-moi si ça arrive, et sur quel téléphone.
2. **L'arrêt net** : lâche au « SOLEIL ! ». Tu dois voir tes bras partir en V, la cape ou les rubans continuer un peu,
   puis plus rien ne bouge. On doit voir tout de suite que tu es arrêté.
3. **Grillé** : le personnage tourne au charbon, avec la fumée et les étincelles autour de la tête.
4. **Le casier** : les 8 tenues de face, en 3D ; la fiche d'une tenue (le roi, le vampire, le dino).
5. **La carte et les 2 joueurs** : ton personnage sur la carte ; J1 et J2 avec leur numéro dans le dos.
6. **Comparer** : ajoute `?chars=2d` à l'adresse pour revoir le dessin d'avant, et `?chars=3d` pour forcer la 3D.

## La v2.7 : 6 vérifications rapides (les graphismes)

1. **Fluidité** : joue un niveau du soir (1-8, 3-8) sur ton téléphone. Si ça saccade, la qualité automatique doit
   baisser d'elle-même en quelques secondes (menu pause : le réglage « Auto »). En qualité basse, on retrouve le dessin
   d'avant (particules rondes, sans reflets).
2. **Le soleil** : il brille (reflet en haut à gauche, rayons en deux tons). Est-ce que tu vois toujours aussi bien
   quand il se retourne et quand il te regarde ? Le petit scintillement du bord (toutes les 4,5 s) ne doit jamais te
   faire croire à un signal.
3. **Le soir** : l'horizon s'allume, le haut de ton coureur a un liseré doré et son ombre s'allonge vers toi.
4. **Grillé** : fumée, braises, et trois étincelles qui tournent autour de la tête.
5. **Gagné** : une gerbe d'étincelles de couleur et une lueur dorée autour du coureur, puis les confettis (certains
   brillent).
6. **Les tenues** (casier) : l'ombrage et le reflet des cheveux vont bien avec toutes les tenues (casquette, capuche
   de dino, couronne…).

## La v2.6 : 6 vérifications rapides (la montagne)

1. **Ouvrir la montagne** : il faut 12 ★ dans la plage. Pour tester sans les gagner : dans la console du navigateur,
   `Soleil.WorldMap.open(); Soleil.Levels.open('w4-1', false)`.
2. **4-1 « La descente »** : à la 1re descente, « DESCENTE ! » s'affiche, l'horizon penche, on va plus vite. Lâche dès
   le « 3 » : tu t'arrêtes à temps. Lâche au mot : tu glisses et tu es grillé (« … trop tard dans la descente ! »).
3. **4-2 « Le verglas »** : on voit les plaques bleues de loin ; « VERGLAS ! » la 1re fois ; sur la glace, on glisse
   longtemps. Est-ce que tu as le temps de voir la plaque et de lâcher au « 3 » ? (sur téléphone, en plein soleil aussi)
4. **4-3 « Les luges »** : 🛷 ×3 en haut ; quand un rival arrive, « 🛷 … s'assoit · encore 2 » ; le dernier a perdu.
5. **4-4 « Le lac gelé »** : derrière le nuage, le reflet sur le lac gelé se lit bien (son visage, l'œil du faux dos,
   l'anneau vert du « ding »).
6. **4-8 le Soleil des Neiges** : bonnet à pompon et masque de ski, l'air de montagne ; quand il se fâche ou pendant
   l'œil du faux dos, il remonte son masque (on voit ses yeux). Les flocons ne gênent pas pour lire son visage.

## La v2.5.1 : 3 vérifications rapides (la nuit)

1. **La nuit au 1-7 et au boss.** Joue normalement (lis le mot, ne t'arrête pas à chaque « 3 ») : tu dois arriver avant
   la nuit, avec un peu d'avance. Si tu t'arrêtes à chaque « 3 » et attends le « ding » même après un mot piège, elle
   peut tomber : c'est voulu.
2. **🎬 quand la nuit tombe.** Le titre dit « LA NUIT TOMBE ! » (pas « GRILLÉ ! »), le bouton « 🎬 Le soleil remonte » ;
   après la vidéo, le soleil remonte et ne se couche plus, la barre de la nuit disparaît (`?debug=1&fakead=1` pour une
   fausse vidéo).
3. **🎬 après avoir été grillé** dans un niveau avec la nuit : pareil, le soleil remonte et reste levé.

## La v2.5 : 10 vérifications rapides sur ton téléphone et ton PC

Les tests automatiques disent que tout marche et que c'est juste ; ils ne disent pas si c'est **lisible** et **amusant**
sur un vrai téléphone. C'est ça qu'il faut regarder. Pour aller vite aux niveaux : joue-les dans l'ordre, ou teste en
mode debug (`index.html?debug=1&fakead=1` pour les boutons 🎬).

1. **Plus de « SO ».** Course libre, un niveau et 2 joueurs : le soleil dit « 1… 2… 3… » puis le mot, jamais « SO… ».
   Avec la voix 🗣️ en course infinie : pareil. En anglais (`?lang=en`) : jamais « RED… » tout seul.
2. **Le « ding » dès la cour (1-1).** À chaque vrai retour : « ding-ding », anneau vert, rayons qui tournent.
3. **Le coucher du soleil (1-3).** Le soleil descend, le ciel passe au soir, la barre « jusqu'à la nuit » ; fais exprès
   de t'arrêter à chaque « 3 » : « LA NUIT TOMBE ! » (pas « GRILLÉ ! »), puis 🎬 « Le soleil remonte » : il remonte
   et ne se couche plus (v2.5.1).
4. **Le recomptage (1-4).** Il compte « 1… 2… » en te regardant. Est-ce qu'on comprend qu'il ment (son visage) ?
   Bouge : « Il comptait en te regardant… ».
5. **La fausse alerte (1-7) et le troupeau (2-7).** La bulle du cri a le prénom du rival, ne cache ni le soleil ni le
   chant, en portrait comme en paysage. Le troupeau : trois enfants partent ensemble et brûlent, « TOUS GRILLÉS ! ».
6. **La plage se débloque** (12 ★ dans le parc) : cadenas qui saute, « MONDE 3 DÉBLOQUÉ ! », la carte de la plage.
7. **Les transats (3-1) et la glace (3-2).** Les transats à l'arrivée, « 🏖️ Inès s'assoit · encore 1 » ; arrivé
   dernier : « Plus de transat ! », sans 🎬. La glace : « PLOC ! » toutes les 4 s, le cornet ne cache jamais le
   soleil, la montagne de boules à l'arrivée.
8. **L'avion menteur (3-3).** La banderole se lit bien sur téléphone ; le soleil reste visible. « SOLEIL ! » sur la
   banderole pendant le chant : on comprend que ce n'est pas lui ? « ALLEZ-Y ! » pendant son regard : bouge → grillé.
9. **Le reflet (3-5).** Derrière le nuage, le reflet dans le sable mouillé : visage, œil du faux dos, anneau vert.
   **À regarder en plein soleil**, et en qualité « Basse » (menu pause) : il doit rester lisible.
10. **Le Soleil Vacancier (3-8).** Chapeau et lunettes en cœur, calypso qui baisse quand il chante, 6 coups annoncés ;
    victoire : « Mon chapeau !! », « SOLEIL VACANCIER BATTU ! 🏖️ », « Monde 3 terminé ! ».

Et en course infinie : le recomptage après 50 m, l'avion après 90 m, le reflet après 150 m, chacun avec sa bannière la
1re fois ; grillé par l'un d'eux, la carte de fin dit pourquoi.

## L'étape Poki 3 (v2.4) : 8 vérifications rapides sur ton téléphone et ton PC

1. **Plus de partage** : fin de course, résultats, défi du jour joué : aucun bouton Partager ni Image.
2. **Grand écran** : sur PC, mets le jeu en plein écran (ou une grande fenêtre) : les boutons et les panneaux grandissent, rien n'est coupé. Pendant une partie, passer en plein écran met le jeu en pause.
3. **Qualité** : menu pause → « Qualité : Auto » ; appuie pour passer à Haute, puis Basse (image un peu moins nette, moins de confettis), puis Auto.
4. **Daltoniens** : en course, « SOLEIL ! » a une étoile jaune pâle « POW » derrière lui ; un mot piège démasqué est rayé d'un trait blanc.
5. **Langue** : accueil → bouton rond « FR » → « English » : tout passe en anglais tout de suite, le chant devient « 1, 2, 3… RED LIGHT! » (v2.5 : sans « RED… » avant). Recharge la page : toujours en anglais. Remets « Français ».
6. **Une autre langue** : `index.html?lang=de` (ou es, pt, it) : un niveau en entier, la défaite, les résultats, le casier, la pause : aucun texte qui dépasse, aucun texte français oublié.
7. **Voix** : en espagnol, active la voix 🗣️ en course infinie : elle compte en espagnol (si ton appareil a une voix espagnole ; sinon, message « No hay voz en español… » et les sons 8-bit).
8. **Miniatures** : `python3 tools/thumbnails/make.py --video` puis ouvre `dist/thumbnails/en/` : 9 images et une vidéo de 5 s.

## L'étape Poki 2 (v2.3) : 8 vérifications rapides sur ton téléphone et ton PC

Les pubs récompensées n'apparaissent qu'avec un SDK : teste-les sur la version dev avec `index.html?debug=1&fakead=1` (fausse vidéo de 2 s), ou dans le Poki Inspector.

1. **Fin de course, message** : fais une course libre le premier jour (« Série de 1 jour ») et fais-toi griller vite : le message est au-dessus du panneau, « Touche l'écran pour rejouer » reste lisible en bas.
2. **🎬 2e chance** (niveau 3) : fais-toi griller, appuie sur « 🎬 2e chance » : la fausse vidéo, puis tu repars exactement au même endroit, à l'arrêt, avec l'anneau. Refais-toi griller : plus de 🎬.
3. **Gagner après une 2e chance** : l'écran de résultats dit « ★★★ … (impossible après une 2e chance) ».
4. **🎬 Continuer** (course libre) : la course continue, la distance et le fantôme aussi ; à la 2e défaite, une seule partie est comptée.
5. **🎬 ×2 ⭐** : gagne un nouveau niveau : le nombre de ⭐ double, le bouton devient « ✓ Fait ».
6. **🎬 Essayer une tenue** : casier → une tenue verrouillée → « 🎬 Essayer » : badge « Essai », tu la portes à la course suivante, puis « Tu l'as aimée ? ».
7. **Sans SDK** (double-clic sur `index.html`, sans `?debug`) : aucun bouton 🎬 nulle part.
8. **Accueil sur petit écran** (PC à 640×360, petit téléphone) : « Niveaux », « Infini », « 2 joueurs » tiennent dans leur bouton.

## L'étape Poki 1 (v2.2) : 8 vérifications rapides sur ton téléphone et ton PC

1. **1re visite** : ouvre le jeu dans une fenêtre de navigation privée. Tu arrives directement dans le niveau 1 ; une main appuie sur l'écran (sur PC : une touche Espace s'enfonce). Un appui et ça part.
2. **« OUPS ! »** : dans le niveau 1, cours pendant que le soleil regarde. Tu recules en faisant la toupie, le soleil dit « VU ! » et rigole, la main lève le doigt : « LÂCHE ! ». Lâche, attends qu'il se retourne, repars.
3. **Enchaînement** : fin du niveau 1 → étoiles, puis la petite carte du niveau 2. Fin du niveau 2 → résultats → Suivant → la carte apparaît (« TA CARTE ! », puis une main sur le niveau 3).
4. **Pause** : pendant une partie, ⏸ (à côté du son), Échap ou P. Le menu : Reprendre, Recommencer, Carte/Accueil, Son. Reprendre : un anneau vert d'une seconde, tu repars à l'arrêt.
5. **Changer d'application** en pleine partie, puis revenir : le jeu t'attend en pause.
6. **Accueil** (quand tu reviens) : gros bouton vert « CONTINUER – Niveau X ».
7. **PC** : Espace, flèches et molette ne font jamais bouger la page ; les cartes disent « Clic ou Espace pour commencer ».
8. **Mode debug** : `index.html?debug=1` montre chaque événement Poki en bas à gauche (rien en rouge) ; `&fakead=1` montre une fausse pub de 2 s : tout s'arrête, plus de son, puis ça repart.

La liste complète à faire dans le Poki Inspector est dans `docs/POKI_INTEGRATION.md` (section 10).

## Le nouveau look (v2.1) : 5 vérifications rapides sur ton téléphone

1. **Accueil** : le logo en relief, les 4 gros boutons colorés et les pastilles du haut se lisent bien, en portrait et en paysage. Rien ne passe sous les boutons ronds (son, voix, casier).
2. **Appui** : chaque bouton s'enfonce quand on appuie (le relief disparaît), puis fait son travail.
3. **Casier** : les tenues sur la scène violette, les prix avec ⭐, « Portée ✓ » en vert ; une tenue trop chère tremble.
4. **Carte** : les tuiles orange avec leur numéro et leurs étoiles, les cadenas dorés, le chemin de pavés, les onglets des mondes ; toucher une tuile fermée la fait trembler.
5. **Fin de niveau** : gros bouton vert « Suivant », « Rejouer » orange, « Carte » blanc ; fin de partie : « Partager » vert, « Image » orange.

## Les 10 tests manuels les plus importants de la phase 2 (sur ton téléphone)

1. **Le parc se débloque.** Avant 12 ★ dans la cour : touche l'onglet « 2 » de la carte, le message « Gagne 12 ★ dans le monde 1 pour le débloquer 🔒 » s'affiche. Gagne la 12e étoile, puis reviens sur la carte :
   - le cadenas saute, confettis, « MONDE 2 DÉBLOQUÉ ! », et la carte bascule sur le parc ;
   - ferme et rouvre la carte : l'animation ne revient pas ;
   - les onglets 1 et 2 passent d'un monde à l'autre.
2. **Le « ding » (niveau 2-1).** À chaque vrai retour : « ding-ding », anneau vert, rayons qui font un tour rapide, plus aucun visage.
   - Repars juste après : « DÉPART ÉCLAIR ! ».
   - Coupe le son 🔊 : l'anneau vert et le visage caché suffisent-ils pour savoir quand repartir ?
3. **L'étoile tentatrice (2-1).**
   - La 1re fois seulement : « Il veut que tu bouges… NE BOUGE PAS ! » au-dessus du coureur.
   - Ne bouge pas : « SANG-FROID ! +1 ⭐ », l'étoile s'envole (« Pfff… »).
   - Bouge : grillé, « L'étoile était un piège 😏 ».
   - L'étoile ne doit jamais être cachée par ton personnage.
4. **Le faux retour (2-2).** Il tourne à moitié en grinçant… « HA ! ».
   - On ne doit pas pouvoir le confondre avec le vrai retour : pas de « ding », pas d'anneau, le visage reste à moitié visible.
   - Bouge pendant : « Faux retour ! Attends le « ding » 🔔 ».
5. **L'éternuement (2-6, ou la 1re farce du boss).** « Aaah… AAAH… ATCHOUM ! », avec les yeux fermés (« > < »).
   - Bouge pendant que ses yeux sont fermés : « Il était encore tourné vers toi ! ».
6. **La mouche et les moqueries (2-3).**
   - La mouche bourdonne, se pose sur la tête du coureur et il tremble. Elle doit rester visible sur un petit écran.
   - Les bulles de moquerie se lisent en portrait (sous le soleil) et ne cachent pas le chant.
   - La même phrase ne revient pas deux fois de suite.
7. **Le faux dos (2-5).** Le soleil tourne presque de dos, « HMM… », un gros œil dépasse avec un cercle rouge.
   - L'œil doit être bien visible sur téléphone, même en plein soleil.
   - Repars sur l'œil : « HOP ! », grillé, « Il faisait semblant ! Attends le « ding » 🔔 ».
   - Hugo ⚡ se fait parfois avoir.
8. **La boue (2-4).**
   - 1re flaque : gros « SPLOTCH » et bannière « BOUE ! ».
   - Dans la flaque, on repart au ralenti, avec des éclaboussures marron et des bruits mouillés.
   - Les rivaux ralentissent aussi dans les flaques.
9. **La grande course du parc (2-7), en paysage.**
   - 5 rivaux, de la boue et des tentations mélangées : deux tentations ne doivent jamais se superposer au même endroit.
   - Quand un rival craque : flash, « BOUM », grosse fumée, et le soleil rigole.
   - Rien ne doit saccader sur un téléphone moyen, même avec les pigeons et la fumée.
10. **Le Soleil Farceur (2-8), puis la cour.**
    - Intro « Tu vas rire… ou pleurer ! », lunettes-nez-moustache (« BOING »), musique de cirque qui baisse quand il chante, 6 farces annoncées.
    - Victoire : « Mon nez !! », feu d'artifice, « SOLEIL FARCEUR BATTU ! 🤡 », « Monde 2 terminé ! ».
    - Les ⭐ de sang-froid s'ajoutent bien au total du casier.
    - Rejoue ensuite un niveau de la cour : depuis la v2.5, le « ding » y est aussi.

## À vérifier aussi, si tu as le temps

- **Appareil en anglais** : tentations, indications, cartes de défaite et boss du parc sont traduits (« NERVES OF STEEL! », « He was still facing you! »).
- **PC** : Espace ou ↑ pour courir ; sur la carte, ← → puis Entrée ; Échap = retour.
- **Ancienne sauvegarde** : ton record, tes tenues, tes ⭐ et ta progression du monde 1 sont toujours là.
- **Les tests manuels de la phase 1** (tutoriel du niveau 1, défaite et relance, rivaux, boss du monde 1, anciens modes) restent valables : rejoue-les de temps en temps.

## Les 10 tests manuels de la phase 1 (toujours valables)

1. **Ouvrir sans connexion.** Coupe le Wi-Fi et les données, ouvre `index.html` (ou ton lien en ligne), touche **▶ NIVEAUX**. La carte s'affiche : la cour, l'école, les 8 ronds, le parc (verrouillé tant que tu n'as pas 12 ★), la plage (12 ★ du parc) et les mondes 4 et 5 « Bientôt ».
2. **Le tutoriel du niveau 1, sans lire de règles.** « MAINTIENS pour courir 👆 » disparaît dès que tu maintiens ; « LÂCHE ! » s'affiche au premier « SOLEIL ! » ; au 2e chant, le mot piège et la bannière « PIÈGE ! Il n'a pas dit SOLEIL 😏 ».
3. **Défaite claire et relance immédiate.** Cours sans t'arrêter : « GRILLÉ ! », la carte dit pourquoi et à combien de l'arrivée ; un tap relance tout de suite, sans carte d'intro.
4. **Victoire.** Confettis, étoiles qui s'allument une par une avec un son, classement, boutons Suivant / Rejouer / Carte, étoiles visibles ensuite sur la carte.
5. **Les rivaux.** Au niveau 2, Hugo ⚡ repart souvent pendant les longs « 3… » ; grillé, il devient noir, fume, dit « Nooon ! » et repart du début ; le soleil rigole.
6. **Le boss du monde 1.** Lunettes qui tombent du ciel, musique qui baisse pendant le chant, coups spéciaux annoncés, victoire avec lunettes envolées, feu d'artifice et fanfare.
7. **Fluidité.** Au niveau 7 (5 rivaux), rien ne doit saccader, même quand un rival fume.
8. **Portrait et paysage.** Sur la carte, puis pendant un niveau : barre de progression à gauche en paysage, chant lisible, cartes qui tiennent à l'écran.
9. **Les anciens modes, exactement comme avant.** Course infinie, défi du jour (un seul essai), 2 joueurs, casier ; ton record et tes tenues sont toujours là.
10. **Son coupé et retour en arrière.** 🔊 coupe aussi la musique du boss ; 🏠 ramène à la carte puis à l'accueil ; quitter l'appli puis revenir ne bloque pas le jeu.
