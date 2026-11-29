# Notes pour les phases suivantes

Ce fichier dit **où** et **comment** brancher la suite, sans avoir à tout relire. Il est à jour à la fin de la **v2.7** (les graphismes ; v2.6 : le monde 4 « La montagne »), après la **v2.5.1** (la nuit et la 2e chance, la difficulté réglée sur un vrai joueur), après la v2.5 (les nouveaux pièges, le monde 3 « La plage »), après la v2.4 (étape Poki 3 : 6 langues, grands écrans, qualité), la v2.3 (étape Poki 2 : corrections et pubs récompensées), la v2.2 (étape Poki 1 : SDK Poki, pause, premiers pas, build Poki), la phase 2 (monde 2 « Le parc ») et la v2.1 (nouveau look).

## L'architecture en 30 secondes

- **Fichiers.** `index.html` charge des `<script>` classiques dans l'ordre (63 fichiers ; le build Poki en réunit 62 dans un seul `game.js`, sans le mode debug). Il n'y a ni module ni `fetch()`, donc tout marche en ouvrant le fichier par double-clic. Le seul fichier externe est le SDK Poki, en `async` dans la version dev : sans lui, le jeu passe en mode de secours.
- **Objet global.** Il n'y en a qu'un : `window.Soleil`.
  - Chaque fichier est une fonction `(function (S) { … })(window.Soleil)`.
  - En haut, une ligne `const { … } = S;` liste ce qu'il utilise des fichiers chargés avant lui.
  - En bas, `Object.assign(S, { … })` liste ce qu'il partage.
  - Les variables partagées qui changent (état du jeu, coureur, soleil…) vivent directement dans `S` : `S.state`, `S.runner`, `S.watcher`, `S.mode`, `S.gtime`…
- **Ordre de chargement.** C'est celui de `index.html`. Un fichier ne peut utiliser **au chargement** que ce qui a été chargé avant lui. Dans une fonction appelée plus tard, `S.nom` marche toujours.
- **Moteur d'un niveau.** `js/game/match.js` (`S.Match`) est **pur** : il ne dessine rien et ne joue aucun son. Il range des événements dans `m.out`. Le navigateur (`js/modes/levels.js`) les transforme en sons, popups et bannières. La simulation (`tools/simulate.js`) fait tourner le même code dans Node.
- **Hasard.** Toutes les décisions de jeu passent par `mulberry32` + `mixSeed` (`js/core/rng.js`). Il y a **deux suites de dés** par cycle :
  - `cycleConfig` (`match.js`) : **16 dés, toujours dans le même ordre**, pour le chant (mots, pièges, express…). C'est la suite de la phase 1.
  - `lookConfig` (`match.js`, phase 2) : **24 dés** tirés d'une suite à part, `mulberry32(mixSeed(seed, 5000 + n))`, pour le regard (faux dos, durée de l'œil, tentations).
  - v2.5 : une **3e suite**, `mulberry32(mixSeed(seed, 7000 + n))` (16 dés, `cycleConfig`), pour les nouveautés de la v2.5 (recomptage, avion, fausse alerte, troupeau, nuage). En course infinie, `chant.js` a aussi sa suite à part, `mixSeed(S.runSeed, 7000 + S.cycleN)` : le défi du jour reste le même pour tous.
  - Pour une nouvelle mécanique, **ajoutez des dés à la fin** d'une suite (ou créez une 4e suite avec un autre décalage, par exemple `9000 + n`), sans décaler les autres : les niveaux existants gardent exactement le même comportement. C'est ce qui garantit que le monde 1 n'a pas bougé d'un chiffre en phase 2.
  - `Math.random()` est réservé aux effets visuels (particules, bulles des rivaux, ordre des moqueries).

## Poki (v2.2) : à respecter pour tout ce qui suit

Tout est décrit dans `docs/POKI_INTEGRATION.md` (le tableau de chaque moment du jeu et son événement SDK). L'essentiel :

- **Ne jamais appeler `PokiSDK` directement.** Tout passe par `S.Poki` (`js/platform/poki.js`), qui protège chaque appel et marche sans SDK.
- **Ne jamais envoyer `gameplayStart` / `gameplayStop` à la main.** `S.gameActive()` (`js/platform/flow.js`) dit si le joueur joue vraiment ; la boucle envoie l'événement quand la réponse change. Pour un **nouveau mode** : ajoutez une ligne dans `gameActive()` (quand il est « en jeu »), une dans `pausable()` (`js/ui/pause.js`, quand ⏸ est permis), et ses libellés dans `fillMenu()`. Une nouvelle cinématique ou carte d'intro = une phase qui n'est pas « en jeu ».
- **Une pub avant de rejouer** : `S.afterBreak(() => …)` (Rejouer, Suivant, Recommencer, Reprendre, Revanche). Elle bloque le double tap, fige et coupe le son si Poki montre une pub, puis lance la suite. Pas de pub quand on va vers la carte, l'accueil ou un écran de sélection.
- **Pubs récompensées (v2.3)** : tout passe par `js/ui/reward.js`. Pour une nouvelle récompense : ajoutez un `handlers.xxx = { can(token), give(token, bouton) }`, une taille dans `SIZE`, et affichez le duo avec `S.Reward.pairHTML({ act, label, icon }, { kind: 'xxx', token, label, cap })` (le bouton normal vert reste à gauche, plus large). Ne montrez jamais de bouton 🎬 si `S.Reward.available()` est faux (mode de secours). Une 2e chance dans un nouveau mode : une fonction de reprise (comme `Match.revive` ou `S.reviveRun`) et une ligne dans `canRevive()`.
- **Tenue dessinée** : utilisez `S.wornOutfit()` (et plus `S.outfit`) pour dessiner le joueur : c'est la tenue d'essai s'il y en a une. `S.trialBegin()` au début d'une partie, `S.trialEnd()` quand on la quitte.
- **Sons** : pour couper le son pour une raison du jeu, `Sound.silence('raison', true)` (jamais `Sound.muted`, qui est le choix du joueur). Testez `Sound.quiet` avant de jouer un son.
- **Nouveaux boutons** : à droite (colonne des boutons ronds) ou au centre, jamais dans la zone de la pilule Poki. Elle est à gauche (`S.pillX` = 56 px) OU à droite (`S.pillR` = 56 px) selon `PILL.side` (`js/platform/flow.js`) : décalez les textes du haut à gauche de `S.pillX`, et ce que vous placez en haut à droite de `S.pillR` (les boutons ronds le font tout seuls avec `--pr`).
- **Messages** (`S.toast`) : sur un écran de fin, ils se placent tout seuls au-dessus du panneau. Un nouvel écran de fin : ajoutez son sélecteur à `END_PANELS` (`js/ui/toast.js`).
- **Textes français** : écrivez-les avec des espaces normales, `typoAll` met les espaces insécables (avant « ! ? : ; », dans les « », entre un nombre et son unité). Un texte construit ailleurs : passez-le dans `S.typoFr()`.
- **Consignes** : `S.forDevice(texteTactile, texteClavier)` donne le bon texte (« Touche… » ou « Clic ou Espace… ») ; `S.drawTut('hold' | 'release')` dessine la main (tactile) ou la touche Espace (clavier), `S.drawTutWord(mot)` le mot au-dessus du coureur. Dans un niveau : `hints: [{ on: 'so', cycle: 1, text: T('LÂCHE !', 'LET GO!'), hand: 'release' }]`.
- **Premiers pas** : `js/ui/onboard.js` (`soleil.onboard` : 0 → 3). Le niveau 1 est en douceur (`soft: { back: 6 }`, géré par `match.js`) : un niveau difficile ne doit jamais l'utiliser.
- **Mode debug** : `index.html?debug=1` (journal à l'écran, enchaînements interdits en rouge), `&fakead=1` (fausse pub de 2 s). Le code de debug va dans `js/platform/debug.js`, ou sur une ligne marquée `// @debug` (ou entre `// @debug-start` et `// @debug-end`) : le build les retire.
- **Avant d'envoyer à Poki** : `node tools/build-poki.js` doit afficher « TOUT EST OK » (aucune adresse externe sauf le SDK, aucun lien sortant, `localStorage` toujours dans un try/catch — passez par `S.store` —, pas de `console.log`, moins de 8 Mo). Puis la liste de tests du Poki Inspector (`docs/POKI_INTEGRATION.md`, section 10).

## Les prochaines étapes Poki (pas faites à l'étape 1, exprès)

- Fait en v2.4 : 6 langues (avec leur chant), miniatures (`tools/thumbnails/make.py`), qualité automatique, grands écrans.
- Le partage a été **retiré** en v2.4 (décision : personne ne l'utilise). Ne pas le remettre sans en reparler.
- Fait en v2.5 : plus de « SO », les nouveaux pièges (`docs/TRAPS_DESIGN.md`), le monde 3 (`docs/WORLD3_DESIGN.md`), la courbe de difficulté (`docs/DIFFICULTY.md`).
- Les mondes 4 et 5 et les nouvelles mécaniques.
- **Pour tout nouveau texte** : l'écrire en français ET en anglais (`js/core/i18n.js` ou `T(fr, en)` dans un niveau), puis dans
  `js/core/lang/es.js`, `pt.js`, `de.js`, `it.js` (clé, ou phrase anglaise dans `phrases`). Le test 29 de `test_poki.py`
  liste ce qui manque. Ne jamais écrire « SO », « SOLEIL » ou un mot piège en dur : `S.chantW()` et `L.chant`.
- **Pour toute nouvelle information de jeu** : jamais par la couleur seule (forme, icône, mouvement ou texte en plus).
- **Pour tout nouvel effet coûteux** (particules, décor) : respecter `S.Q` (`js/render/quality.js`).

## Le look (v2.1)

- **Couleurs des boutons** : une classe par couleur dans `css/style.css` (`c-blue`, `c-green`, `c-orange`, `c-purple`, `c-pink`, `c-white`). Un nouveau bouton prend `class="btn c-green"` (ou `hbtn` pour l'accueil) et a tout de suite le relief et le contour.
- **Icônes** : `js/ui/icons.js`. `S.icon('play')` donne le SVG à glisser dans un bouton ; `S.setIcon(id, 'home')` change l'icône d'un bouton fixe. Pour une nouvelle icône, ajoutez son dessin (carré de 24 × 24) dans `ICONS`.
- **Logo** : `drawLogo(texte, taille, couleurHaut, couleurBas)` dans `js/render/hud.js`.
- **Carte** : `drawTile`, `drawPadlock`, `drawStones`, `drawRoundBtn` dans `js/ui/worldmap.js` servent pour les mondes suivants.

## Le cycle de vie d'un niveau

1. La carte (`ui/worldmap.js`) appelle `Levels.open(id)`.
2. `modes/levels.js` crée `Match.create(niveau, numéroEssai, { newSun: newWatcher })`. Le joueur devient `S.runner`, le soleil `S.watcher` : les dessins de la course infinie servent tels quels.
3. Il passe par les phases suivantes :

   | Phase | Ce qui se passe |
   |---|---|
   | `ready` | 1re visite : le niveau 1 sans carte d'intro, le soleil attend, la main montre le geste (v2.2) |
   | `intro` | carte d'intro ; elle attend un appui (v2.2 : c'est l'appui qui envoie `gameplayStart`) |
   | `boss` | cinématique du boss (lunettes noires, lunettes-nez-moustache, chapeau de paille et lunettes en cœur, ou bonnet à pompon et masque de ski, selon `bossKind` ; table `BOSS` de `modes/levels.js`) |
   | `play` | `Match.step(m, dt, S.pressing)` à chaque image |
   | `caught` → `fail` | grillé, puis carte de défaite |
   | `win` → `results` | victoire, puis écran de résultats |

4. Le soleil d'un niveau passe par `pause` → `chant` → `turn` → `look` → `return`. En phase 2, deux états s'ajoutent pour le **faux dos** : `return` (vers `retTo` = 0,56) → `peek` (l'œil) → `hop` → `look` (2e regard, `sun.second`) → `return`.
5. Le rendu (`render/scene.js`) ajoute en mode Niveaux :
   - le sol du niveau (`drawLevelMud`, `render/tempt.js` : v2.6, les descentes et le verglas, puis la boue), juste après le décor et **avant** le reflet (le lac gelé passe par-dessus le verglas lointain), puis l'arrivée (`drawFinish`) ;
   - l'étoile tentatrice (`drawTemptStar`), les rivaux (`render/rivals.js`), la mouche (`drawFly`) ;
   - le HUD (`render/levelhud.js`), qui dessine aussi les yeux de l'éternuement, la tête du Soleil Farceur, l'œil du faux dos, l'anneau vert du vrai retour et les bulles de moquerie ;
   - le décor du monde : `drawLevelDecor` choisit `render/playground.js` (monde 1), `render/park.js` (monde 2), `render/beach.js` (monde 3) ou `render/mountain.js` (monde 4, v2.6), et `tintLevel` choisit la palette ; au monde 4, `drawHills` (`render/sky.js`) dessine les sommets enneigés (`drawPeaks`) ;
   - v2.5 : l'avion, le reflet et la bulle de la fausse alerte (`render/lies.js`), la barre de la nuit, les transats, le cornet et la montagne de glace (`render/pressure.js`) ; v2.6 : les luges (`drawSled`) et le lac gelé (`drawReflection`).
6. La sauvegarde est dans `localStorage` :

   | Clé | Contenu |
   |---|---|
   | `soleil.levels` | `{ 'w2-3': { s: [★, ★★, ★★★], best, tries, done } }`, les deux mondes dans le même objet |
   | `soleil.temptSeen` (phase 2) | tentations déjà rencontrées (l'indication « 1re fois » ne revient pas) |
   | `soleil.worldsShown` (phase 2) | mondes dont l'animation de déblocage a déjà été jouée |
   | `soleil.lastLevel` (phase 2) | dernier niveau gagné (la carte s'ouvre sur son monde) |
   | `soleil.onboard` (v2.2) | premiers pas : 0 jamais joué, 1 niveau 1 fini, 2 niveau 2 fini, 3 carte présentée (anciennes sauvegardes : 3) |
   | `soleil.lieSeen` (v2.5) | faux signaux déjà rencontrés en course infinie (`recount`, `planeGo`, `reflet`) : la bannière ne revient pas |

   Chaque nouvelle étoile rapporte des ⭐ pour le casier (`COINS`), plus 1 ⭐ par tentation résistée si on finit le niveau.

## Les graphismes (v2.7)

- **Effets d'artiste** : `S.sprite(g, clé, x, y, taille, couleur, opacité, rotation, ajout, étirement)` (`js/render/sprites.js`).
  - Les 7 clés : `spark`, `twinkle`, `burst`, `glow`, `trace` (blanches, la couleur remplace le blanc) et `puff`, `smoke`
    (grises, la couleur multiplie les gris).
  - `sprite()` répond `false` tant que l'image n'est pas prête : dessinez alors l'ancien effet.
  - Pour une nouvelle image : une ligne dans `SPRITES` (`tools/make_sprites.py`), puis relancez le script sur le pack.
    **Seulement du CC0** (Kenney) ; ajoutez le crédit dans le README, jamais de lien dans le jeu.
- **La lumière** :
  - `pal.dusk` (`js/render/palette.js`) dit combien le soleil est bas : 0,45 le matin, 0 à midi, 1 le soir, 0 la nuit.
  - `S.updateLight()` (`render/characters.js`) la calcule une fois par image, au début de `render()`.
  - Un personnage du jeu la reçoit avec `lit: true` dans sa pose (`drawRunnerFig`) : liseré, ombre longue. Les menus et
    le casier ne la reçoivent pas.
- **La qualité** (`render/quality.js`) :
  - haute : tout ;
  - moyenne : sans les dégradés des personnages ni l'ombre longue ;
  - basse : le dessin d'avant (particules en ronds).
  - Un nouvel effet coûteux suit la même règle.
- **La vitesse** : sans carte graphique, dessiner une image tournée coûte 2 fois plus cher.
  - Les bouffées prennent une de leurs 4 copies déjà tournées (`rot` choisit la copie).
  - Une image blanche ne tourne que si on lui donne un angle : les traits de vitesse, l'éclair du BOUM et le point du
    regard qui brûle.
  - Pour mesurer, comparez avant/après avec le même niveau et la même graine (voir `CHANGELOG.md`, v2.7).
- **À ne jamais faire autour du soleil** (voir aussi la section suivante) :
  - pas d'anneau ;
  - rien qui tourne au repos ;
  - rien par-dessus ses yeux : son reflet est dessiné sous le visage.
- **Le hasard** : `Math.random()` dans les effets, jamais dans le jeu. `compare_frames.py` le vérifie : l'état de la
  partie doit rester identique image par image.

## Les personnages 3D de la version web (v2.8)

- **Où** : `js/render/chars3d.js`. three.js réduit est dans `js/vendor/three-lite.js` (`window.SoleilTHREE`) et le modèle
  dans `js/render/chars3d-model.js` (`window.SoleilModel`). Ces deux fichiers sont fabriqués par `tools/web3d/build.js` :
  ne les modifiez pas à la main (voir `godot/README.md`, « Refaire les fichiers »).
- **Comment on s'en sert** : `drawRunnerFig` (`render/characters.js`) appelle `S.Chars3D.draw(...)` quand
  `S.Chars3D.ok` est vrai. Si `draw` répond `false`, le dessin d'avant prend la suite. La pose reçoit, en plus des champs
  habituels :
  - `key` : un personnage par clé (`me`, `rv0`…, `duo0`, `ghost`, `map`, `locker`) ;
  - `z`, `lane`, `dz` : où il est, et à quelle distance de la caméra ;
  - `view: 'front'` (menus), `turn` (la tête tournée vers la caméra), `yaw` (la toupie), `win` (la fête).
- **Les règles** :
  - Rien ici ne touche au jeu : seulement l'image. Le temps des poses vient de la pose (`t`, le temps du jeu) quand
    elle le donne, sinon de l'horloge (les menus).
  - Le dessin d'avant doit toujours marcher : c'est le filet de sécurité (`?chars=2d`). `compare_frames.py` le vérifie
    contre la v2.7, image par image.
  - three.js a son propre générateur pour ses identifiants (`tools/web3d/build.js`) : ne le retirez pas, sinon charger
    la 3D changerait le hasard visuel du jeu.
  - Pour les tests : `S.Chars3D.force = true` force la 3D (et charge le modèle s'il ne l'était pas) ; `S.Chars3D.dry =
    true` calcule les poses et la physique sans rien dessiner ; `S.Chars3D.off = true` la coupe.

## La version Godot (étapes 1 et 2 faites)

Le jeu est refait en 3D dans `godot/` (voir `godot/README.md`). La version web reste la référence tant que la
version Godot n'est pas au moins aussi complète.

- **Le moteur** (`godot/scripts/game/`) est une **traduction ligne à ligne** de `js/game/` : on ne l'« améliore » jamais
  sans changer d'abord la version web. Les calculs sur 32 bits du hasard sont imités (`Rng.i32`, `urs` pour `>>>`,
  `imul` coupé en deux moitiés de 16 bits) ; les dés sont tirés dans le même ordre (cycle : 16 dés de
  `mixSeed(graine, 1000 + n)`, puis 16 de `7000 + n` et 24 de `5000 + n`) ; un pas = 1/120 s.
  `tools/tests/test_godot.py` compare les deux moteurs : à relancer après chaque changement de `js/game/` ou de
  `godot/scripts/game/`.
- **Pas encore traduit** : le déroulé des tentations du monde 2 (leurs dés sont déjà tirés), la fonte des boules de
  glace, la surveillance du verglas, la 2e chance. Pour les ajouter, ajouter aussi un essai de chaque dans
  `tools/godot_trace.js` (les niveaux 1-4, 1-7 et 1-8 ont des tentations).
- **Les données** ne s'écrivent qu'une fois : `levels/*.js` → `node tools/export_levels.js` → `godot/data/levels.json` ;
  les textes → `node tools/export_i18n.js` → `godot/data/i18n.json` (les textes « à trous » deviennent des modèles :
  `{p}` un prénom, `{n}` un nombre, `{m}` des mètres ; ceux qui changent avec le nombre, comme « 1er / 2e », sont copiés
  pour chaque nombre).
- **La mise en scène** (`godot/scripts/level.gd`) suit `js/modes/levels.js` : mêmes réglages (`HAND_LIFE`, `OOPS_WORD`,
  `HALO_LIFE`, `WIN_DUR`…), mêmes indications du tutoriel (champ `hints` des niveaux). `hud.gd` suit
  `js/render/hud.js`, `levelhud.js` et `tuto.js`.
- **La 3D** :
  - les personnages : un seul modèle (`runner.glb`), recoloré par le nom de ses matériaux (`Shirt`, `Shorts`, `Hair`…)
    et des morceaux qu'on montre ou cache par leur nom (`acc_cap`, `acc_band`, `cowlick`…). Une nouvelle tenue spéciale
    = des morceaux de plus dans `blender/runner.py` + leur nom dans `character.gd` ;
  - **le soleil reste dans le ciel** : il est posé à 220 m dans la direction de l'écran voulue, juste au-dessus de
    l'horizon de la caméra, et grandit pour garder la taille de la version web. Rien ne passe devant lui : les nuages
    sont plus loin que lui, et `hud.popup()` fait descendre sous lui un texte qui tomberait sur son visage (sauf ses
    propres petits mots, posés à côté : `by_sun`) ;
  - **les couloirs** : en 3D, toi dans le couloir de droite (le plus près de la caméra) et les rivaux à ta gauche, dans
    l'ordre de leurs voies (`lane_x`). La piste s'élargit avec le nombre de rivaux ;
  - **la caméra** se règle par ce qu'on voit : son angle, puis l'endroit de l'écran où tu te tiens ; sa position s'en
    déduit (`CAM_DEFAULT` dans `level.gd`, différents en portrait et en paysage) ;
  - **la tête** tourne vers la caméra (`HeadTurn`, `scripts/head_turn.gd`) : c'est ce qui montre un peu le visage de côté.
    Attention : un morceau du modèle ne doit jamais porter le nom d'un os (le maillage de la tête s'appelle `skull`,
    celui du cou `neckskin`), sinon Godot renomme l'os à l'import (« head » devenait « head_2 ») ;
  - **les personnages souples** (`scripts/floppy.gd`, table `FLOPPY` de `character.gd`) : chaque os suit son animation au
    bout d'un ressort ; le corps qui s'arrête net donne de l'élan aux bras, à la tête, à l'épi et aux rubans. Un nouvel
    accessoire qui doit flotter (cape, queue…) = des os de plus dans `runner.py` (des parents vers les enfants) + leur
    ligne dans `FLOPPY` (le 6e réglage, le « vent », la fait partir en arrière quand on court ; `enable_springs()` ne
    calcule que les os des accessoires que la tenue porte). Le tremblement voulu d'un personnage passe par `set_jitter()` (il ne doit pas faire gigoter
    les bras). Le labo (`?view=lab`) sert à régler et à filmer ; `test_godot.py` y vérifie qu'après un arrêt net, tout
    s'immobilise ;
  - **les animations** : une clé par image pour les boucles, et `export_anim_slide_to_zero` à l'export (sinon la 1re
    pose est tenue une image de trop, et chaque tour de boucle donne un à-coup que les ressorts amplifient) ;
  - **les tenues spéciales** : leurs accessoires sont des morceaux du même modèle, montrés par `_accessories()`
    (`character.gd`) ; `sleeves: "long"` (manches longues) n'existe que dans la version Godot ; les rayures et les pois
    du t-shirt sont dessinés par le rendu (`pattern` de `cartoon.gdshader`). Une feuille à deux couleurs (cape, col) :
    `shell()` dans `runner.py` (dehors et dedans tournés chacun de leur côté, sinon le contour noir passe devant) ;
- **Le « ding » et le hasard** : les mêmes règles que la version web (voir plus haut et plus bas). L'anneau vert et les
  rayons qui tournent n'arrivent qu'au vrai retour (événement `clear`) et à la victoire. `randf()` seulement dans les
  effets ; le décor d'un niveau est tiré avec sa graine.
- **Captures** : l'export web accepte `?auto=…&at=…` (on avance d'un coup jusqu'au moment voulu, puis tout se fige),
  `?hold=…`, `?view=sun|outfits|viewer` ; pour une vidéo régulière, lancer le moteur avec `--fixed-fps 15`.
- **Les prochaines étapes** : les sons ; les autres niveaux de la cour et le
  boss ; le parc, la plage et la montagne (décors et mécaniques) ; la carte, le casier, les missions, la sauvegarde ;
  la course infinie, le défi du jour et les 2 joueurs ; le SDK Poki ; un moteur Godot allégé pour le web ; puis la
  bascule, quand tout est au moins aussi bien que la version web.

## Le signal du vrai retour (« ding ») : à ne jamais imiter

- Il naît à **un seul endroit** : `trueReturn(m)` dans `match.js`, qui émet `return` puis `clear`. N'émettez jamais `clear` ailleurs.
- Sa mise en scène est dans `onTrueEnd()` (`modes/levels.js`) : `Sound.ding()`, anneau vert (`fx.halo`), tour rapide des rayons (`fx.spin`), visage complètement caché.
- Une nouvelle fausse fin peut reprendre **un** de ces indices (tourner, se cacher), mais jamais les quatre, et jamais le son « ding ». Le test automatique « Le ding n'arrive qu'au vrai retour » (`tools/tests/test_levels.py`) le vérifie sur 125 essais.
- `SIGNAL_WORLD` (`modes/levels.js`) : v2.5 : le « ding » et les « DÉPART ÉCLAIR ! » commencent **dès le monde 1** (`1`), parce que le recomptage et la fausse alerte y arrivent. Les faux signaux de la v2.5 (recomptage, avion, fausse alerte, troupeau) n'imitent aucun de ses quatre indices.

## Ajouter une tentation

1. `match.js`, table `TEMPT` : quand elle arrive dans le regard (`at`, `jit`), la durée minimale du regard (`need`) et son groupe (`group` : deux tentations du même groupe ne vont jamais ensemble, car elles se liraient au même endroit de l'écran).
2. `match.js`, `TEMPT_ORDER` (dés de la 2e suite) ou, depuis la v2.5, `TEMPT_V25` (dés de la 3e suite) : ajoutez-la **à la fin** (l'ordre fixe les dés).
3. `match.js`, `lookTimeline()` : si elle a un effet sur le soleil (comme le faux retour ou l'éternuement), c'est ici.
4. `game/rivals.js` : son multiplicateur `TEMPT_K` et son moment `CRACK_AT`.
5. `modes/levels.js`, `onTempt()` : le son et l'effet. Le dessin va dans `render/tempt.js`.
6. `core/i18n-levels.js` : `temptHint` (1re rencontre) et `temptFail` (carte de défaite), en FR et en EN, puis dans `core/lang/*.js` (les 4 autres langues).
7. Dans les niveaux : `sun.tempt: { nom: probabilité, max }`, ou forcée par cycle avec `script: { 2: { tempt: ['nom'] } }`, et `'tempt:nom'` dans `mechanics` (la simulation s'en sert pour la familiarité entre niveaux).

## Où brancher chaque future mécanique

Règle commune :
1. Ajoutez le nom de la mécanique dans `mechanics` des niveaux qui l'utilisent.
2. Ajoutez ses réglages dans `SUN_BASE` (ou un nouveau champ du niveau).
3. Faites la logique dans `match.js`, en événements dans `m.out`.
4. Faites la mise en scène dans `modes/levels.js` et le dessin dans `render/`.
5. Relancez `node tools/simulate.js` : l'expert doit réussir au moins 95 %, et les mondes déjà faits ne doivent pas bouger (la simulation compare le monde 1 à sa référence `REF_W1`).

| Mécanique | Où | Comment |
|---|---|---|
| **Couloirs** | `match.js` : `player.lane` existe déjà (0) | Les rivaux ont déjà un couloir (`LANES`). Ajoutez un geste dans `core/input.js` (glisser gauche/droite) et `m.player.lane`. Le dessin du joueur au centre est dans `render/characters.js` (`drawRunner`, décalage `jx`). Attention : l'étoile tentatrice et la mouche sont placées par rapport au coureur centré (`render/tempt.js`, `STAR_LAT`, `flyPos`). |
| **Cachettes** | données du niveau : `objects: [{ z, type: 'hide' }]` | Dans `lookStart()`, un joueur caché ne peut pas être grillé. Le dessin va dans `render/park.js` (comme les bancs) ou un nouveau fichier de décor. |
| **Rival tricheur** | `game/rivals.js` | Ajoutez `PROFILES.tricheur` (emoji, `crack`, `learn`). Il bouge pendant le regard quand le soleil ne le voit pas : il faut un « champ de vision » dans `lookStart()`. Il est peut-être démasqué au 2e regard : événement `rivalCaught`, réaction dans `modes/levels.js`, et texte `L.kind.tricheur` dans `core/i18n-levels.js`. Le 2e regard du faux dos (`sun.second`) est un bon moment. |
| **Objets** (bonus) | données : `items: [{ z, type }]` | Ramassage dans `Match.step` (comme `catchStar` en course infinie), effets sur `player` (vitesse `vmax`, bouclier…), dessin dans `render/items.js`. Un objet pendant le regard serait une tentation : passez par la table `TEMPT`. |
| **Descente, verglas** (faits en v2.6) | `match.js` : `groundAt()`, `move()` ; cerveaux : `slick` (`game/rivals.js`), `slickWatch()` | Champs `slope` et `ice` du niveau. Le dessin : `drawSlope` et `drawPuddle({ type: 'ice' })` (`render/ground.js`), appelés par `drawLevelMud` ; l'horizon penché (`S.tiltPx`) et le vent (`main.js`) via `S.Levels.onSlope` / `S.Levels.wind`. **Avec du verglas, jamais de chant express ni de bégaiement** (on n'aurait pas le temps de s'arrêter). |
| **La Lune** | `game/chant.js` (`MOON_TRAPS`) | La Lune existe en course infinie (nuit). Pour un niveau, il faudrait un champ `moon` dans `sun` et la palette de nuit (`render/sky.js`). Le « ding » doit rester le même signal pour la Lune. |
| **Soleil-projecteur** | `match.js`, `stepSun` (`case 'look'`) | Le regard grille aujourd'hui tout le monde. Un projecteur ne verrait qu'une zone : un test de couloir/position dans la boucle des rivaux et du joueur du `case 'look'`, et un cône dessiné dans `render/levelhud.js`. |
| **Voix du soleil** | `audio/voice.js` | Elle existe pour la course infinie : `Voice`, `sayEvent`, avance mesurée `Voice.lead`. En niveau, quand `'voice'` est dans `mechanics`, appelez `S.sayEvent(e.ev)` dans `events()` (`modes/levels.js`) **avant** l'affichage, de `Voice.lead` secondes. Les moqueries et l'éternuement pourraient aussi être dits. Le bouton 🗣️ est caché en mode Niveaux et pendant une partie, où ⏸ prend sa place (`syncButtons`, `ui/pause.js`). |
| **Nuage** (fait en v2.5) | niveaux : champ `cloud` de `sun` (`match.js`, dé de la 3e suite) ; course infinie : `main.js` (`cloudOn`) | Le reflet (`render/lies.js`, `drawReflection`) montre le visage, l'œil du faux dos et l'anneau vert : dans les niveaux, le nuage n'a donc pas besoin du son, et le texte du chant reste affiché. En course infinie, il garde la règle d'équité `audioOK()` (jamais de nuage si on n'entend pas le jeu) ; dès 150 m, son reflet aussi. |
| **Mode 2 joueurs** | `modes/duo.js` | Il existe et utilise le soleil de la course infinie. Pour un duo dans les niveaux, `Match` sait déjà gérer plusieurs coureurs : faites du 2e joueur un « rival » piloté au clavier (`press` imposé au lieu du cerveau, comme `r.forced`). |
| **Monde 5** | `levels/worlds.js` | La montagne (v2.6) montre le chemin : passez `soon: false` et ajoutez `need: { world: 4, stars: N }` ; créez `levels/world5.js` ; ajoutez le `<script>` dans `index.html` **et** dans `FILES` de `tools/simulate.js` (avec ses objectifs dans `TARGETS`). Décor : un fichier comme `render/mountain.js`, choisi dans `drawLevelDecor` et `tintLevel` (`render/tempt.js`) ; l'horizon : `drawHills` (`render/sky.js`). Carte : un fond comme `drawMountainMap`, appelé par `ui/worldmap.js`, et le rond du boss (`bossKind`). Boss : une ligne dans `BOSS` (`modes/levels.js`), son déguisement (appelé par `render/sun.js` et `render/levelhud.js`) et sa musique dans `audio/music.js`. Textes de fin : `worldDone5` (`ui/results.js`), `worldUnlockedSub5` (`ui/worldmap.js`), dans les 6 langues. Le déblocage animé marche tout seul (`worldsShown`). Le test 6 de `test_levels.py` attend le monde 5 « Bientôt » : à mettre à jour. |

## Pièges à éviter

- **Ne pas recopier de logique de jeu dans `modes/levels.js`.** Tout ce qui décide doit être dans `match.js`, sinon la simulation ment.
- **Ne jamais imiter le « ding ».** Voir plus haut.
- **Garder les textes en FR et EN.** Ceux du mode Niveaux sont dans `core/i18n-levels.js`. Le test « tous les nouveaux textes existent » vérifie les deux langues.
- **Ne pas casser les anciennes sauvegardes.** Les clés `soleil.best`, `stars`, `owned`, `outfit`, `ghost`, `medals`, `streak`, `mstate`, `daily`, `mute`, `voice`, `cloudSeen`, `levels`, `temptSeen`, `worldsShown`, `lastLevel` et `onboard` sont lues telles quelles. N'ajoutez que de nouvelles clés.
- **Rien d'externe.** Aucune requête réseau, aucun lien qui sort du jeu (Poki le refuse) : le build le vérifie.
- **Tester les modes existants.** La course infinie, le défi du jour et le mode 2 joueurs ont leurs propres chemins dans `update()` et `render()`. Vérifiez-les après chaque phase (voir `docs/TESTS.md`). Pour prouver que rien n'a bougé, `python3 tools/tests/compare_frames.py <ancienne version>` compare le dessin image par image (en phase 2, v2.1 et v2.2 : 94/94 images identiques). Les événements Poki se testent avec `python3 tools/tests/test_poki.py`.
