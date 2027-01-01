# Root

## `README.md`
The front door of the repository.

Presents the project, the installation and the link to this site.

## `AGENTS.md`
Instructions the agent reads on every request. Created in Kata 1.

Exact commands, definition of done, hard limits. Keep it short: every line costs context.

## `justfile`
The project commands.

Sets the dbt and dbt-charts directories. `uv run just` lists the recipes. `dbt-run` and `final-workflow` work on real data.

## `pyproject.toml`
Dependencies and tool settings.

dbt, DuckDB, dbt-charts, Ruff, mypy and Commitizen.

## `uv.lock`
The exact installed versions.

Never edit it by hand: change `pyproject.toml`, then run `uv lock`.

## `.pre-commit-config.yaml`
Checks run at commit and push time.

SQLFluff fixes at commit time, Commitizen requires Conventional Commits messages.

# Data

## `data/sample/generate_sample.py`
Builds the offline sample.

16 fictional events, with dates relative to today and the edge cases (`sample-007` to `sample-014`).

## `src/ingestion/`
Downloads the real Paris Open Data.

Not needed during the dojo: `just ingest` needs the network and feeds the `prod` target.

## `warehouse/`
The DuckDB databases built by dbt.

`ci.duckdb` for the sample, `prod.duckdb` for real data. Never committed.

# The dbt project

## `src/transformation/dbt_paris_event_analyzer/dbt_project.yml`
The dbt project settings.

Schema and materialisation of each layer.

## `src/transformation/dbt_paris_event_analyzer/profiles/profiles.yml`
The connection targets.

`ci` (sample), `prod` (real data), `lint` (in memory).

## `src/transformation/dbt_paris_event_analyzer/models/raw/`
The data as it arrives.

`raw_events` reads the source file unchanged. Already written.

## `src/transformation/dbt_paris_event_analyzer/models/staging/`
Cleaning and typing. Built in Kata 1.

One model per entity: `stg_paris_events__events` and `stg_paris_events__occurrences`. No business rules.

## `src/transformation/dbt_paris_event_analyzer/models/intermediate/`
Intermediate computations. Built in Kata 2.

`int_event_schedule` summarises the time slots of each event.

## `src/transformation/dbt_paris_event_analyzer/models/marts/`
The business answers. Built in Kata 2.

`dim_events`, `fct_today_events`, `agg_events_by_tag`, and in Kata 5 the marts of stories DN-6 and DN-7.

## `src/transformation/dbt_paris_event_analyzer/macros/`
Shared Jinja functions.

Schema names and path of today's file.

## `src/transformation/dbt_paris_event_analyzer/dbt_charts.yml`
The dbt-charts settings.

Points the boards at the offline warehouse.

## `src/transformation/dbt_paris_event_analyzer/charts/`
The boards, in YAML. Filled in Kata 4.

Each file declares queries on the marts with `ref()`, charts and their layout.

# The agent harness

## `.github/instructions/dbt.instructions.md`
Conventions loaded only on dbt models. Created in Kata 1.

The `applyTo` field limits when they enter the context.

## `.github/prompts/new-model.prompt.md`
The reusable `/new-model` request. Created in Kata 2.

Spec, then plan, then code once approved.

## `.github/hooks/`
Scripts run around the agent's tools. Created in Kata 3.

`preToolUse` can deny an action, `postToolUse` adds context. A guardrail, not a security boundary.

## `.github/skills/dbt-chart/SKILL.md`
The procedure to add a chart. Created in Kata 4.

Loaded when its description matches the request.

## `.github/agents/reviewer.agent.md`
A read-only review agent. Created in the lab.

Its `tools` list is its real limit.

## `.github/workflows/ci.yml`
The proof replayed on every pull request.

Quality, dbt build, boards and kata checks.

## `.github/pull_request_template.md`
The pull request format.

What changed for the agent and the evidence: red first, then green.

## `docs/business-rules.md`
The testable business rules. Created in the Canvas workshop.

Glossary, `BR-n` rules and edge cases: what the data does not say.

# Dojo material

## `course/templates/`
File templates to copy.

A starting point for `AGENTS.md`, instructions, prompt, skill, agent, hook and router.

## `course/checks/`
The automatic kata checks.

`kata_check.py <branch>` checks the deliverables, `acceptance/run.py` the stories.

## `course/fallbacks/`
Partial solutions to unblock.

Use them when time runs short, then read them.

## `course/examples/mcp.json`
The MCP setup of the demo.

Read-only GitHub server. Never commit a token.

## `site/`
This site and the slides.

`uv run just site` serves it locally.
