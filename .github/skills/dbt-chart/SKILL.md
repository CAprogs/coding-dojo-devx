---
name: dbt-chart
description: "Add or change a dbt-charts board in this repository: query the marts with ref(), bind columns to charts, then check with `just charts-validate` and a text render. Use for any request for a dashboard, chart, KPI or board."
---

# A board, checked before it is shown

Boards live in `src/transformation/dbt_paris_event_analyzer/charts/`, one YAML file per board.

## Steps

1. Read the grammar once per session: `uv run dct skills chart`.
2. **Specify first**: the question the board answers, its charts, and the mart each one reads.
   Stop for review before writing the YAML.
3. Query **marts only**, always with `{{ ref('<model>') }}`. SQL computes: one row per mark,
   aggregated, ordered and limited. YAML only binds columns to marks.
4. Validate: `uv run just charts-validate`.
5. Check the numbers, not only the syntax: `uv run just charts-render charts/<board>.yml`
   prints every query's rows. Compare the values with the marts.
6. Report: the question, the charts, the validation output and any warning left.

## Template

```yaml
title: <Question the board answers>
queries:
  <name>:
    sql: |
      SELECT <dimension>, count(*) AS <measure>
      FROM {{ ref('<mart>') }}
      GROUP BY <dimension>
      ORDER BY <measure> DESC
      LIMIT 10
charts:
  <chart_name>:
    type: bar
    query: <name>
    title: <What It Shows>
    x: <dimension>
    y: <measure>
rows:
  - <chart_name>
```

## Pitfalls in this project

- `source: warehouse` is set in `charts/meta.yml`; do not repeat it.
- The warehouse must exist: `uv run just dbt-build-ci` before rendering.
- A business rule belongs in a dbt model with a unit test, never in a board query.
