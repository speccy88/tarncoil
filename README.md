# Rust & Dusk

[Jouer dans le navigateur](https://speccy88.github.io/tarncoil/) · [Portfolio de speccy88](https://speccy88.github.io/#jeux)

![Panda roux près de la lanterne de Fern, sous les anciens aqueducs de Rust & Dusk](dist/assets/dusk.webp)

Deux éclats dans la nuit, c’est le signal de Fern. Pars à sa recherche dans un réseau de canaux, de forêts et d’usines. Rassemble six outils, repère les refuges avant la nuit et rallume le passage.

Le jeu propose **416 salles dans 20 régions**. Les cinq animaux ne se déplacent pas tous de la même façon. Essaie le phalanger pour planer, le galago pour sauter plus haut ou la loutre pour plonger. Tu peux aussi régler la durée du jour et explorer en mode paisible.

## Jouer

Le navigateur choisit le français ou l’anglais au premier affichage. La progression se conserve sur cet appareil, dans ce navigateur. Les sauvegardes réalisées sur une autre adresse ne sont pas transférées automatiquement.

Sur téléphone, utilise le manche à gauche et les commandes à droite. En paysage, tu vois davantage du décor. En portrait, la caméra suit le personnage. Touche la lanterne pour afficher le signal de Fern et la carte pour choisir une destination déjà visitée.

| Action | Clavier |
| --- | --- |
| Se déplacer | Touches fléchées |
| Sauter | Espace ou Z |
| Interagir et ramasser | E ou Maj |
| Changer de main ou lâcher l’objet | Q ou R |
| Attaquer ou lancer | X ou F |
| Lanterne de Fern | L |
| Sac et journal | B |
| Carte | M |
| Pause | P ou Échap |

## Modifier le jeu

La branche `main` contient les modules JavaScript, le site statique dans `dist/` et les tests dans `test/`. La branche `gh-pages` sert le contenu de `dist/`. La version fournie est déjà compilée.

```sh
python3 -m http.server 8080 --directory dist
```

Ouvre [localhost sur le port 8080](http://localhost:8080/). Après une modification des modules, utilise Node.js 22.12 ou plus récent et esbuild 0.27.3 pour reconstruire le fichier chargé par le navigateur, puis lance les tests.

```sh
npm exec --yes --package=esbuild@0.27.3 -- node bundle.mjs
node --test test/*.mjs
```

Le script actualise aussi les empreintes des feuilles de style et de l’écran titre. Les licences des polices se trouvent dans [dist/assets](dist/assets/).
