**Stories**: [DN-2](#/backlog) (never an incomplete address) and [DN-3](#/backlog) (ongoing events happen today). You turn the canvas rules into **unit tests**, then add **guardrails** that act on their own.

```bash
git fetch upstream
git switch -c kata-3-<you> upstream/kata-3
uv run just dbt-build-ci
```

## Write the tests and watch them fail (15 min)

New chat, **Agent** mode:

```text
Read docs/business-rules.md. Write dbt unit tests for the DN-2 and DN-3 rules on dim_events,
in models/marts/_marts__unit_tests.yml. Minimal rows, dates in 2000 or 2099.
Do not change any model. Run uv run just dbt-unit and show me the failures.
```

Review the tests before anything else: they are now the definition of the rule.

> **Expected result**: **red**. With one test per story, the output ends with `Done. PASS=0 WARN=0 ERROR=2 SKIP=0 NO-OP=0 REUSED=0 TOTAL=2`. Paste this output into the pull request.

> **Caution**: a test written after the fix, and never seen red, proves nothing. It may well test nothing.

## Fix until green (10 min)

```text
Fix dim_events so that the tests pass, without changing the tests.
Then run uv run just dbt-build-ci and uv run just lint-sql.
```

Then check with the product owner's acceptance tests, which the agent did not write:

```bash
uv run python course/checks/acceptance/run.py kata-3
```

> **Expected result**: `dbt-unit` shows `PASS=2`, the full build passes (reference: `PASS=25`) and so do the acceptance tests.

> **If it doesn't work**: reference tests are in `course/fallbacks/kata-3/`.

## Add a guard hook (15 min)

A hook is a script the harness runs before or after an agent action. It does not depend on the model's good will.

**1. The script first.** Ask the agent:

```text
Write .github/hooks/guard.py, a preToolUse hook using the standard library only. It reads a JSON event on stdin
(toolName and toolArgs, or tool_name and tool_input; toolArgs may be a JSON string).
For a dbt, dct or just command targeting prod, or an edit of uv.lock,
it prints {"permissionDecision": "deny", "permissionDecisionReason": "..."}; otherwise {}.
```

**2. Test it by hand**, in your terminal:

```bash
echo '{"toolName":"run_in_terminal","toolArgs":"{\"command\":\"uv run dbt run --target prod\"}"}' | uv run python .github/hooks/guard.py
```

**3. Only then declare it**:

```bash
cp course/templates/guardrails.json .github/hooks/
```

The template also declares a `postToolUse` script, `dbt_parse.py`, which hands `dbt parse` errors back to the agent. Write it if you have time, otherwise remove that block.

> **Caution**: a `preToolUse` hook that crashes **denies every action**. If the agent can no longer do anything, remove `guardrails.json`, fix the script, then put it back.

**4. Check it for real**, safely: ask the agent to run `echo dbt run --target prod`. The command only prints text, and the hook must refuse it.

> **If it doesn't work**: hooks are in preview and an organisation may disable them. `uv run python course/checks/kata_check.py kata-3` replays the hook with simulated events: that is your proof.

> **Remember**: this hook reads text, it can be bypassed. It is a guardrail, not a security boundary.

## Route the models (10 min)

Not everything needs the most expensive model. A **model router** picks according to the task.

```bash
mkdir -p ~/.agents/model-routers
cp course/templates/dojo.model-router.yaml ~/.agents/model-routers/
```

On Windows, the folder is `%USERPROFILE%\.agents\model-routers\`. Enable the `chat.copilot.modelRouter.enabled` setting, then pick **Dojo router** in the model picker. Ask a design question, then ask for a rename, and look at which model answered.

- [ ] I saw two different models answer, or I know why not.

> **If it doesn't work**: the router is in preview. Pick the model by hand, or **Auto**.

Finish with the pull request:

```bash
uv run python course/checks/kata_check.py kata-3
git add src/transformation .github/hooks docs
git commit -m "fix(dbt): complete addresses and ongoing events, guard the prod target"
git push -u origin kata-3-<you>
gh pr create --repo CAprogs/coding-dojo-devx --base kata-3
```
