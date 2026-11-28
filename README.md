# WORLDTHIEF : Beyond the Rift

Jeu de stratégie au tour par tour, inspiré d'Advance Wars : on joue l'Hégémonie d'Ostral, qui envahit les royaumes d'Aldaria à travers la Faille.

## Télécharger
Le jeu pour Windows : [`release/WORLDTHIEF.exe`](release/WORLDTHIEF.exe). Il se met à jour tout seul au lancement (il lit `version.json`).

## Contenu du dépôt
- `source/` : le jeu (HTML/JavaScript), ses données (`assets/`) et `build.py`, qui assemble `index.html`.
- `lanceur/` : le lanceur Windows en Go (ouvre le jeu dans Edge ou Chrome, gère la mise à jour automatique) et son icône.
- `release/` : l'exécutable publié.
- `version.json` : la version publiée, lue par le lanceur.

## Reconstruire
    cd source && python3 build.py            # écrit index.html
    cp index.html ../lanceur/ && cd ../lanceur
    GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -ldflags "-H windowsgui -s -w" -o WORLDTHIEF.exe .

Pour publier une nouvelle version : changer `VERSION` dans `source/src/data.js` et `Version` dans `lanceur/update.go`, reconstruire, remplacer `release/WORLDTHIEF.exe` et mettre à jour `version.json`.
