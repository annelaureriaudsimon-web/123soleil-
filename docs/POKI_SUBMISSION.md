# Envoyer le jeu à Poki : tout ce qu'il faut (v3.1)

Ce dossier contient ce que Poki demande au moment de proposer le jeu : le titre, les descriptions, les commandes,
les catégories, les images, la vidéo et la liste des règles à respecter. Les textes en anglais sont prêts à copier
(Poki est un site international : la fiche principale est en anglais).

**À faire par toi** (personne ne peut le faire à ta place) : voir la section 8 tout en bas.

---

## 1. Le titre

Le nom du jeu change selon la langue, comme le jeu change de chant (voir section 6). Pour la fiche Poki, il faut
**un seul titre international**. Il se règle à **un seul endroit** : `GAME_TITLE` dans `js/core/config.js`
(le build Poki l'affiche et l'écrit en tête de `game.js`).

5 propositions, de la plus conseillée à la moins conseillée :

| Titre | Pourquoi |
|---|---|
| **Red Light Sun** ⭐ conseillé | Court, se lit sur une petite vignette, contient « red light » (ce que les joueurs tapent dans la recherche) et dit qui est le personnage. |
| **Red Light, Sun Light!** | Joue avec « Red light, green light » ; plus long, un peu moins lisible en petit. |
| **Freeze, Sun!** | Très court, dit le geste du jeu (se figer). Moins trouvable par la recherche. |
| **Don't Move, Sunny!** | Dit la règle en 3 mots, ton drôle. |
| **1, 2, 3… Sun!** | Le plus proche du titre français, mais « 1, 2, 3 » ne dit rien aux joueurs anglophones. |

Le titre français reste **« 1, 2, 3… SOLEIL ! »** (c'est ce qui s'affiche dans le jeu en français).

---

## 2. Descriptions (à copier)

### Courte (anglais, 1 phrase)
> Hold to run toward the sun, freeze the moment it turns around — and don't fall for its trap words!

### Courte (français)
> Maintiens pour courir vers le soleil, fige-toi dès qu'il se retourne… et ne tombe pas dans ses mots pièges !

### Longue (anglais)
> **Red Light Sun** is the playground classic, with a cheeky sun that cheats.
>
> Hold to run. The sun counts “1, 2, 3…” then shouts a word: if it's “RED LIGHT!”, stop before it turns around. If it sees you move, you're TOASTED!
>
> But the sun loves to trick you: “RED HAT!” — that's a trap word, keep running! It hesitates, stutters, speeds up, pretends to turn away, sneezes, recounts while staring at you, hides behind a cloud (watch its reflection!) and even hires a plane with a fake banner. Other kids shout “HE'S NOT LOOKING!” — don't believe them. Wait for the “ding” before you run again… but hurry: the sun is setting, there aren't enough deckchairs and your ice cream is melting! And up in the mountains, watch out for black ice: you'll slide a long way, so let go at “3”!
>
> - 32 short levels in 4 worlds (the playground, the park, the beach and the mountain), each with 3 stars to earn
> - Race against kids with their own personalities: the Careful, the Speedster, the Steady
> - 4 bosses: the Cool Sun 😎, the Prankster Sun 🤡, the Holiday Sun 🏖️ and the Snow Sun ❄️
> - Endless run and a 2-player mode on the same screen
> - Outfits to unlock, daily missions, ranks and medals
> - Plays in English, French, Spanish, Portuguese, German and Italian — with each country's own chant!

### Longue (français)
> **1, 2, 3… SOLEIL !** : le jeu de la cour de récré, avec un soleil qui triche.
>
> Maintiens pour courir. Le soleil compte « 1, 2, 3… » puis crie un mot : si c'est « SOLEIL ! », arrête-toi avant qu'il se retourne. S'il te voit bouger, tu es GRILLÉ !
>
> Mais le soleil adore piéger : « SOLDES ! », c'est un mot piège, continue ! Il hésite, bégaie, accélère, fait semblant de se retourner, éternue, recompte en te regardant, se cache derrière un nuage (regarde son reflet !) et fait même passer un avion avec une fausse banderole. Les autres enfants crient « IL REGARDE PAS ! » : ne les crois pas. Attends le « ding » avant de repartir… mais dépêche-toi : le soleil se couche, il n'y a pas assez de transats et ta glace fond ! Et à la montagne, attention au verglas : on glisse longtemps, alors lâche dès le « 3 » !
>
> - 32 niveaux courts dans 4 mondes (la cour de récré, le parc, la plage et la montagne), 3 étoiles à gagner dans chacun
> - Des enfants qui courent contre toi, chacun avec son caractère : le Prudent, le Fonceur, le Régulier
> - 4 boss : le Soleil Cool 😎, le Soleil Farceur 🤡, le Soleil Vacancier 🏖️ et le Soleil des Neiges ❄️
> - Course infinie et mode 2 joueurs sur le même écran
> - Des tenues à débloquer, des missions du jour, des rangs et des médailles
> - En français, anglais, espagnol, portugais, allemand et italien, avec le chant de chaque pays !

---

## 3. Commandes (champ « Controls »)

| | Anglais (à copier) |
|---|---|
| Ordinateur | **Hold Space** (or ↑, W, Enter, or the mouse button) to run · **release** to stop · **Esc / P**: pause · **M**: sound · 2 players: **A** and **L** |
| Téléphone / tablette | **Hold your finger** on the screen to run · **lift it** to stop · 2 players: each player holds their half of the screen |

---

## 4. Catégories et mots-clés

Poki laisse proposer jusqu'à 4 catégories (il choisit ensuite lui-même) :
**Skill**, **Casual**, **2 Player**, **Kids** (ou **Reaction** si la catégorie existe).

Mots-clés : red light green light, statues, freeze, playground game, sun, reaction, timing, 2 player, kids, one button.

---

## 5. Les images et la vidéo — `python3 tools/thumbnails/make.py`

Fabriquées à partir du **vrai jeu** (mode vitrine `index.html?showcase=…`, qui n'existe pas dans le build Poki),
gratuitement (Python + Playwright, ffmpeg pour la vidéo) :

```
python3 tools/thumbnails/make.py             # dist/thumbnails/en/ (anglais)
python3 tools/thumbnails/make.py --lang fr   # dist/thumbnails/fr/
python3 tools/thumbnails/make.py --video     # + miniature animée .mp4
```

| Fichier | Taille | Pour quoi |
|---|---|---|
| `carre_regard.png` ⭐ | 1024×1024 | **La miniature conseillée** : le soleil te regarde, le coureur figé bras en l'air, sans texte (Poki : « évitez le texte »). |
| `carre_boss.png` | 1024×1024 | Autre choix : le Soleil Cool à lunettes au coucher du soleil (le mot « BOSS » est petit). |
| `carre_piege.png` | 1024×1024 | Le mot piège rayé : montre l'idée du jeu, mais il y a du texte. |
| `carre_titre.png` / `carre_sans_titre.png` | 1024×1024 | L'accueil avec / sans le logo. |
| `paysage_titre.png`, `paysage_course.png` | 1920×1080 | Si Poki demande un format large (bannière). |
| `paysage_regard.png`, `paysage_piege.png` (v3.1) | 1920×1080 | Avec `paysage_course.png` : les **3 captures de vraie partie** du formulaire de Poki (la cour, le parc, la plage). |
| `portrait_titre.png`, `portrait_regard.png` | 1080×1920 | Si Poki demande un format vertical. |
| `miniature_animee_1080.mp4` | 1080×1080, 60 i/s, 5 s | La **miniature animée** (obligatoire avant la sortie mondiale) : le boss compte, un mot piège, il se retourne. |

Règles de Poki respectées : carré plein cadre d'au moins 628 px, pas de bord ni de coins arrondis (Poki les ajoute),
un personnage net au centre, fond simple, contraste fort, peu ou pas de texte, presque pas du turquoise de Poki
(`#83FFE7` : l'outil en mesure la part, 0 à 4 %) ; vidéo carrée 1080×1080, 50 i/s ou plus, 4 à 6 s, .mp4, sans curseur
ni interface. Conseil : une miniature dessinée à la main à partir de `carre_regard.png` (coureur plus grand, soleil plus
expressif) ferait encore mieux ; celles-ci sont propres et fidèles au jeu, donc utilisables tout de suite.

---

## 6. Les langues (v2.4)

Le jeu parle **français, anglais, espagnol, portugais (Brésil), allemand et italien**. Il prend la langue de l'appareil
(sinon l'anglais) ; le joueur peut la changer depuis l'accueil (bouton rond avec le drapeau, en haut à droite), sans recharger.
v3.2 : la carte des langues montre un drapeau par langue, avec son nom dessous, écrit dans sa propre langue (portugais :
le Brésil, anglais : le Royaume-Uni ; dessinés en SVG, car les drapeaux en emoji ne s'affichent pas sous Windows). Le choix
est mémorisé.
Pour tester : `index.html?lang=de`.

**Le chant change avec la langue** (seuls les mots changent : le rythme et les dés sont les mêmes
partout, c'est testé) :

| Langue | Début commun des mots pièges (jamais affiché seul depuis la v2.5) | Vrai signal | Exemples de mots pièges | Lune |
|---|---|---|---|---|
| Français | SO… | SOLEIL ! | SOLDES, SOUPE, SOFA… | LUNE ! |
| Anglais | RED… | RED LIGHT! | RED HAT, RED BUS, RED NIGHT… | MOON! |
| Espagnol | PO… | ¡POLLITO! | ¡POLLO!, ¡POMELO!, ¡POSTRE!… | ¡LUNA! |
| Portugais | BA… | BATATINHA! | BANANA, BALÃO, BARCO… | LUA! |
| Allemand | SO… | SONNE! | SOFA, SOCKE, SONNTAG… | MOND! |
| Italien | STE… | STELLA! | STECCO, STELO, STEREO… | LUNA! |

Chaque langue a **12 mots pièges** et 5 pour la Lune (le même nombre partout : un même dé donne le même « numéro »
de mot dans toutes les langues). v3.2 : la voix du soleil a été retirée ; v3.3 : la musique du jeu, « Soleil en récré » (instrumentale, sans paroles,
jouée par le code), la remplace.

### Traductions dont je ne suis pas sûr (à faire relire par quelqu'un qui parle la langue)

- **Espagnol** : « ¡POLLITO! » vient de « un, dos, tres, pollito inglés » (Espagne). En Amérique latine, le jeu
  s'appelle souvent « un, dos, tres, calabaza » ou « luz roja, luz verde ». Le piège « ¡POLLO! » est très proche
  de « ¡POLLITO! » (exprès, mais peut-être trop dur). « Sol Guay » (le boss) sonne espagnol d'Espagne.
- **Portugais** : écrit pour le Brésil (« você », « tela », « fase »). « Sol Maneiro » est de l'argot brésilien.
- **Allemand** : le vrai jeu s'appelle « Ochs am Berg, 1, 2, 3! » ; « SONNE! » a été choisi pour garder le soleil et
  des mots pièges qui commencent pareil (« SO… »). « SONNTAG! » commence comme « SONNE! » : piège exprès, à vérifier en jeu.
  Le soleil est féminin en allemand (« sie ») : les textes suivent ça, sauf quelques phrases sur les rivaux.
- **Italien** : « STEARINA », « STERPO », « STEVIA » sont des mots réels mais peu courants pour des enfants.
- **Toutes** : les noms des boss et des rangs (« Maître du Soleil », « Roi Soleil »), les moqueries du soleil et
  les petites phrases des rivaux sont des adaptations libres, pas des traductions mot à mot.
- **v2.5, à faire relire aussi** : le Soleil Vacancier (« Sol Veraneante », « Sol de Férias », « Urlaubssonne »,
  « Sole in Vacanza »), la banderole de l'avion (« ¡ADELANTE! », « PODE CORRER! », « LAUF JETZT! », « AVANTI! »), le
  cri de la fausse alerte (« ¡NO MIRA! ¡CORRE! », « ELE NÃO TÁ OLHANDO! CORRE! », « SIE SCHAUT NICHT! LAUF! »,
  « NON GUARDA! CORRI! ») et les phrases des niveaux de la plage. En allemand, le soleil est « sie » : le cri dit
  « SIE SCHAUT NICHT! ».
- **v2.6, à faire relire aussi** : le Soleil des Neiges (« Sol de las Nieves », « Sol das Neves », « Schneesonne »,
  « Sole delle Nevi »), les bannières (« ¡BAJADA! / ¡HIELO! », « DESCIDA! / GELO! », « ABFAHRT! / GLATTEIS! »,
  « DISCESA! / GHIACCIO! »), « lâche dès le 3 » dans chaque langue, les luges (« trineos », « trenós », « Schlitten »,
  « slitte ») et les noms des niveaux de la montagne (« El refugio » pour le chalet en espagnol ; « Die Berghütte » en
  allemand). En allemand, la Schneesonne est « sie ».

Ajouter une langue : copier `js/core/lang/it.js`, traduire, ajouter la langue dans `LANGS` (`js/core/i18n.js`) et
le `<script>` dans `index.html` ; le test 29 de `tools/tests/test_poki.py` dit s'il manque un texte.

---

## 7. Les règles de Poki : où on en est

D'après sdk.poki.com/requirements et les autres pages pour les développeurs (novembre 2026).

| Règle | État | Où / comment c'est vérifié |
|---|---|---|
| Jouable sur téléphone et tablette, plein écran en portrait et en paysage | ✅ | Tests à 390×844, 844×390, 640×360, 836×470, 1031×580 ; plein écran : c'est le bouton de Poki (on n'en ajoute pas) |
| Grands écrans (16:9, 1920×1080, 2560×1440…) | ✅ | Interface agrandie jusqu'à ×1,6 (test 25) |
| Aucune requête externe (polices, images, sons, librairies) | ✅ | Tout est dessiné en code, sauf 7 petites images d'effets (Kenney, CC0) rangées dans le code (data URI, v2.7) ; le build vérifie qu'aucune adresse externe sauf le SDK n'existe |
| Aucun lien sortant | ✅ | Build (« aucun lien sortant ») ; le partage a été retiré |
| Droits sur tout le contenu | ✅ | Tout est fait pour le jeu, sauf les 7 images d'effets du « Particle Pack » de Kenney : licence CC0 (domaine public, usage commercial permis, crédit non obligatoire). Crédit dans le README, sans lien dans le jeu |
| Aucune pub en dehors du SDK Poki | ✅ | Le build vérifie que le SDK n'est appelé que depuis `js/platform/poki.js` |
| Pas de logo ni d'écran de démarrage pendant les premiers pas | ✅ | 1re visite : directement le niveau 1, sans titre (test 1). Le logo n'apparaît qu'à l'accueil des joueurs qui reviennent |
| Jouable avec un bloqueur de pub, sans message sur le bloqueur | ✅ | Mode de secours (test 10) ; les boutons 🎬 ne donnent rien mais ne disent rien de spécial |
| Navigation privée : `localStorage` dans un try/catch | ✅ | Build (`localStorage` toujours via `S.store`) |
| SDK : `gameLoadingFinished`, `gameplayStart/Stop`, `commercialBreak`, `rewardedBreak` | ✅ | `docs/POKI_INTEGRATION.md` ; tests 1 à 24 ; Poki Inspector (section 10 de ce document-là) |
| Pubs récompensées : bouton normal vert à côté, 🎬 jamais vert, récompense seulement si vue en entier | ✅ | Tests 19 à 24 |
| Jeu figé et muet pendant une pub | ✅ | Test 6 |
| Poids : viser 8 à 10 Mo au plus | ✅ | Le build pèse bien moins de 1 Mo (vérifié à chaque build) |
| Chargement rapide | ✅ | Pas de fichier à télécharger à part le SDK ; jouable en moins de 3 s (test 1) |
| Miniature carrée ≥ 628 px, sans bord ni coins arrondis, peu de texte, pas trop de #83FFE7 | ✅ | `tools/thumbnails/make.py` (section 5) |
| Miniature animée 1080×1080, ≥ 50 i/s, 4–6 s, .mp4 | ✅ | `make.py --video` |
| Daltoniens : jamais une information donnée par la couleur seule | ✅ | Étoile « POW » derrière le vrai signal, mot piège rayé, étoiles vides plus petites (test 28) |
| Qualité d'image qui s'adapte aux appareils lents | ✅ | Automatique, + réglage dans le menu pause (test 27) ; même partie à 30, 60 ou 120 images/s (test 26) |
| v3.1 — Chargement initial léger (la 3D après `gameLoadingFinished`) | ✅ | 353 Ko compressés au démarrage au lieu de 774 (build : « La 3D est téléchargée après le démarrage » ; test 32) |
| v3.1 — Commandes tactiles sur les tablettes | ✅ | Test 32 (1024×768 et 768×1024 tactiles : la main et « Touche… », pas le clavier) |
| v3.1 — Tutoriel visuel | ✅ | Test 32 (1re visite : la main + « MAINTIENS », qui s'en va dès qu'on maintient) |
| v3.1 — Intros passables | ✅ | Test 32 (la cinématique du boss se passe d'un appui) |
| v3.1 — Page GitHub sans SDK Poki (pas d'alerte « Unauthorized Game Hosting ») | ✅ | Test 32 |

---

## 8. À faire par toi

**v3.1 — comment on entre chez Poki aujourd'hui** : Poki for Developers est en accès limité. On ne crée pas son
compte soi-même : on **propose le jeu** avec le formulaire <https://developers.poki.com/guide/share> (« Apply now »),
puis Poki recontacte les jeux qui lui plaisent (il juge la qualité, surtout la prise en main et la boucle de jeu,
et le bon fonctionnement sur téléphone et ordinateur). Ce que demande le formulaire, et quoi y mettre :

| Champ | Quoi mettre |
|---|---|
| Nom, e-mail, studio, société enregistrée, pays, taille de l'équipe | À toi de remplir (« Just me » pour l'équipe) |
| Plateformes déjà utilisées | « Web / browser » (la page GitHub) ou « This is our first game » |
| Titre, description | Section 1 (`GAME_TITLE`) et la description courte de la section 2 |
| Moteur | « Custom engine / framework » (JavaScript et canvas, three.js pour les personnages). Poki apprécie qu'on dise les outils d'IA utilisés (décor 3D : Meshy ; aide au code : Claude) : <https://sdk.poki.com/working-with-ai> |
| Build jouable | « Playable browser build » + le lien de la page GitHub (jouable sans connexion) |
| 3 captures d'écran de vraie partie (PNG/JPEG/WebP, 5 Mo max) | `paysage_course.png`, `paysage_regard.png`, `paysage_piege.png` (section 5, trois mondes) |
| Pourquoi Poki | Le jeu de la cour de récré que tout le monde connaît, en un seul bouton, pour toute la famille, en 6 langues, avec un mode 2 joueurs sur le même écran |
| Déjà sorti ailleurs ? | Honnêtement : seulement la page de test GitHub (gratuite, sans pub). Si Poki demande l'exclusivité web, il faudra la retirer (voir 2. ci-dessous) |
| Content & Brand Guidelines | À lire et cocher |

Ensuite, si Poki dit oui :

1. **Exclusivité** : Poki préfère les jeux qu'on ne trouve que chez lui sur le web. Le jeu est aujourd'hui public sur
   GitHub Pages : si Poki le demande, retire la page (GitHub → Settings → Pages) ou rends le dépôt privé.
2. **Créer ton jeu** dans Poki for Developers (l'accès arrive avec la réponse de Poki).
3. **Choisir le titre** (section 1) et le mettre dans `GAME_TITLE` (`js/core/config.js`) si ce n'est pas « Red Light Sun ».
4. Lancer `node tools/build-poki.js` → il doit dire « TOUT EST OK » ; envoyer `dist/soleil-poki.zip` sur Poki.
5. Faire la **liste du Poki Inspector** (`docs/POKI_INTEGRATION.md`, section 10) sur ton téléphone et ton PC.
6. Lancer `python3 tools/thumbnails/make.py --video` (à refaire : le décor du monde 1 a changé en v3.0), choisir la miniature (conseil : `carre_regard.png`) et l'envoyer
   avec la vidéo.
7. Copier les descriptions, les commandes et les catégories (sections 2 à 4).
8. Si possible, faire relire les traductions incertaines (section 6) par quelqu'un qui parle la langue.
9. Pendant la « Web Fit Test » de Poki : regarder les chiffres (temps de jeu, joueurs qui reviennent) et me les
   envoyer, pour savoir quoi améliorer ensuite.
