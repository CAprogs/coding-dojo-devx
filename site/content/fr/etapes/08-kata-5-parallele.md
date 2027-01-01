Dernier kata : deux ou trois petites stories menées **de front**, une par worktree. Votre rôle change : vous ne suivez plus chaque action, vous **spécifiez**, puis vous **relisez** et vous intégrez.

```bash
git fetch upstream
git switch -c kata-5-<toi> upstream/kata-5
```

## Choisir et spécifier (5 min)

Prenez au moins deux stories du [backlog](#/backlog) : DN-5, DN-6, DN-7. Pour chacune, écrivez une spec de cinq lignes : question, modèle, colonnes, test, commande de preuve. Votre prompt `/new-model` est fait pour ça.

- [ ] Les stories choisies ne modifient pas les mêmes fichiers.

> **Astuce** : demandez un fichier YAML par nouveau modèle (`_fct_accessible_events.yml`), pour éviter les conflits à la fusion.

## Ouvrir un worktree par story (5 min)

Utilisez **New Worktree** dans l'Agents window, ou en ligne de commande :

```bash
git worktree add .worktrees/dn6 -b dn6-<toi> kata-5-<toi>
git worktree add .worktrees/dn7 -b dn7-<toi> kata-5-<toi>
```

Dans chaque worktree : `uv run just worktree-setup`. Chacun a son propre entrepôt, les sessions ne se gênent pas.

## Lancer les sessions en parallèle (10 min)

Une session par worktree, chacune avec sa spec et l'exigence de preuve : « termine quand `uv run just dbt-build-ci` et `uv run just lint-sql` passent ». Surveillez les demandes d'approbation, pas chaque ligne.

> **Attention** : la vitesse d'ensemble est celle de la relecture. N'ouvrez pas plus de sessions que vous ne pouvez en relire.

## Fusionner et prouver (5 min)

Relisez chaque diff, commitez dans chaque worktree, puis depuis votre branche, une à la fois :

```bash
git merge dn6-<toi>
git merge dn7-<toi>
uv run just dbt-build-ci
uv run python course/checks/kata_check.py kata-5
git push -u origin kata-5-<toi>
gh pr create --repo CAprogs/coding-dojo-devx --base kata-5
git worktree remove .worktrees/dn6
git worktree remove .worktrees/dn7
```

> **Résultat attendu** : le build passe après la fusion (avec les trois stories, la référence affiche `PASS=36`) et `kata_check` trouve au moins deux stories livrées.

> **Si ça ne marche pas** : la solution complète est sur la branche `kata-solution`.
