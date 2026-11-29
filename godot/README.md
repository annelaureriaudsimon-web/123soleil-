# La version Godot (en préparation)

Le jeu refait en 3D « douce et colorée », avec **Blender** (les modèles) et **Godot 4.7** (le jeu), deux outils gratuits.
La version web (à la racine du dépôt) reste celle qui est en ligne tant que la version Godot n'est pas au moins aussi
complète. Étape 1 : le coureur, les rivaux de la cour, le soleil, la cour et **le niveau 1-1 jouable**.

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
                character.gd (un personnage et sa tenue), sun3d.gd (le soleil), world_cour.gd (la cour), main.gd (le départ)
shaders/        soft_toon (le rendu doux des personnages et des décors) et track (la piste)
tests/trace.gd  rejoue des essais pour les comparer à la version web (tools/tests/test_godot.py)
```

## Refaire les fichiers

- Un modèle : `python blender/runner.py assets/models/runner.glb` avec le module `bpy` de Blender (pareil pour `sun.py`
  et `cour.py`).
- Les niveaux : `node tools/export_levels.js` ; les textes : `node tools/export_i18n.js` (depuis la racine du dépôt).
  On ne modifie jamais `data/*.json` à la main : on change la version web, puis on relance ces scripts.
- La version web à essayer : `python3 tools/export_godot.py <chemin de Godot>` (elle va dans `essai-godot/`, avec la
  licence de Godot et de ses composants, `LICENCES-GODOT.txt`, et celle de la police, `OFL-Fredoka.txt` : à livrer
  avec le jeu).

## Réglages utiles dans l'adresse (essais et captures)

`?lang=de` (une langue), `?view=viewer` / `?view=sun` / `?view=outfits` (les vitrines), `?auto=moyen` (un cerveau joue à
ta place), `?at=6.5` (tout se fige à 6,5 s de jeu), `?hold=0-4.6` (on « maintient » de 0 à 4,6 s), `?speed=0.5`,
`?phase=intro`, et la caméra : `?yaw_p=13&pitch_p=-6&dist_p=4.2&head=62` (`_p` = portrait, `_l` = paysage).
