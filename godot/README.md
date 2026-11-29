# La version Godot (en préparation)

Le jeu refait en 3D « douce et colorée », avec **Blender** (les modèles) et **Godot 4.7** (le jeu), deux outils gratuits.
La version web (à la racine du dépôt) reste celle qui est en ligne tant que la version Godot n'est pas au moins aussi
complète. Étape 1 : le coureur, les rivaux de la cour, le soleil, la cour et **le niveau 1-1 jouable**.
Étape 2 (les personnages) : un rendu de dessin animé (contour noir, ombre nette) et des personnages **souples** : les
bras, la tête, l'épi et les rubans partent sur leur lancée et rebondissent (voir « Les personnages souples »).

## Essayer

- **En ligne** (une fois la PR fusionnée) : `https://annelaureriaudsimon-web.github.io/123soleil-/essai-godot/`
  (le jeu web, lui, ne bouge pas : il reste à l'adresse habituelle).
- **Sur ton ordinateur** : installe Godot 4.7 (godotengine.org, gratuit), ouvre `godot/project.godot`, puis F5.
- Commandes : maintiens la souris, le doigt ou Espace pour courir ; lâche pour t'arrêter.

## Les dossiers

```
blender/        les modèles, écrits en Python pour Blender (toolkit.py : les formes et le squelette)
                runner.py → le coureur (toutes les tenues, animations run/idle/freeze/caught/win)
                sun.py → le soleil (visage, bouches, sourcils, paupières, rayons) ; cour.py → les décors de la cour
assets/models/  ce que les scripts Blender fabriquent (.glb) ; assets/fonts/ : Fredoka (licence OFL)
data/           levels.json (les 32 niveaux) et i18n.json (les textes en 6 langues), copiés de la version web
scripts/game/   le moteur d'un niveau, traduit de js/game/ : mêmes réglages, mêmes dés, même partie (match.gd, brain.gd, rng.gd)
scripts/        la mise en scène : level.gd (un niveau qui se joue), hud.gd (le chant, la barre, les cartes),
                character.gd (un personnage et sa tenue), sun3d.gd (le soleil), world_cour.gd (la cour), main.gd (le départ),
                floppy.gd (la souplesse des personnages), head_turn.gd (la tête tournée vers la caméra),
                lab.gd (le labo des mouvements, ?view=lab)
shaders/        cartoon + ink (les personnages : ombre nette et contour noir), soft_toon (les décors), track (la piste)
tests/trace.gd  rejoue des essais pour les comparer à la version web (tools/tests/test_godot.py)
```

## Les personnages souples

- **Le modèle** (`blender/runner.py`) : bras, jambes, cou et manches sont des tuyaux continus, pliés en douceur par le
  squelette (40 os : colonne en 3 morceaux, cou, épaules, épi et rubans en 2 morceaux, bonnet de nuit, cape et queue).
  Les animations (course, attente, statue bras en V, « OUPS ! », victoire) ont une clé par image : leurs boucles
  n'ont aucun à-coup (l'export met la 1re image à 0 s, `export_anim_slide_to_zero`).
- **La physique** (`scripts/floppy.gd`, ajoutée par `Character.enable_springs()`) : le bout de chaque os suit son
  animation au bout d'un ressort (fréquence, amortissement, poids, élan, angle max : table `FLOPPY` de
  `character.gd`). Le corps qui s'arrête net, démarre ou fait la toupie donne de l'élan aux os ; à vitesse
  constante, rien ne traîne. Le tremblement voulu de la statue (`set_jitter()`) secoue le corps sans faire gigoter
  les bras. Calcul en petits pas de 1/120 s, toujours stable.
- **Le rendu** : `shaders/cartoon.gdshader` (couleur franche, ombre nette éclairée depuis la caméra, reflet net des
  cheveux) et `shaders/ink.gdshader` (le contour noir, d'épaisseur constante à l'écran).
- **Les tenues spéciales** : chapeau de paille, bonnet de nuit (3 os), couronne, cape (3 bandes de 3 os), col du
  vampire, hermine, capuche et épines du dino, queue (3 os), manches longues (`sleeves: "long"` dans `outfits.gd`) ;
  les rayures du pyjama et les pois de la tenue paille sont dessinés par le rendu (`pattern` dans `cartoon.gdshader`).
  Le « vent » (6e réglage de `FLOPPY`) fait partir en arrière ce qui flotte quand on court.
- **Le labo** : `?view=lab&scene=stop` (il court puis s'arrête net), `scene=oops`, `win`, `idle`, `lineup` (toi et
  les 5 enfants de la cour en rang ; `&set=casier` : les 8 tenues du casier) ; `?kid=zoe`, `?outfit=vampire`,
  `?cam=side|front|game|back|wide|wideback`, `?springs=0` (sans la physique, pour comparer),
  `?freq=1.5&damp=0.8&elan=1.2` (multiplie les réglages des ressorts).
  Les tests (`tools/tests/test_godot.py`) y vérifient que les membres partent sur leur lancée à l'arrêt net, puis
  que plus rien ne bouge.

## Refaire les fichiers

- Un modèle : `python blender/runner.py assets/models/runner.glb` avec le module `bpy` de Blender (pareil pour `sun.py`
  et `cour.py`).
- **Le même coureur sert aussi à la version web** (v2.8, `js/render/chars3d.js`), en plus léger. Après un changement
  dans `runner.py`, refais les deux, depuis la racine du dépôt :
  - `RUNNER_LOD=0.6 python godot/blender/runner.py /tmp/runner_web.glb` (même forme, moins de facettes : 30 146
    triangles au lieu de 76 020 ; `RUNNER_LOD` règle le nombre de segments dans `blender/toolkit.py`, 1 par défaut) ;
  - `cd tools/web3d && npm install && cd ../..`, puis `node tools/web3d/build.js /tmp/runner_web.glb`.
  - Un nouvel accessoire ou une nouvelle tenue se branche aussi dans `js/render/chars3d.js` (`accessories`,
    `applyOutfit`), comme dans `scripts/outfits.gd`.
- Les niveaux : `node tools/export_levels.js` ; les textes : `node tools/export_i18n.js` (depuis la racine du dépôt).
  On ne modifie jamais `data/*.json` à la main : on change la version web, puis on relance ces scripts.
- La version web à essayer : `python3 tools/export_godot.py <chemin de Godot>` (elle va dans `essai-godot/`, avec la
  licence de Godot et de ses composants, `LICENCES-GODOT.txt`, et celle de la police, `OFL-Fredoka.txt` : à livrer
  avec le jeu).

## Réglages utiles dans l'adresse (essais et captures)

`?lang=de` (une langue), `?view=viewer` / `?view=sun` / `?view=outfits` (les vitrines), `?view=lab` (le labo des
mouvements, voir plus haut), `?auto=moyen` (un cerveau joue à
ta place), `?at=6.5` (tout se fige à 6,5 s de jeu), `?hold=0-4.6` (on « maintient » de 0 à 4,6 s), `?speed=0.5`,
`?phase=intro`, et la caméra : `?yaw_p=13&pitch_p=-6&dist_p=4.2&head=62` (`_p` = portrait, `_l` = paysage).
