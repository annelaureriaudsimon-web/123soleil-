# 1, 2, 3… SOLEIL ! — v3.5

Maintiens pour courir vers le soleil. Il compte « 1… 2… 3… » puis dit un mot : si c'est « SOLEIL ! », lâche avant qu'il se retourne. S'il te voit bouger, tu es **GRILLÉ**.

**▶ Jouer en ligne : https://annelaureriaudsimon-web.github.io/123soleil-/**

Le jeu se joue en **niveaux**, avec d'autres enfants qui courent contre toi :
- **Monde 1, « La cour de récré »** : 8 niveaux, dont le boss « Le Soleil Cool » 😎.
- **Monde 2, « Le parc »** (12 ★ du monde 1 pour l'ouvrir) : 8 niveaux, dont le boss « Le Soleil Farceur » 🤡. Pendant qu'il te regarde, le soleil essaie de te faire bouger : étoile tentatrice, faux retour, éternuement, moqueries, mouche, rival qui craque, faux dos… et de la boue sur le chemin. La règle ne change jamais : **tant qu'il est tourné vers toi, ne bouge pas. Attends le « ding » !**
- **Monde 3, « La plage »** (12 ★ du monde 2 pour l'ouvrir, v2.5) : 8 niveaux, dont le boss « Le Soleil Vacancier » 🏖️. Les transats (un de moins que d'enfants), la glace qui fond, l'avion menteur et le reflet du soleil dans l'eau.
- **Monde 4, « La montagne »** (12 ★ du monde 3 pour l'ouvrir, v2.6) : 8 niveaux, dont le boss « Le Soleil des Neiges » ❄️ (bonnet à pompon et masque de ski). Les descentes (on va plus vite, on freine mal) et le verglas (on glisse longtemps) : **près de la glace, lâche dès le « 3 »** ; les luges à l'arrivée (une de moins que d'enfants) et le reflet du soleil sur le lac gelé. Voir `docs/WORLD4_DESIGN.md`.

La course infinie, le mode 2 joueurs, le casier, les tenues, les rangs et le fantôme sont toujours là, depuis l'écran d'accueil (v3.2 : le défi du jour a été retiré, et la voix du soleil aussi ; v3.3 : la musique du jeu, « Soleil en récré », la remplace).

**Les personnages en 3D** (v2.8) : toi, les rivaux, les 2 joueurs, le fantôme, le casier et la carte sont les vrais personnages 3D de la version Godot, avec leur contour noir et leurs 8 tenues. Ils sont **souples** : quand tu t'arrêtes net au « SOLEIL ! », les bras, la tête et l'épi partent sur leur lancée, puis reviennent en tremblotant. Ils sont dessinés avec three.js (voir Crédits). Le dessin d'avant reste là, en filet de sécurité : il revient tout seul sur les appareils sans vraie carte graphique ou trop lents (`?chars=2d` pour le forcer, `?chars=3d` pour forcer la 3D). Voir `CHANGELOG.md`.

**Les tenues, de « niais » à « sigma »** (v2.9) : plus une tenue coûte d'étoiles, plus il a l'air sigma (mâchoire carrée, nez romain, sourcils froncés). Celles à 10, 20 et 35 ⭐ sont « bof » (chaussettes-sandales, premier de la classe, survêt' trop petit), les suivantes de vraies tenues stylées (streetwear, blouson cuir, doudoune, Le Boss). Les rivaux les portent aussi.

**Le décor 3D du monde 1** (v3.0, v3.6) : dans « La cour de récré », les arbres (3 sortes : rond, haut, buisson), les bancs, les paniers de basket, les plots, l'école et les fleurs sont les modèles 3D du jeu (`godot/assets/models/cour.glb`), la jardinière fleurie et la structure de jeux avec son toboggan sont faites avec l'IA **Meshy** (offre gratuite, voir Crédits), et tout est rendu dans le style dessin animé des personnages (2 tons, contour noir, creux plus sombres) avec une ombre douce au sol. **La direction artistique de la cour** (v3.6) : un bitume chaud (gris beige rosé) avec ses taches, fissures, plaques d'égout, feuilles mortes et jeux peints ; une ombre au sol sous chaque objet, qui s'étire vers toi (le soleil est devant), plus longue le soir ; le liseré doré du soir ; des arbres en petits groupes irréguliers, jamais en miroir, chacun avec sa grille ou son carré de terre ; un horizon en 3 plans de plus en plus pâles (toits, ville et clocher, collines) qui se fond dans le ciel ; et **rien ne touche le soleil ni ses rayons**. Le décor suit la lumière (soir orangé, nuit bleue). L'arbre 3D est aussi sur l'écran d'accueil (et en course infinie), et la carte du monde 1 a ses arbres et son école 3D.

**Une vraie cour d'école** (v3.5) : le monde 1 suit maintenant un plan, au lieu d'objets semés au hasard le long du chemin. Près du chemin, des objets bas (petits arbres, buissons, bancs, jardinières) ; à gauche, l'école posée au sol (vue de trois quarts, au début de la cour), le coin des jeux et son toboggan, le bac à sable, le préau et les dessins des enfants ; à droite, le terrain de basket peint au sol, le coin jardin, le petit terrain de foot et ses buts ; des tables de ping-pong, des marelles de couleur, une cible peinte  ; derrière la bordure, l'herbe et des groupes de grands arbres (v3.6 : à la place du grillage). La brume y est bien plus légère, et le sol suit la lumière du soir et de la nuit. Voir `CHANGELOG.md`.

**Les graphismes** (v2.7) : ombres et reflets sur le coureur, les rivaux et le soleil, la lumière dorée du soleil couchant (ombres longues, liseré, horizon), et de vrais effets d'artiste (poussière, fumée, étincelles, scintillements) quand on court, quand on gagne et quand on est grillé. Les effets viennent du « Particle Pack » de Kenney, libre de droits (voir Crédits). La qualité automatique les allège sur les appareils lents. Voir `CHANGELOG.md`.

**Les nouveaux pièges** (v2.5) : plus de « SO » nulle part (c'est le mot qui prévient) ; le « ding » du vrai retour dès le monde 1 ; le coucher du soleil (s'arrêter pour rien fait tomber la nuit) ; le recomptage (il compte en te regardant : il ment) ; la fausse alerte (un rival crie « IL REGARDE PAS ! ») ; le troupeau ; et sur la plage, les transats, la glace, l'avion menteur et le reflet. En course infinie : le recomptage dès 50 m, l'avion dès 90 m, le reflet dès 150 m. Voir `docs/TRAPS_DESIGN.md` et `docs/DIFFICULTY.md`.

**La version 3D, avec Blender et Godot** (en préparation) : le jeu est refait en 3D « douce et colorée », par étapes.
Étape 1 : le coureur et les enfants de la cour, le soleil (visage, rayons, expressions), la cour, et **le niveau 1-1
jouable**, dans les 6 langues. Étape 2 : des personnages de dessin animé (contour noir, ombre nette) et **souples** :
les bras, la tête, l'épi et les rubans partent sur leur lancée quand on s'arrête net, puis s'immobilisent. Depuis la
v2.8, ces personnages sont aussi dans la version web.
Le jeu en ligne reste la version web tant que la version Godot n'est pas aussi complète.
À essayer (une fois la PR fusionnée) : **https://annelaureriaudsimon-web.github.io/123soleil-/essai-godot/**.
Voir `godot/README.md`.

**Prêt pour Poki** (v2.2) : SDK Poki branché, vraie pause, premiers pas sans menu (on joue en moins de 3 secondes), et un build Poki vérifié automatiquement. Voir `docs/POKI_INTEGRATION.md`.

**6 langues, grands écrans, qualité automatique, daltoniens** (v2.4) : français, anglais, espagnol, portugais, allemand et italien, chacune avec son chant (« RED LIGHT! », « ¡POLLITO! »…) au même rythme ; plus de partage. Pour envoyer le jeu à Poki : `docs/POKI_SUBMISSION.md`.

**Pubs récompensées** (v2.3) : 🎬 2e chance (niveaux et course infinie), 🎬 ×2 ⭐ sur les résultats, 🎬 essayer une tenue dans le casier, en respectant toutes les règles de Poki. Elles n'apparaissent qu'avec le SDK Poki (en dev : `index.html?debug=1&fakead=1`).

## Jouer

- **Ouvrir :** double-clique sur `index.html`. Ça marche sans Internet et sans serveur : tout est dans le dossier et rien n'est téléchargé pendant le jeu. Les 7 petites images d'effets de Kenney (v2.7) et le modèle des personnages 3D (v2.8) sont rangés dans le code ; la librairie three.js est dans `js/vendor/`. Le seul fichier externe est le SDK Poki : sans lui (hors ligne, bloqueur de pub), le jeu marche pareil.
- **Téléphone :** maintiens le doigt sur l'écran pour courir, lâche pour t'arrêter. Pause : ⏸ en haut à droite.
- **PC :** maintiens Espace (ou ↑, W, Entrée), ou le clic. Sur la carte : ← → et Entrée. Pendant une partie, **Échap ou P : pause**. Ailleurs, Échap : retour. M : son.
- **Langue :** celle de l'appareil (sinon l'anglais), ou le bouton rond « FR » de l'accueil ; pour tester : `index.html?lang=de`.
- **Personnages :** en 3D si l'appareil a une vraie carte graphique, sinon le dessin d'avant. Pour comparer : `index.html?chars=2d` (le dessin d'avant) ou `index.html?chars=3d` (la 3D, même sur un appareil lent).
- **Mode debug :** `index.html?debug=1` affiche chaque événement envoyé à Poki ; `index.html?debug=1&fakead=1` simule une pub de 2 secondes (et montre les boutons 🎬) ; `&pill=1` dessine la zone de la pilule Poki (`&pillside=right` pour l'autre côté).
- **Les étoiles d'un niveau :**
  - ★ finir ;
  - ★★ l'objectif ;
  - ★★★ le défi.

  Chaque nouvelle étoile rapporte aussi des ⭐ pour acheter des tenues au casier. Chaque tentation résistée rapporte +1 ⭐ (si tu finis le niveau).

## Les dossiers

```
index.html        la page : charge les scripts dans l'ordre
css/style.css     styles des boutons, cartes et écrans
js/core/          réglages, textes (FR/EN dans i18n.js, ES/PT/DE/IT dans lang/), outils, hasard avec graine, sauvegarde, contrôles
js/platform/      Poki : la couche SDK (poki.js), le fil du jeu et les pauses pub (flow.js), le mode debug (debug.js) et la vitrine pour les miniatures (showcase.js), dev seulement
js/audio/         sons 8-bit, musiques des boss, la musique du jeu « Soleil en récré » (theme.js, v3.3)
js/game/          logique sans affichage : chant, soleil, coureur, physique, rivaux, moteur d'un niveau (match.js)
js/render/        dessin : ciel, soleil, sol, coureurs, rivaux, décor de la cour, du parc, de la plage et de la montagne, tentations, faux signaux, nuit/transats/luges/glace, HUD, main du tutoriel ; les effets d'artiste (sprites.js et sprites-data.js, v2.7) ; les personnages 3D (chars3d.js et chars3d-model.js, v2.8) ; le décor 3D du monde 1 (decor.js et decor-data.js, v3.0)
js/vendor/        three.js réduit (three-lite.js, fabriqué par tools/web3d/) et les textes de ses licences
js/modes/         course infinie, 2 joueurs, niveaux ; daily.js : les missions du jour
js/ui/            accueil, choix de la langue, premiers pas, carte du monde, intro, résultats, pause, casier, icônes (SVG)
levels/           les mondes et leurs niveaux (données)
tools/            simulation (simulate.js), build Poki (build-poki.js), miniatures Poki (thumbnails/), images d'effets (make_sprites.py), personnages 3D pour le web (web3d/), décor 3D du monde 1 (make_decor.py et decor3d/), la musique du jeu en MP3 pour l'écouter (music/) et tests automatiques
docs/             design des mondes 1 à 4, les pièges, la courbe de difficulté, résultats de la simulation, tests, notes pour la suite
godot/            la version 3D en préparation (Godot 4.7 + modèles écrits pour Blender) : voir godot/README.md
essai-godot/      cette version, exportée pour le web (à essayer en ligne ; pas dans le build Poki)
```

Il n'y a qu'un seul objet global, `window.Soleil`. Chaque fichier prend ce dont il a besoin dedans et y range ce qu'il offre. Les explications sont dans `docs/NEXT_PHASES.md`.

## Créer un niveau

1. Ouvre `levels/world1.js` (ou `levels/world2.js` pour les tentations, le faux dos et la boue, `levels/world3.js` pour les transats, la glace, l'avion et le nuage, `levels/world4.js` pour les descentes, le verglas et les luges) et copie un niveau. Change `id`, `name`, `length`, les rivaux, les réglages du soleil, l'objectif et le défi. Tout est expliqué dans `levels/README.md`.
2. Vérifie-le avec la simulation : `node tools/simulate.js --level w2-3`. **L'expert doit réussir au moins 95 %**, sinon le niveau est injuste ; et le robot prudent (il s'arrête tout le temps) ne doit pas avoir ★★★.
3. Recharge `index.html`.

## La simulation

```
node tools/simulate.js                         # 300 essais × 4 joueurs × 32 niveaux, ~90 s
node tools/simulate.js --world 4               # un seul monde
node tools/simulate.js --n 1000                # plus précis
node tools/simulate.js --md docs/LEVELS.md     # réécrit le tableau des résultats
```

Elle fait tourner le **même code** que le navigateur (moteur, chant, physique, rivaux, niveaux), sans affichage. Elle vérifie les objectifs de difficulté. Elle a besoin de Node.js, qui est gratuit.

## Le build Poki

```
node tools/build-poki.js
```

Il fabrique `dist/poki/` (`index.html`, un seul `game.js`, `style.css`) et `dist/soleil-poki.zip`, le fichier à envoyer à Poki, sans le mode debug ni les outils. Puis il vérifie tout et affiche un rapport : il doit finir par « TOUT EST OK ». Il a seulement besoin de Node.js (gratuit), sans rien installer d'autre. Ensuite, teste le ZIP dans le Poki Inspector (liste pas à pas dans `docs/POKI_INTEGRATION.md`).

## Mettre le jeu en ligne gratuitement

Le jeu est un simple dossier de fichiers. N'importe quel hébergeur de pages statiques gratuit convient :
- **Netlify Drop** : va sur app.netlify.com/drop et glisse le dossier `soleil-v2`. Tu obtiens un lien tout de suite.
- **GitHub Pages** : crée un dépôt, envoie les fichiers, puis Settings → Pages → « Deploy from a branch » (branche `main`, dossier `/`).
- **itch.io** : compresse le dossier en `.zip`, crée un projet « HTML » et coche « This file will be played in the browser ».

Pense à garder `index.html` à la racine.

**À chaque nouvelle version** : `node tools/version.js 3.0.2` (avec le numéro du CHANGELOG). Ça colle le numéro aux fichiers du jeu dans `index.html` (`?v=3.0.2`). Sans ça, juste après la mise en ligne, un simple rechargement de la page peut reprendre les anciens scripts (GitHub Pages les fait garder 10 minutes par le navigateur). Le build Poki vérifie que le numéro est le bon.

## Crédits

- Le jeu (code, dessins, sons, musiques, textes) est fait pour ce projet, y compris sa musique « Soleil en récré » (v3.3).
- **Effets de particules** (v2.7) : le « Particle Pack » 1.1 de **Kenney** (Kenney Vleugels, kenney.nl), licence
  **CC0** (domaine public). 7 images, réduites et teintées par le jeu : `js/render/sprites-data.js`, fabriqué par
  `tools/make_sprites.py`. Le jeu n'affiche aucun lien (règle de Poki) : le crédit est ici.
- **Le décor 3D du monde 1** (v3.0, v3.6) : depuis la v3.6, les arbres, le buisson, le banc, le panier de basket,
  l'école et les fleurs viennent des modèles faits pour le jeu (`godot/assets/models/cour.glb`, fabriqué par
  `godot/blender/cour.py`) ; le plot et le ballon sont faits par `tools/decor3d/render.html`. **La jardinière fleurie et
  la structure de jeux** (v3.5) sont des modèles faits avec **Meshy** (meshy.ai, offre gratuite : image → 3D « Meshy 6
  Lite », puis texture), sous licence **CC BY 4.0** (creativecommons.org/licenses/by/4.0) : usage commercial permis, en
  citant Meshy. Changements faits : leur texture est ramenée à quelques aplats, puis tous les modèles sont rendus en
  images « dessin animé » (éclairage en 2 tons, contour noir, occlusion ambiante, ombre au sol) et réduits, par
  `tools/make_decor.py` → `js/render/decor-data.js`. Le crédit est aussi dans le jeu, en bas du menu pause d'un niveau
  du monde 1 (« Jardinières et toboggan 3D : Meshy · licence CC BY 4.0 », sans lien, règle de Poki). Les modèles Meshy
  d'origine (GLB, 20 Mo) ne sont pas dans le dépôt : ils restent dans le compte Meshy. Les modèles Meshy de la v3.0
  (arbre, banc, panier, plot, école) ne sont plus dans le jeu. Le préau, les terrains, les buts, les tables de
  ping-pong, le sol et ses détails, les ombres et l'horizon sont dessinés par le jeu (`js/render/playground.js`).
- **Les personnages 3D de la version web** (v2.8) : dessinés avec **three.js** 0.170 (« three.js authors », licence
  **MIT**, threejs.org) et son décodeur de modèles compressés **meshoptimizer** (Arseny Kapoulkine, licence **MIT**).
  Le texte des deux licences est en tête de `js/vendor/three-lite.js` (il voyage donc dans le `game.js` du build Poki)
  et dans `js/vendor/LICENSE-three.txt` et `js/vendor/LICENSE-meshoptimizer.txt`. Outils pour les fabriquer, pas dans
  le jeu : esbuild et gltfpack (licence MIT).
- **La version 3D** (en préparation) : faite avec **Godot Engine** 4.7 (licence MIT, godotengine.org) et des modèles
  écrits pour **Blender** 5.3 (gratuit ; seuls les modèles fabriqués sont dans le jeu). Police **Fredoka** (« The Fredoka
  Project Authors », licence **SIL Open Font License 1.1**, texte de la licence dans `godot/assets/fonts/OFL-Fredoka.txt`),
  prise dans le paquet npm `@fontsource/fredoka` 5.3.0. Ces licences sont livrées avec la version web Godot :
  `essai-godot/LICENCES-GODOT.txt` (Godot et ses composants) et `essai-godot/OFL-Fredoka.txt`.

## La musique du jeu (v3.3) : « Soleil en récré »

Une musique 8-bit originale, composée pour le jeu, à la place de la voix du soleil : 124 battements par minute, en do
majeur, une boucle de 62 s. Le thème sautille (la cour de récré), puis la mélodie dit « 1, 2, 3… » ; vient un passage sur
la pointe des pieds où la musique **se fige deux fois**, comme les joueurs quand le soleil se retourne ; un roulement de
caisse claire relance le thème.

Elle est **jouée par le code**, comme les musiques des boss : aucun fichier à télécharger, et une boucle parfaite. Elle
joue pendant les parties (niveaux, course infinie, 2 joueurs), pas sur l'accueil ni sur la carte, ni pendant un boss (il a
sa musique) ; plus bas quand le soleil chante ; coupée par 🔊, en pause et pendant une pub, puis elle reprend où elle en
était. Une nouvelle partie la reprend au début.

- **Une version par monde** (v3.4) : la même mélodie et les mêmes moments, d'autres instruments. La cour : celle
  d'origine ; le parc : flûte, guitare, percussions en bois, oiseaux ; la plage : steel drum, accords reggae, vagues ;
  la montagne : boîte à musique, nappes, grelots. La course infinie et les 2 joueurs : celle de la cour.
- **Le bouton Musique** (v3.4), dans la pause : coupe la musique (et celles des boss), pas les bruitages ; le choix est
  gardé. 🔊 coupe toujours tout.
- **La partition** : `js/audio/theme.js` (la mélodie note par note, les accords ; les instruments de chaque version dans
  `STYLES` et les fonctions `cour`, `parc`, `plage`, `neige` ; une mesure = 16 pas).
- **Quand elle joue, et son volume** : `Music.theme` dans `js/audio/music.js`. `THEME_VOL` : son volume, celui des
  musiques de boss ; `THEME_DUCK` : pendant le chant (4 dB plus bas, v3.3.1).
- **Les bruitages** (`js/audio/sounds.js`) sont réglés par rapport à elle (v3.3.1) : le chant environ 5 dB au-dessus, les
  sons fréquents au plus 6 dB, les plus rares 8 dB, le rayon qui grille 10 dB. Le test 35 le vérifie.
- **L'écouter sans jouer** : `python3 tools/music/render.py` fait `dist/soleil_en_recre.mp3` (deux tours de suite, pour
  entendre la boucle ; il faut Playwright et ffmpeg) ; `python3 tools/music/render.py 1 plage` : un tour de la version de
  la plage (`parc`, `plage`, `neige`). Pratique après avoir changé une note.
- Les tests 34, 35 et 36 de `tools/tests/test_poki.py` vérifient la partition, ses versions et tout ce qui précède.

