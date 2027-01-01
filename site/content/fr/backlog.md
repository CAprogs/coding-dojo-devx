Les stories du product owner de **DataNova**. Chaque critère d'acceptation doit pouvoir être vérifié : c'est ce qui permet à l'agent de savoir s'il a fini.

Les textes entre guillemets et les valeurs des colonnes restent en anglais, comme le code.

## DN-1 · Valider le projet hors ligne en une commande

**En tant que** nouvel arrivant dans l'équipe, **je veux** une seule commande qui me dit que mon poste est prêt, **afin de** contribuer sans courir après l'installation.

- `uv run just preflight` se termine par `PREFLIGHT OK` sur un clone neuf.
- Ni Docker, ni identifiants, ni fichier `.env`.
- Tous les modèles sont construits et tous les tests dbt lancés sur l'échantillon hors ligne.

*Livrée dans le code de départ. Utilisée au [Setup](#/etape/1).*

## DN-2 · Une adresse complète, ou pas d'adresse

**En tant que** visiteur, **je veux** que l'adresse d'un événement soit complète ou absente, **afin de** ne jamais voir `" 75010"` ni un point sur la carte sans adresse.

Le 30/09/2026, 13 des 3 745 événements publiés avaient un code postal mais ni rue ni nom de lieu. L'échantillon reproduit le cas avec `sample-007`, et `sample-008` (un nom de lieu sans rue ni code postal).

- `full_address` vaut `<rue> <code postal>` seulement si les deux sont présents et non vides.
- Sinon `full_address`, `latitude` et `longitude` sont NULL.
- Un test unitaire dbt exprime la règle et échoue avant le correctif.

*[Kata 3](#/etape/5).*

## DN-3 · Les événements en cours ont lieu aujourd'hui

**En tant que** visiteur, **je veux** que les événements du jour incluent les expositions en cours, **afin de** voir ce qui se passe vraiment à Paris aujourd'hui.

Beaucoup d'expositions ont une période mais aucun créneau. Le 30/09/2026, l'application listait 18 événements du jour alors que 380 événements en cours manquaient (398 après correctif). L'échantillon : `sample-010` à `sample-012` ; `sample-013` commence plus tard.

- Un événement sans créneau a lieu aujourd'hui si la date du jour est entre son début et sa fin.
- Un événement sans créneau dont la période n'inclut pas aujourd'hui n'est pas listé.
- Les événements avec créneaux gardent leur comportement.
- Un test unitaire dbt exprime la règle et échoue avant le correctif.

*[Kata 3](#/etape/5).*

## DN-4 · Rendre « aujourd'hui » reproductible (bonus)

**En tant que** data engineer, **je veux** reconstruire les événements d'une date donnée, **afin de** reproduire un bug et tester la logique de dates.

- Les modèles qui utilisent `current_date` ou `current_localtimestamp()` lisent une variable dbt `run_date`, égale par défaut à la date du jour.
- Un test unitaire fixe la date avec `overrides: vars:`.

*Bonus, pour ceux qui finissent tôt.*

## DN-5 · Ne jamais transmettre du HTML tiers

**En tant que** product owner, **je veux** que les descriptions et les détails de tarif soient du texte simple, **afin que** le contenu publié par un tiers n'injecte ni balises ni liens dans nos écrans.

Ces champs sont rédigés par les organisateurs. C'est la même question de confiance que pour l'injection de prompt : une donnée extérieure reste une donnée.

- En staging, `description` et `price_detail` ne contiennent plus de balises et les entités sont décodées.
- La lisibilité (sauts de ligne) est conservée.
- La règle est notée BR-7 dans `docs/business-rules.md`.
- Un test unitaire dbt sur `stg_paris_events__events` l'exprime.

*[Kata 5](#/etape/8).*

## DN-6 · Les événements accessibles

**En tant que** visiteur en situation de handicap, **je veux** la liste des événements accessibles, **afin de** choisir une sortie qui me convient.

- Nouveau mart `fct_accessible_events` : une ligne par événement en cours qui déclare au moins un aménagement.
- Colonnes : `event_id`, `title`, `full_address`, `next_start_at`, `is_happening_today`, `accessibility_features`.
- `accessibility_features` énumère `reduced mobility`, `blind`, `deaf`, `sign language`, `mental`.
- Les événements du jour viennent en premier.

*[Kata 5](#/etape/8).*

## DN-7 · Les événements par arrondissement

**En tant que** product owner, **je veux** voir combien d'événements ont lieu par arrondissement, **afin de** repérer les quartiers peu couverts.

- Nouveau mart `agg_events_by_arrondissement` : `arrondissement`, `nb_events`, `nb_today`.
- `arrondissement` vaut `1` à `20`, `outside Paris` ou `unknown` (sans adresse). `75116` compte pour le `16`.
- Un tableau de bord `charts/arrondissements.yml` l'affiche et passe `uv run just charts-validate`.

*[Kata 5](#/etape/8).*
