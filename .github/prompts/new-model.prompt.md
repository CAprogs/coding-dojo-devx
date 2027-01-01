---
name: new-model
description: "Specify a dbt model before writing it: grain, columns, sources, tests."
argument-hint: "model name and the question it answers"
---

You add one dbt model to this project. Work in prompt-driven development: specification first, code second.

1. Read the existing models in the layer below and the `_<layer>__models.yml` files.
2. Write the specification and stop for my review. It contains:
   - the business question, in one sentence;
   - the grain (one row per what) and the key;
   - each column, its type and where it comes from;
   - the filters and business rules, each one testable;
   - the data tests and the edge cases (NULL, blank, past, future).
3. Do not write any SQL until I answer "go".
4. Then write the model and its documentation, run `uv run just dbt-build-ci` and `uv run just lint-sql`,
   and report which rules of the specification are covered by a test.
