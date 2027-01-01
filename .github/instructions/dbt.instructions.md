---
applyTo: "src/transformation/**"
description: "Conventions for dbt models and dbt tests in this project"
---

# dbt conventions

- dbt Core 1.x with the dbt-duckdb adapter. Do not use dbt v2 (Fusion) syntax or features.
- SQL style is enforced by SQLFluff (`.sqlfluff`): UPPERCASE keywords and types, lowercase identifiers
  and functions, trailing commas, `::` casts, `!=` for inequality, lines up to 230 characters.
- Layers: `staging` renames, types and cleans one source (`stg_<source>__<entity>`); `intermediate` prepares
  joins and aggregates (`int_<entity>`); `marts` answers business questions (`dim_`, `fct_`, `agg_`).
- A model reads only with `ref()`, never a file path. Only `models/raw` reads files.
- Each layer documents its models in `models/<layer>/_<layer>__models.yml`.
- Unit tests live in `models/<layer>/_<layer>__unit_tests.yml` under a `unit_tests:` key.
  Use `format: dict` rows with only the columns the test needs; dbt fills the others with NULL.
- Avoid depending on the current date in unit tests: use dates far in the past (2000) or future (2099).
- Validate with `uv run just dbt-unit`, then `uv run just dbt-build-ci` and `uv run just lint-sql`.
