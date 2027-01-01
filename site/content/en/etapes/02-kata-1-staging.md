**Story**: the data team wants clean, typed tables before any business computation. You build the `staging` layer with Copilot in **Agent** mode, after giving it the project context.

Pair roles: one person drives Copilot, the other reviews every proposal. Swap halfway.

## Look at the data (10 min)

Stay on your `kata-1-<you>` branch. In **Ask** mode:

```text
Read models/raw and data/sample/generate_sample.py. Describe one row of raw_events: which columns are badly typed, badly named or composite?
```

To see the columns yourself:

```bash
uv run python -c "import duckdb; con = duckdb.connect('warehouse/ci.duckdb', read_only=True); con.load_extension('spatial'); con.sql('DESCRIBE raw.raw_events').show(max_rows=60)"
```

- [ ] I spotted the two identifier columns, `id` and `event_id`.
- [ ] I saw that `occurrences` holds `<start>_<end>` time slots separated by `;`.

## Write AGENTS.md (10 min)

`AGENTS.md` is read at the start of every request. It must be **short** and hold only what the agent cannot guess.

```bash
cp course/templates/AGENTS.md AGENTS.md
```

Fill in the four sections. Check the commands with `uv run just --list`.

> **Tip**: write rules that can be verified. "Run `uv run just dbt-build-ci`" beats "test your code well".

> **Caution**: do not copy the README, and stay under 120 lines. Every line costs context on every request.

## Add scoped instructions (5 min)

dbt conventions matter to the agent only when it touches the models.

```bash
mkdir -p .github/instructions
cp course/templates/dbt.instructions.md .github/instructions/
```

Complete the file: SQL style (the one in `.sqlfluff`), role of each layer, where documentation and tests live. The `applyTo: "src/transformation/**"` header limits loading to those files.

## Build the events model (20 min)

New chat, **Agent** mode:

```text
Create models/staging/stg_paris_events__events.sql from ref('raw_events').
One row per event, columns renamed, typed and cleaned, no business rule.
Follow this column contract: <paste the table below>.
Document the model in models/staging/_staging__models.yml with unique and not_null tests on event_id,
then run uv run just dbt-build-ci.
```

| Expected column | Source and rule |
|---|---|
| `event_id` | source `id` |
| `template_id` | source `event_id` |
| `url`, `title`, `lead_text`, `description`, `audience` | unchanged |
| `tags` | `qfap_tags` in lower case |
| `price_type`, `price_detail` | `price_detail` is NULL when the HTML is empty (`<p></p>`) |
| `date_start`, `date_end`, `date_description` | unchanged |
| `address_name`, `address_street`, `address_zipcode` | unchanged |
| `longitude`, `latitude` | extracted from `lat_lon` |
| `is_pmr_accessible`, `is_blind_accessible`, `is_deaf_accessible` | `pmr`, `blind`, `deaf` as boolean, NULL gives false |
| `has_sign_language`, `is_mental_accessible` | `sign_language`, `mental` as boolean, NULL gives false |
| `cover_url`, `contact_url`, `updated_at`, `rank` | unchanged |
| `booking_url` | `access_link` |

Open the **references** of the answer and check that `AGENTS.md` and the dbt instructions are listed.

> **Expected result**: the model holds 16 rows on the sample, and `event_id` passes `unique` and `not_null`.

## Split the time slots (10 min)

Ask the agent for the second model, `stg_paris_events__occurrences`: one row per time slot, with `event_id`, `starts_at` and `ends_at`.

Give it the rule that no data reveals: **the source time offsets are one hour off the schedule shown on paris.fr**. Convert each bound with `timezone('Europe/London', bound::TIMESTAMPTZ)`.

Tests to declare: `not_null` and `relationships` to the events model on `event_id`, `not_null` on `starts_at`.

> **Expected result**: 15 time slots. Events `sample-010` to `sample-013` have none. `uv run just dbt-build-ci` ends with `Done. PASS=10 WARN=0 ERROR=0 SKIP=0 NO-OP=0 REUSED=0 TOTAL=10`.

> **Remember**: business knowledge that the data does not show has to be written somewhere. Add this one as a comment in the model or in the dbt instructions.

## Check and open the pull request (10 min)

```bash
uv run just lint-sql
uv run just dbt-build-ci
uv run python course/checks/kata_check.py kata-1
git add AGENTS.md .github/instructions src/transformation
git commit -m "feat(dbt): add the staging layer and agent instructions"
git push -u origin kata-1-<you>
gh pr create --repo CAprogs/coding-dojo-devx --base kata-1
```

Fill in the pull request template: model used, number of requests, context percentage.

> **If it doesn't work**: the `sqlfluff-fix` hook may rewrite a file and stop the commit; run `git add` and `git commit` again. If a model resists, fetch the solution after committing your work: `git restore --source upstream/kata-2 -- src/transformation`.
