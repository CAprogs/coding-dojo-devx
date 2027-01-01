Last kata: two or three small stories run **side by side**, one per worktree. Your role changes: you no longer follow every action, you **specify**, then **review** and integrate.

```bash
git fetch upstream
git switch -c kata-5-<you> upstream/kata-5
```

## Choose and specify (5 min)

Take at least two stories from the [backlog](#/backlog): DN-5, DN-6, DN-7. For each one, write a five-line spec: question, model, columns, test, proof command. Your `/new-model` prompt is made for this.

- [ ] The chosen stories do not change the same files.

> **Tip**: ask for one YAML file per new model (`_fct_accessible_events.yml`), to avoid merge conflicts.

## Open one worktree per story (5 min)

Use **New Worktree** in the Agents window, or the command line:

```bash
git worktree add .worktrees/dn6 -b dn6-<you> kata-5-<you>
git worktree add .worktrees/dn7 -b dn7-<you> kata-5-<you>
```

In each worktree: `uv run just worktree-setup`. Each has its own warehouse, so sessions do not collide.

## Run the sessions in parallel (10 min)

One session per worktree, each with its spec and the proof requirement: "you are done when `uv run just dbt-build-ci` and `uv run just lint-sql` pass". Watch the approval requests, not every line.

> **Caution**: the overall speed is the speed of review. Do not open more sessions than you can review.

## Merge and prove (5 min)

Review each diff, commit in each worktree, then from your branch, one at a time:

```bash
git merge dn6-<you>
git merge dn7-<you>
uv run just dbt-build-ci
uv run python course/checks/kata_check.py kata-5
git push -u origin kata-5-<you>
gh pr create --repo CAprogs/coding-dojo-devx --base kata-5
git worktree remove .worktrees/dn6
git worktree remove .worktrees/dn7
```

> **Expected result**: the build passes after the merge (with all three stories, the reference shows `PASS=36`) and `kata_check` finds at least two delivered stories.

> **If it doesn't work**: the full solution is on the `kata-solution` branch.
