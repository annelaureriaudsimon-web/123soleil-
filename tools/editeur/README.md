# Modifier le personnage dans l'éditeur de three.js

L'éditeur de three.js est gratuit et marche dans le navigateur : **https://threejs.org/editor/**. On y règle tout à la
souris : position, rotation et taille de chaque morceau, couleurs et matières, formes à ajouter (boîte, sphère,
cylindre, tore…), lumières.

## Ouvrir le personnage dedans
1. Ouvre https://threejs.org/editor/ (pour l'avoir en français : Paramètres → Langue → Français, puis recharge).
2. Ouvre la console du navigateur (F12), colle le contenu de `importer.js`, puis Entrée.

Le personnage arrive avec ses morceaux en français, rangés en groupes : la tête (qui tourne au cou), le corps, chaque
bras (qui tourne à l'épaule), chaque jambe (qui tourne à la hanche). Les accessoires des autres tenues (casquette,
couronne, cape, capuche…) sont dans la liste mais cachés : coche « Visible » pour les voir. L'éditeur garde ton
travail tout seul (« enregistrement automatique »).

## Les fichiers
- `personnage_editeur.py` : fabrique `personnage.glb` à partir de `godot/blender/runner.py` (le même personnage que le
  jeu), sans squelette, chaque morceau à part. Lance, avec le module `bpy` de Blender :
  `python tools/editeur/personnage_editeur.py tools/editeur/personnage.glb`
- `personnage.glb` : le personnage prêt pour l'éditeur. Chaque morceau garde son nom d'origine dans ses infos
  (`userData.piece`) : c'est ce qui permet de reporter tes changements dans le jeu.
- `importer.js` : le script à coller dans la console de l'éditeur.
