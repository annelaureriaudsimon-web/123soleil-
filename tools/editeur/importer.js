// tools/editeur/importer.js — À coller dans la console de l'éditeur de three.js (threejs.org/editor) : il y charge le
// personnage du jeu (tools/editeur/personnage.glb), lui rend ses noms en français, cache les accessoires des autres
// tenues (ils restent dans la liste : coche « Visible » pour les voir), ajoute deux lumières et le cadre à l'écran.
// Il lit le modèle lui-même (sans la fenêtre d'options d'import de l'éditeur, qui attendrait un clic).
// L'adresse du modèle peut être changée avant de coller : window.PERSO_URL = '…'.
(async () => {
  const url = window.PERSO_URL ||
    'https://raw.githubusercontent.com/annelaureriaudsimon-web/123soleil-/editeur-threejs/tools/editeur/personnage.glb';
  const res = await fetch(url);
  if (!res.ok) throw new Error('Le modèle n’a pas pu être téléchargé (' + res.status + ')');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const buf = await res.arrayBuffer();
  const gltf = await new Promise((ok, ko) => new GLTFLoader().parse(buf, '', ok, ko));
  const added = gltf.scene;
  let perso = added, parts = 0, hidden = 0;
  added.traverse(o => {
    const u = o.userData || {};
    if (u.nom) o.name = u.nom;                                   // les vrais noms (le chargeur remplace les espaces)
    if (u.nom === 'Personnage') perso = o;
    if (u.piece) parts++;
    if (u.cache) { o.visible = false; hidden++; }
  });
  added.name = 'Personnage de 1, 2, 3… SOLEIL !';
  const T = window.THREE;
  const sky = new T.HemisphereLight(0xfff1dc, 0x7d6f8f, 2.4);
  sky.name = 'Lumière du ciel';
  const key = new T.DirectionalLight(0xffffff, 2.2);
  key.name = 'Lumière principale';
  key.position.set(2, 4, 3);
  editor.addObject(added);
  editor.addObject(sky);
  editor.addObject(key);
  editor.signals.sceneGraphChanged.dispatch();
  editor.select(perso);
  editor.focus(perso);
  return { morceaux: parts, caches: hidden, scene: editor.scene.children.map(o => o.name) };
})();
