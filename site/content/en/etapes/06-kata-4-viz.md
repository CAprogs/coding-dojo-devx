**Story**: the product owner wants a "Today in Paris" dashboard. You build it with **dbt-charts** (`dct`): a versioned YAML file, checked from the command line, so checkable by an agent. Then you turn it into a **skill**.

```bash
git fetch upstream
git switch -c kata-4-<you> upstream/kata-4
uv run just dbt-build-ci
```

## Discover dbt-charts (10 min)

A board has three blocks: `queries` (SQL computes), `charts` (bind columns), `rows` (layout).

```bash
uv run dct skills chart
uv run just charts-validate
```

> **Expected result**: `charts-validate` answers `No board yet in charts/ (Kata 4).`

- [ ] I know where the `warehouse` source is defined (`charts/meta.yml` and `dbt_charts.yml`).

## Specify the board (10 min)

In **Plan** mode:

```text
I want a "Today in Paris" dashboard in charts/today.yml with dbt-charts.
Propose the question it answers, its charts and the mart each one reads. No YAML yet.
```

Aim for three indicators (events today, current events, accessible today), the most frequent tags and today's agenda.

> **Remember**: a board reads marts with `ref()`. No business rule lives in a chart query.

## Build and check (20 min)

Approve the spec, switch to **Agent** mode, then demand proof:

```text
Write the board. Validate with uv run just charts-validate,
then run uv run just charts-render charts/today.yml and compare the numbers with the marts.
```

> **Expected result**: `✓ charts/today.yml OK`. On the sample with the reference solution: 11 events today, 15 current, 3 accessible today (before 10 pm, Paris time).

> **Caution**: "valid" means the syntax and references are right, not that the numbers are. Read the rendered rows.

## Look at the result (5 min)

```bash
uv run just charts-serve
```

Open the address it prints. The command keeps running: stop it with `Ctrl+C`.

## Turn it into a skill (10 min)

A **skill** is a procedure the agent loads only when its `description` matches the request.

```bash
mkdir -p .github/skills/dbt-chart
cp course/templates/SKILL.md .github/skills/dbt-chart/
```

`name` must be `dbt-chart`, like the folder. Work on the `description`: the agent decides from that line alone. Test it in a **new chat** with `/dbt-chart`, then with a request that does not name the skill.

- [ ] The skill loaded when I asked for a chart without naming it.

## Open the pull request (5 min)

```bash
uv run just charts-validate
uv run python course/checks/kata_check.py kata-4
git add src/transformation .github/skills
git commit -m "feat(viz): add the today board and a dbt-chart skill"
git push -u origin kata-4-<you>
gh pr create --repo CAprogs/coding-dojo-devx --base kata-4
```

> **If it doesn't work**: commit, then `git restore --source upstream/kata-5 -- src/transformation/dbt_paris_event_analyzer/charts .github/skills`.
