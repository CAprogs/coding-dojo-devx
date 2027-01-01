# La racine

## `README.md`
La porte d'entrée du repo.

Présente le projet, l'installation et le lien vers ce site.

## `AGENTS.md`
Les instructions lues par l'agent à chaque demande. Créé au Kata 1.

Commandes exactes, définition de « fini », interdits. Court : chaque ligne coûte du contexte.

## `justfile`
Les commandes du projet.

Fixe les dossiers de dbt et de dbt-charts. `uv run just` liste les recettes. `dbt-run` et `final-workflow` travaillent sur les données réelles.

## `pyproject.toml`
Les dépendances et la configuration des outils.

dbt, DuckDB, dbt-charts, Ruff, mypy et Commitizen.

## `uv.lock`
Les versions exactes installées.

Ne jamais l'éditer à la main : modifier `pyproject.toml` puis lancer `uv lock`.

## `.pre-commit-config.yaml`
Les contrôles lancés au commit et au push.

SQLFluff corrige au commit, Commitizen exige des messages « Conventional Commits ».

# Les données

## `data/sample/generate_sample.py`
Fabrique l'échantillon hors ligne.

16 événements fictifs, avec des dates relatives à aujourd'hui et les cas limites (`sample-007` à `sample-014`).

## `src/ingestion/`
Télécharge les données réelles de Paris Open Data.

Inutile pendant le dojo : `just ingest` a besoin du réseau et alimente la cible `prod`.

## `warehouse/`
Les bases DuckDB construites.

`ci.duckdb` pour l'échantillon, `prod.duckdb` pour les données réelles. Jamais commitées.

# Le projet dbt

## `src/transformation/dbt_paris_event_analyzer/dbt_project.yml`
La configuration du projet dbt.

Schémas et matérialisation de chaque couche.

## `src/transformation/dbt_paris_event_analyzer/profiles/profiles.yml`
Les cibles de connexion.

`ci` (échantillon), `prod` (données réelles), `lint` (en mémoire).

## `src/transformation/dbt_paris_event_analyzer/models/raw/`
La donnée telle qu'elle arrive.

`raw_events` lit le fichier source sans rien changer. Déjà écrit.

## `src/transformation/dbt_paris_event_analyzer/models/staging/`
Nettoyage et typage. Construit au Kata 1.

Un modèle par entité : `stg_paris_events__events` et `stg_paris_events__occurrences`. Aucune règle métier.

## `src/transformation/dbt_paris_event_analyzer/models/intermediate/`
Les calculs intermédiaires. Construit au Kata 2.

`int_event_schedule` résume les créneaux de chaque événement.

## `src/transformation/dbt_paris_event_analyzer/models/marts/`
Les réponses métier. Construit au Kata 2.

`dim_events`, `fct_today_events`, `agg_events_by_tag`, et au Kata 5 les marts des stories DN-6 et DN-7.

## `src/transformation/dbt_paris_event_analyzer/macros/`
Les fonctions Jinja partagées.

Nom des schémas et chemin du fichier du jour.

## `src/transformation/dbt_paris_event_analyzer/dbt_charts.yml`
La configuration de dbt-charts.

Pointe les tableaux de bord vers l'entrepôt hors ligne.

## `src/transformation/dbt_paris_event_analyzer/charts/`
Les tableaux de bord en YAML. Rempli au Kata 4.

Chaque fichier déclare des requêtes sur les marts avec `ref()`, des graphiques et leur disposition.

# Le harness de l'agent

## `.github/instructions/dbt.instructions.md`
Conventions chargées seulement sur les modèles dbt. Créé au Kata 1.

Le champ `applyTo` limite quand elles entrent dans le contexte.

## `.github/prompts/new-model.prompt.md`
La demande réutilisable `/new-model`. Créé au Kata 2.

Spec, puis plan, puis code après accord.

## `.github/hooks/`
Les scripts exécutés autour des outils de l'agent. Créé au Kata 3.

`preToolUse` peut refuser une action, `postToolUse` ajoute du contexte. Un garde-fou, pas une frontière de sécurité.

## `.github/skills/dbt-chart/SKILL.md`
La procédure pour ajouter un graphique. Créé au Kata 4.

Chargée quand la description correspond à la demande.

## `.github/agents/reviewer.agent.md`
Un agent de revue en lecture seule. Créé au Labo.

Sa liste `tools` est sa vraie limite.

## `.github/workflows/ci.yml`
La preuve rejouée sur chaque pull request.

Qualité, build dbt, tableaux de bord et contrôles des katas.

## `.github/pull_request_template.md`
Le format des pull requests.

Ce qui a changé pour l'agent et les preuves : rouge d'abord, puis vert.

## `docs/business-rules.md`
Les règles métier testables. Créé à l'atelier Canvas.

Glossaire, règles `BR-n` et cas limites : ce que les données ne disent pas.

# Le matériel du dojo

## `course/templates/`
Les modèles de fichiers à copier.

Un point de départ pour `AGENTS.md`, instructions, prompt, skill, agent, hook et router.

## `course/checks/`
Les contrôles automatiques des katas.

`kata_check.py <branche>` vérifie les livrables, `acceptance/run.py` les stories.

## `course/fallbacks/`
Des solutions partielles pour débloquer.

À utiliser quand le temps manque, puis à relire.

## `course/examples/mcp.json`
La configuration MCP de la démo.

Serveur GitHub en lecture seule. Ne jamais commiter de jeton.

## `site/`
Ce site et les diapos.

`uv run just site` le sert en local.
