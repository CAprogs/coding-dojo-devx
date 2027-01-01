**Story** : l'équipe data veut des tables propres et typées avant tout calcul métier. Tu construis la couche `staging` avec Copilot en mode **Agent**, après lui avoir donné le contexte du projet.

Rôles en binôme : une personne pilote Copilot, l'autre relit chaque proposition. Échangez à mi-parcours.

## Regarder les données (10 min)

Reste sur ta branche `kata-1-<toi>`. En mode **Ask** :

```text
Lis models/raw et data/sample/generate_sample.py. Décris une ligne de raw_events : quelles colonnes sont mal typées, mal nommées ou composites ?
```

Pour voir les colonnes toi-même :

```bash
uv run python -c "import duckdb; con = duckdb.connect('warehouse/ci.duckdb', read_only=True); con.load_extension('spatial'); con.sql('DESCRIBE raw.raw_events').show(max_rows=60)"
```

- [ ] J'ai repéré les deux colonnes d'identifiant, `id` et `event_id`.
- [ ] J'ai vu qu'`occurrences` contient des créneaux `<début>_<fin>` séparés par `;`.

## Écrire AGENTS.md (10 min)

`AGENTS.md` est lu au début de chaque demande. Il doit être **court** et ne contenir que ce que l'agent ne peut pas deviner.

```bash
cp course/templates/AGENTS.md AGENTS.md
```

Remplis les quatre rubriques. Vérifie les commandes avec `uv run just --list`.

> **Astuce** : écris des règles vérifiables. « Lance `uv run just dbt-build-ci` » vaut mieux que « teste bien ton code ».

> **Attention** : ne recopie pas le README, et ne dépasse pas 120 lignes. Chaque ligne coûte du contexte à chaque demande.

## Ajouter des instructions scopées (5 min)

Les conventions dbt n'intéressent l'agent que lorsqu'il touche aux modèles.

```bash
mkdir -p .github/instructions
cp course/templates/dbt.instructions.md .github/instructions/
```

Complète le fichier : style SQL (celui de `.sqlfluff`), rôle de chaque couche, où vivent la documentation et les tests. L'en-tête `applyTo: "src/transformation/**"` limite le chargement à ces fichiers.

## Construire le modèle des événements (20 min)

Nouveau chat, mode **Agent** :

```text
Crée models/staging/stg_paris_events__events.sql à partir de ref('raw_events').
Une ligne par événement, colonnes renommées, typées et nettoyées, sans règle métier.
Suis ce contrat de colonnes : <colle le tableau ci-dessous>.
Documente le modèle dans models/staging/_staging__models.yml avec les tests unique et not_null sur event_id,
puis lance uv run just dbt-build-ci.
```

| Colonne attendue | Source et règle |
|---|---|
| `event_id` | `id` de la source |
| `template_id` | `event_id` de la source |
| `url`, `title`, `lead_text`, `description`, `audience` | inchangées |
| `tags` | `qfap_tags` en minuscules |
| `price_type`, `price_detail` | `price_detail` vaut NULL quand le HTML est vide (`<p></p>`) |
| `date_start`, `date_end`, `date_description` | inchangées |
| `address_name`, `address_street`, `address_zipcode` | inchangées |
| `longitude`, `latitude` | extraites de `lat_lon` |
| `is_pmr_accessible`, `is_blind_accessible`, `is_deaf_accessible` | `pmr`, `blind`, `deaf` en booléen, NULL donne faux |
| `has_sign_language`, `is_mental_accessible` | `sign_language`, `mental` en booléen, NULL donne faux |
| `cover_url`, `contact_url`, `updated_at`, `rank` | inchangées |
| `booking_url` | `access_link` |

Ouvre les **références** de la réponse et vérifie qu'`AGENTS.md` et les instructions dbt y figurent.

> **Résultat attendu** : le modèle contient 16 lignes sur l'échantillon, et `event_id` passe `unique` et `not_null`.

## Découper les créneaux (10 min)

Demande à l'agent le second modèle, `stg_paris_events__occurrences` : une ligne par créneau, avec `event_id`, `starts_at` et `ends_at`.

Donne-lui la règle qu'aucune donnée ne révèle : **les décalages horaires de la source ont une heure d'écart avec les horaires affichés sur paris.fr**. Convertis chaque borne avec `timezone('Europe/London', borne::TIMESTAMPTZ)`.

Tests à déclarer : `event_id` en `not_null` et `relationships` vers le modèle des événements, `starts_at` en `not_null`.

> **Résultat attendu** : 15 créneaux. Les événements `sample-010` à `sample-013` n'en ont aucun. `uv run just dbt-build-ci` se termine par `Done. PASS=10 WARN=0 ERROR=0 SKIP=0 NO-OP=0 REUSED=0 TOTAL=10`.

> **À retenir** : une connaissance métier absente des données doit être écrite quelque part. Ajoute celle-ci en commentaire dans le modèle ou dans les instructions dbt.

## Vérifier et ouvrir la pull request (10 min)

```bash
uv run just lint-sql
uv run just dbt-build-ci
uv run python course/checks/kata_check.py kata-1
git add AGENTS.md .github/instructions src/transformation
git commit -m "feat(dbt): add the staging layer and agent instructions"
git push -u origin kata-1-<toi>
gh pr create --repo CAprogs/coding-dojo-devx --base kata-1
```

Remplis le modèle de pull request : modèle utilisé, nombre de demandes, pourcentage de contexte.

> **Si ça ne marche pas** : le hook `sqlfluff-fix` peut réécrire un fichier et interrompre le commit ; refais `git add` puis `git commit`. Si un modèle résiste, récupère la solution après avoir commité ton travail : `git restore --source upstream/kata-2 -- src/transformation`.
