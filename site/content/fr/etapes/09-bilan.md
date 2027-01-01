Vous avez construit un pipeline, et surtout un **harnais** autour d'un agent. Reste à dire ce qui a servi, et ce que vous emportez.

## Noter son harnais (10 min)

En binôme, une note de 0 à 2 par ligne.

| Dimension | 0 | 1 | 2 |
|---|---|---|---|
| Contexte | aucun | générique ou long | court, vérifiable, ciblé |
| Preuve | vérifications à la main | des commandes existent | rapides, déterministes, lancées par l'agent |
| Permissions | tout autoriser | liste large | commandes précises, hook sur l'irréversible |
| Procédures | aucune | prompt recollé à chaque fois | prompt file et skill bien décrits |
| Rôles | aucun | agent aux outils larges | rôle en lecture seule, décision humaine |
| Coût | pas suivi | suivi | modèle choisi selon la tâche, chats neufs |

- [ ] Nous avons une note par dimension, et nous savons laquelle progresser en premier.

## Regarder deux pull requests (10 min)

Deux équipes montrent leur diff : ce que l'agent reviewer a trouvé, ce qu'une personne trouve en plus, ce que la CI avait déjà bloqué.

Comparez aussi les chiffres reportés dans les pull requests : modèle, nombre de demandes, contexte. Quelle tâche avait vraiment besoin d'un modèle puissant ?

## S'engager pour lundi (10 min)

Pour votre projet réel, écrivez :

- [ ] la commande unique qui dit « fini » à un agent ;
- [ ] trois lignes qui doivent être dans son `AGENTS.md` ;
- [ ] une procédure qui mérite un skill ;
- [ ] une commande qu'aucun agent ne doit lancer, et ce qui l'en empêche.

> **À retenir** : on ne fait pas confiance à un agent, on construit de quoi vérifier son travail.

## Note : continuer

Les stories non livrées restent dans le [backlog](#/backlog), dont DN-4 en bonus. La solution complète est sur la branche `kata-solution`. Exportez votre progression depuis le bas de page si vous voulez la reprendre ailleurs.
