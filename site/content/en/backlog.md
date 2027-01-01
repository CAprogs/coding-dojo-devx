The stories of the **DataNova** product owner. Every acceptance criterion must be checkable: that is how the agent knows whether it is done.

## DN-1 · Validate the project offline in one command

**As** a new developer on the team, **I want** a single command that tells me my machine is ready, **so that** I can contribute without chasing setup issues.

- `uv run just preflight` ends with `PREFLIGHT OK` on a fresh clone.
- No Docker, no credentials, no `.env` file.
- Every model is built and every dbt test runs on the offline sample.

*Delivered in the starting code. Used in [Setup](#/etape/1).*

## DN-2 · A complete address, or no address

**As** a visitor, **I want** an event address to be complete or absent, **so that** I never see `" 75010"` or a map pin without an address.

On 2026-09-30, 13 of the 3,745 published events had a postal code but no street and no venue name. The sample reproduces it with `sample-007`, and `sample-008` (a venue name without street or postal code).

- `full_address` is `<street> <postal code>` only when both are present and not blank.
- Otherwise `full_address`, `latitude` and `longitude` are NULL.
- A dbt unit test states the rule and fails before the fix.

*[Kata 3](#/etape/5).*

## DN-3 · Ongoing events happen today

**As** a visitor, **I want** today's events to include ongoing exhibitions, **so that** I see what really happens in Paris today.

Many exhibitions have a date range but no time slot. On 2026-09-30 the app listed 18 events for the day while 380 ongoing ones were missing (398 after the fix). In the sample: `sample-010` to `sample-012`; `sample-013` starts later.

- An event without time slots happens today when today is between its start and end dates.
- An event without time slots whose range does not include today is not listed.
- Events with time slots keep their behaviour.
- A dbt unit test states the rule and fails before the fix.

*[Kata 3](#/etape/5).*

## DN-4 · Make "today" reproducible (bonus)

**As** a data engineer, **I want** to rebuild the events of a given date, **so that** I can reproduce a bug and test date logic.

- The models that use `current_date` or `current_localtimestamp()` read a `run_date` dbt variable, defaulting to the current date.
- A unit test sets the date with `overrides: vars:`.

*Bonus, for early finishers.*

## DN-5 · Never pass on third-party HTML

**As** the product owner, **I want** descriptions and price details to be plain text, **so that** content published by third parties cannot inject markup or links into our screens.

Event organisers write these fields. It is the same trust question as prompt injection: outside data stays data.

- In staging, `description` and `price_detail` hold no tags and entities are decoded.
- Readability (line breaks) is preserved.
- The rule is recorded as BR-7 in `docs/business-rules.md`.
- A dbt unit test on `stg_paris_events__events` states it.

*[Kata 5](#/etape/8).*

## DN-6 · Accessible events

**As** a visitor with a disability, **I want** the list of accessible events, **so that** I can pick an outing that suits me.

- New mart `fct_accessible_events`: one row per current event that declares at least one feature.
- Columns: `event_id`, `title`, `full_address`, `next_start_at`, `is_happening_today`, `accessibility_features`.
- `accessibility_features` lists `reduced mobility`, `blind`, `deaf`, `sign language`, `mental`.
- Today's events come first.

*[Kata 5](#/etape/8).*

## DN-7 · Events per arrondissement

**As** the product owner, **I want** to see how many events take place in each arrondissement, **so that** I can spot poorly covered districts.

- New mart `agg_events_by_arrondissement`: `arrondissement`, `nb_events`, `nb_today`.
- `arrondissement` is `1` to `20`, `outside Paris` or `unknown` (no address). `75116` counts for `16`.
- A board `charts/arrondissements.yml` shows it and passes `uv run just charts-validate`.

*[Kata 5](#/etape/8).*
