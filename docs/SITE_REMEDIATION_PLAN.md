# JUJU WORLD — audit et plan de remise à niveau

Branche de travail : `site-complete-overhaul`
Branche de référence protégée : `main`
Objectif : corriger les défauts du site et du jeu par étapes vérifiables, sans casser la version publiée.

## Règles de travail
- Ne pas pousser ces corrections sur `main` pendant cette phase.
- Conserver l'architecture actuelle Canvas 2D + Leaflet + OpenStreetMap/Overpass.
- Faire des changements petits et réversibles, avec tests après chaque lot.
- Ne jamais annoncer un gain FPS/RAM comme mesuré sur le PC du joueur sans mesure réelle sur ce PC.
- Priorité à la stabilité sur un ordinateur avec 8 Go de RAM et aux temps de démarrage.

## Audit initial — éléments confirmés dans le dépôt

### P0 — démarrage, stabilité et performances
- [ ] Vérifier toutes les étapes du bouton de démarrage : sélection du lieu, chargement, progression, erreurs réseau, entrée effective en partie.
- [ ] Rendre le chargement géographique résilient : délais, annulation, réponses Overpass indisponibles, absence de données et reprise.
- [ ] Éviter qu'une dépendance externe unique (Leaflet, tuiles, géocodage ou Overpass) bloque toute l'interface.
- [ ] Vérifier les allocations et le travail par image sur les grandes zones ; conserver des limites mémoire aux caches.
- [ ] Vérifier la libération des timers, écouteurs et ressources lors d'un retour à l'accueil ou d'un redémarrage.
- [ ] Tester les scénarios de ralentissement, mémoire limitée et réseau lent dans les tests automatisés.

### P1 — commandes et boucle de jeu
- [ ] Vérifier WASD, ZQSD, flèches, visée souris, rotation continue et interactions clavier/souris.
- [ ] Vérifier que les contrôles de formulaire et de recherche ne sont pas interceptés par les raccourcis du jeu.
- [ ] Vérifier les actions réelles de l'inventaire : ramasser, sélectionner, équiper, utiliser, déposer et sauvegarder les objets.
- [ ] Vérifier collisions, déplacements sur routes et passages entre bâtiments.
- [ ] Vérifier les bots : apparition progressive, déplacement, perception et comportement cohérent.
- [ ] Vérifier les véhicules, couvertures, points d'intérêt et limites de l'arène.

### P1 — carte et rendu
- [ ] Vérifier que le lieu choisi correspond réellement à la zone affichée.
- [ ] Vérifier les bâtiments, routes, espaces verts, arbres, mobilier, ponts et relief, y compris quand les données sont partielles.
- [ ] Vérifier la lisibilité de la scène, la taille relative du personnage et la caméra aérienne fixe.
- [ ] Vérifier le rendu sur différentes résolutions et densités de pixels.
- [ ] Vérifier les erreurs de projection, géométries invalides et zones OSM sans données.

### P1 — interface et accessibilité
- [ ] Vérifier tous les boutons et leurs états (chargement, désactivé, erreur, succès).
- [ ] Vérifier les traductions françaises/anglaises, y compris les textes générés pendant la partie.
- [ ] Vérifier les interfaces de menu, paramètres, carte, inventaire, HUD et mobile.
- [ ] Vérifier le focus clavier, les libellés accessibles, les contrastes et les retours d'erreur.
- [ ] Vérifier qu'aucun panneau ne masque le personnage ou les informations importantes.

### P1 — sauvegardes et progression
- [ ] Tester création, sélection, renommage, remplacement et chargement des emplacements de sauvegarde.
- [ ] Vérifier la sérialisation complète des objets, équipements, position, paramètres et progression.
- [ ] Vérifier les quotas localStorage, données corrompues, migration et mode privé.
- [ ] Vérifier la cohérence des statistiques et l'autosauvegarde sans ralentissement perceptible.

### P2 — qualité, maintenance et déploiement
- [ ] Vérifier les dépendances externes, leur disponibilité et les solutions de repli.
- [ ] Vérifier les erreurs console et les promesses rejetées.
- [ ] Vérifier le workflow GitHub Pages et les tests sur la branche de travail.
- [ ] Mettre à jour la documentation pour qu'elle corresponde aux commandes et fonctionnalités réellement présentes.
- [ ] Établir une liste claire des fonctionnalités réellement implémentées, partielles ou simulées.

## Méthode de validation
1. Reproduire le défaut avec un test ou une procédure précise.
2. Corriger un seul groupe de problèmes à la fois.
3. Exécuter validation JavaScript et tests navigateur.
4. Tester les scénarios réseau réel quand cela est possible ; distinguer tests simulés et tests réels.
5. Conserver un journal des commits, résultats et limites connues.

## Limites connues à ne pas masquer
- Les tests navigateur avec réponses géographiques simulées ne prouvent pas la disponibilité des serveurs Overpass en production.
- Les bots locaux ne constituent pas un vrai mode multijoueur réseau.
- Les performances sur le PC de l'utilisateur doivent être vérifiées sur sa machine ; les tests CI ne remplacent pas cette mesure.
- La branche de travail ne sera pas publiée sur GitHub Pages tant que les corrections ne sont pas validées et fusionnées.
