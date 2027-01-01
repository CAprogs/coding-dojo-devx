Le dojo se suit **en autonomie** avec ce site. Cette page sert à qui l'anime en salle : les mêmes étapes et les mêmes QCM, avec des temps communs et les diapos.

- Diapos : [séance 1](deck/seance-1.html) et [séance 2](deck/seance-2.html). Flèches pour avancer, `F` plein écran, `S` vue présentateur, `T` minuteur, `O` vue d'ensemble, `L` change la langue.
- Pour projeter ce site sans demande de prénom, ajoute `?projection=1` avant le `#` de l'adresse.

## Déroulé des deux séances

| Séance 1 | Début | Durée | Séance 2 | Début | Durée |
|---|---|---|---|---|---|
| Icebreaker | 0:00 | 15 min | Warm-up prompts | 0:00 | 10 min |
| Introduction | 0:15 | 30 min | Kata 3 | 0:10 | 50 min |
| Setup | 0:45 | 25 min | Kata 4 | 1:00 | 60 min |
| Kata 1 | 1:10 | 65 min | Pause | 2:00 | 15 min |
| Pause | 2:15 | 15 min | Labo Agents window | 2:15 | 50 min |
| Kata 2 | 2:30 | 60 min | Kata 5 | 3:05 | 25 min |
| Atelier Canvas | 3:30 | 30 min | REX et ouverture | 3:30 | 30 min |

## Comptes et suivi de la promotion

1. Dans **Affichage → Mode animateur**, saisis le code animateur. « Animer », les diapos et les actions du suivi apparaissent.
2. Dans [Suivi de la promotion](#/suivi), crée une promotion, puis **copie le lien d'invitation** et partage-le.
3. Chacun crée son compte avec un pseudo (pas de nom complet) et un mot de passe qui ne sert nulle part ailleurs.
4. Depuis le même tableau : réinitialiser une progression, redéfinir un mot de passe oublié, supprimer un compte, ou supprimer la promotion après la formation.

Quitte le mode animateur sur un poste partagé. Le code se change dans l'éditeur SQL de Supabase avec `select private.set_facilitator_code('…');` (12 caractères minimum) : les animateurs connectés sont alors déconnectés.

## Dix jours avant

Copilot et VS Code changent tous les mois.

- [ ] Vérifier les noms de réglages et de fonctions cités dans les étapes, surtout les préversions : [hooks](https://code.visualstudio.com/docs/copilot/customization/hooks), [agent skills](https://code.visualstudio.com/docs/copilot/customization/agent-skills), model router, Agents window, canvas.
- [ ] Si des noms d'outils ont changé, mettre à jour `READ_ONLY_TOOLS` dans `course/checks/kata_check.py` et `course/templates/reviewer.agent.md`.
- [ ] Demander à l'administrateur Copilot : mode Agent activé, budget de crédits par personne et son alerte, politique « MCP servers in Copilot » pour votre siège.
- [ ] Vérifier que les branches `kata-1` à `kata-5` et `kata-solution` sont poussées sur GitHub.
- [ ] Vérifier que le projet Supabase n'est pas en pause (offre gratuite : pause après une semaine sans activité).

## La semaine précédente

- [ ] Envoyer le lien de ce site et demander de faire le [Setup](#/etape/1) avant la séance.
- [ ] Former les binômes en mêlant les niveaux.

## La veille

- [ ] Collecter les captures `PREFLIGHT OK` et traiter les postes en échec.
- [ ] Dérouler les cinq katas sur votre poste, et mesurer les requêtes et crédits consommés.
- [ ] Répéter la démo MCP et l'**enregistrer** : c'est le repli.
- [ ] Ouvrir les diapos et la vue présentateur sur l'écran de la salle.

## Icebreaker : l'Échelle du Vibe Coding (15 min)

1. Afficher les six niveaux de l'[introduction](#/etape/0) : autocomplétion, chat, agent accompagné, vibe coding, spec d'abord, orchestration (3 min).
2. Chacun se place sur le niveau de sa dernière semaine de travail, debout ou par un vote (2 min).
3. Par deux avec un niveau différent : « Qu'est-ce qui te ferait monter, ou redescendre, d'un cran ? » (5 min).
4. Restitution : noter au tableau ce qui manque pour faire confiance. On y revient au bilan (5 min).

Aucun niveau n'est « le bon » : il dépend du coût d'une erreur.

## Warm-up : les meilleurs prompts (10 min)

1. Chaque binôme retrouve son prompt le plus efficace de la séance 1 (2 min).
2. Il le partage dans un document commun avec le résultat obtenu (3 min).
3. Le groupe dégage ce qu'ils ont en commun : contexte donné, preuve exigée, périmètre (5 min).

## En séance

- Faire lire chaque commande avant approbation, dès le début.
- Circuler et débloquer sans relire le code pendant les katas.
- La branche `kata-N` contient la solution du kata précédent : personne ne reste bloqué.
- Faire alterner le clavier à chaque kata.

## Démo MCP (pendant le Labo)

1. Créer un jeton GitHub « fine-grained » limité au seul repo, en lecture sur *Contents* et *Pull requests*.
2. Copier `course/examples/mcp.json` vers `.vscode/mcp.json` sur votre poste uniquement. Le fichier est ignoré par git.
3. Montrer les outils exposés : tous en lecture.
4. En mode Agent : demander les pull requests ouvertes et celles dont les contrôles échouent.
5. Lui demander d'en commenter une : il ne peut pas.
6. Souligner que les titres et descriptions lus ont été écrits par d'autres : ce sont des données non fiables.

L'adresse du serveur peut différer selon votre licence Copilot (domaine dédié aux offres Business ou Enterprise). Documentation : [serveur MCP GitHub](https://github.com/github/github-mcp-server/blob/main/docs/remote-server.md).

## En cas de retard

Séance 1, dans l'ordre :

1. Atelier Canvas ramené à 15 minutes : seules les règles de DN-2 et DN-3, en Markdown.
2. Kata 2 : arrêter après `dim_events` et `fct_today_events`, la branche `kata-3` fournit le reste.

Séance 2, dans l'ordre :

1. Démo MCP remplacée par l'enregistrement.
2. Kata 5 avec deux stories, ou en démonstration par vous.
3. Une seule revue de pull request au bilan.

## Relire les pull requests

- Les pull requests visent une branche `kata-N` et ne sont **jamais fusionnées dans `main`**.
- Au premier envoi depuis un fork, GitHub peut attendre votre clic « Approve and run » avant de lancer la CI.
- La CI exécute `course/checks/` tel qu'il est dans la pull request : regarder d'abord si ce dossier a été modifié.
- Au bilan, relire deux pull requests en direct avec la scorecard. Seul un humain approuve.

## Problèmes connus

- Le hook `sqlfluff-fix` réécrit le SQL pendant `git commit`, qui s'arrête : ajouter les fichiers et recommencer.
- Les messages de commit doivent suivre « Conventional Commits » (`feat(dbt): ...`).
- `just dbt-unit` construit d'abord les parents à vide : un modèle qui ne compile pas échoue à ce moment-là.
- `data/sample/*.parquet` est régénéré à chaque build et ne se commite pas.
- Après 22 h (heure de Paris), les créneaux du soir sont passés : les chiffres « aujourd'hui » diffèrent.

## Publier ce site

Une seule fois, par la personne propriétaire du repo :

1. Sur GitHub, ouvrir **Settings → Pages**.
2. Sous **Build and deployment**, choisir la source **GitHub Actions**.
3. Pousser sur `main` une modification de `site/`, ou lancer le workflow **pages** depuis l'onglet **Actions**.

Le site est ensuite à l'adresse <https://caprogs.github.io/coding-dojo-devx/>. Chaque modification de `site/` poussée sur `main` le met à jour, si les vérifications passent. En local : `uv run just site`.
