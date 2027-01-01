**Story** : la responsable produit veut répondre à « que se passe-t-il à Paris aujourd'hui ? ». Tu construis les couches `intermediate` et `marts` en **PDD** : spécification, plan approuvé, puis code.

Pars de la branche du kata, qui contient la solution du Kata 1 :

```bash
git fetch upstream
git switch -c kata-2-<toi> upstream/kata-2
uv run just dbt-build-ci
```

## Spécifier avant de coder (15 min)

Dans un nouveau chat, choisis le mode **Plan** et décris le besoin, sans demander de SQL :

```text
Je veux les marts de ce projet. Rédige d'abord la spécification, sans écrire de SQL.
- int_event_schedule : un résumé des créneaux par événement
- dim_events : un événement en cours ou à venir par ligne, prêt pour l'application
- fct_today_events : les événements qui ont lieu aujourd'hui
- agg_events_by_tag : le nombre d'événements en cours par tag
Pour chaque modèle : la question métier, le grain, la clé, les colonnes et leur origine, les filtres, les tests et les cas limites.
Pose-moi tes questions avant de proposer le plan.
```

Colonnes que la spec doit contenir, car la suite du dojo les utilise :

| Modèle | Colonnes |
|---|---|
| `int_event_schedule` | `event_id`, `nb_occurrences`, `nb_next_occurrences`, `next_start_at`, `has_occurrence_today` |
| `dim_events` | `event_id`, `template_id`, `title`, `lead_text`, `description`, `url`, `audience`, `price_type`, `price_detail`, `tags`, `date_start`, `date_end`, `full_address`, `latitude`, `longitude`, `is_accessible`, `nb_next_occurrences`, `next_start_at`, `is_happening_today`, `cover_url`, `booking_url`, `rank` |
| `fct_today_events` | `event_id`, `title`, `lead_text`, `audience`, `price_type`, `price_detail`, `tags`, `url`, `full_address`, `latitude`, `longitude`, `is_accessible`, `next_start_at`, `date_end`, `rank` |
| `agg_events_by_tag` | `tag`, `nb_events` |

Les règles du produit à ce stade :

- un événement **terminé** n'apparaît plus ;
- `full_address` réunit la rue et le code postal ;
- `is_accessible` est vrai si au moins une accessibilité est déclarée ;
- `is_happening_today` est vrai si un créneau à venir démarre aujourd'hui.

## Relire et approuver le plan (10 min)

Relis le plan à deux. Cherche ce qui manque plutôt que ce qui est écrit.

- [ ] Chaque modèle a un grain et une clé.
- [ ] Les règles vivent dans la bonne couche, et nulle part deux fois.
- [ ] Le plan dit quelle commande prouve que c'est fini.

Corrige le plan dans le chat avant d'accepter. Garde une copie de la spec : l'atelier Canvas s'en servira.

> **À retenir** : corriger un plan coûte une phrase. Corriger quatre modèles générés coûte une relecture complète.

## Implémenter le plan approuvé (20 min)

Passe en mode **Agent** et demande d'implémenter le plan, modèle par modèle, avec leur documentation dans `_intermediate__models.yml` et `_marts__models.yml`.

> **Résultat attendu** : `uv run just dbt-build-ci` passe (la solution de référence affiche `PASS=23`, ton total dépend de tes tests). Sur l'échantillon, `dim_events` a 15 lignes : seul le gala de l'an passé, `sample-014`, est écarté.

Vérifie les chiffres, pas seulement la couleur des tests :

```bash
uv run python -c "import duckdb; duckdb.connect('warehouse/ci.duckdb', read_only=True).sql('SELECT title, full_address, latitude FROM marts.fct_today_events').show()"
```

Note les lignes qui te surprennent. Elles sont le point de départ de l'atelier suivant.

## Faire de la méthode un prompt file (10 min)

```bash
mkdir -p .github/prompts
cp course/templates/new-model.prompt.md .github/prompts/
```

Écris dans ce fichier ce que tu viens de faire : quoi lire, quoi spécifier, quand s'arrêter, quoi lancer. Teste-le dans un nouveau chat en tapant `/new-model`, sans aller jusqu'au code.

> **Astuce** : la ligne « n'écris aucun SQL avant que je réponde *go* » est celle qui fait du prompt une démarche PDD.

## Vérifier et ouvrir la pull request (5 min)

```bash
uv run just lint-sql
uv run just dbt-build-ci
uv run python course/checks/kata_check.py kata-2
git add .github/prompts src/transformation
git commit -m "feat(dbt): add intermediate and marts models"
git push -u origin kata-2-<toi>
gh pr create --repo CAprogs/coding-dojo-devx --base kata-2
```

> **Si ça ne marche pas** : commite ton travail, puis récupère les modèles de référence avec `git restore --source upstream/kata-3 -- src/transformation .github/prompts`.
