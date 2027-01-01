**Story** : la responsable produit veut un tableau de bord « Aujourd'hui à Paris ». Vous le construisez avec **dbt-charts** (`dct`) : un fichier YAML versionné, vérifiable en ligne de commande, donc vérifiable par un agent. Puis vous en faites un **skill**.

```bash
git fetch upstream
git switch -c kata-4-<toi> upstream/kata-4
uv run just dbt-build-ci
```

## Découvrir dbt-charts (10 min)

Un tableau de bord tient en trois blocs : des `queries` (le SQL calcule), des `charts` (on branche des colonnes), des `rows` (la mise en page).

```bash
uv run dct skills chart
uv run just charts-validate
```

> **Résultat attendu** : `charts-validate` répond `No board yet in charts/ (Kata 4).`

- [ ] Je sais où la source `warehouse` est définie (`charts/meta.yml` et `dbt_charts.yml`).

## Spécifier le tableau de bord (10 min)

En mode **Plan** :

```text
Je veux un tableau de bord "Today in Paris" dans charts/today.yml avec dbt-charts.
Propose la question à laquelle il répond, les graphiques et le mart lu par chacun. Pas de YAML pour l'instant.
```

Visez trois indicateurs (événements aujourd'hui, événements en cours, accessibles aujourd'hui), les tags les plus fréquents et l'agenda du jour.

> **À retenir** : un tableau de bord lit les marts avec `ref()`. Aucune règle métier ne vit dans une requête de graphique.

## Construire et vérifier (20 min)

Approuvez la spec, passez en mode **Agent**, puis exigez la preuve :

```text
Écris le tableau de bord. Valide avec uv run just charts-validate,
puis lance uv run just charts-render charts/today.yml et compare les chiffres avec les marts.
```

> **Résultat attendu** : `✓ charts/today.yml OK`. Sur l'échantillon et la solution de référence : 11 événements aujourd'hui, 15 en cours, 3 accessibles aujourd'hui (avant 22 h, heure de Paris).

> **Attention** : « valide » veut dire que la syntaxe et les références sont bonnes, pas que les chiffres le sont. Lisez les lignes du rendu.

## Regarder le résultat (5 min)

```bash
uv run just charts-serve
```

Ouvrez l'adresse affichée. La commande reste active : arrêtez-la avec `Ctrl+C`.

## En faire un skill (10 min)

Un **skill** est une procédure que l'agent charge seulement quand sa `description` correspond à la demande.

```bash
mkdir -p .github/skills/dbt-chart
cp course/templates/SKILL.md .github/skills/dbt-chart/
```

`name` doit être `dbt-chart`, comme le dossier. Soignez la `description` : l'agent décide à partir de cette seule ligne. Testez dans un **nouveau chat** avec `/dbt-chart`, puis avec une demande qui ne nomme pas le skill.

- [ ] Le skill s'est chargé quand j'ai demandé un graphique sans le nommer.

## Ouvrir la pull request (5 min)

```bash
uv run just charts-validate
uv run python course/checks/kata_check.py kata-4
git add src/transformation .github/skills
git commit -m "feat(viz): add the today board and a dbt-chart skill"
git push -u origin kata-4-<toi>
gh pr create --repo CAprogs/coding-dojo-devx --base kata-4
```

> **Si ça ne marche pas** : commitez, puis `git restore --source upstream/kata-5 -- src/transformation/dbt_paris_event_analyzer/charts .github/skills`.
