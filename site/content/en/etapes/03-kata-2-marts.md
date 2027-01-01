**Story**: the product owner wants to answer "what is happening in Paris today?". You build the `intermediate` and `marts` layers with **PDD**: specification, approved plan, then code.

Start from the kata branch, which holds the Kata 1 solution:

```bash
git fetch upstream
git switch -c kata-2-<you> upstream/kata-2
uv run just dbt-build-ci
```

## Specify before coding (15 min)

In a new chat, pick **Plan** mode and describe the need, without asking for SQL:

```text
I want the marts of this project. Write the specification first, without any SQL.
- int_event_schedule: a summary of the time slots per event
- dim_events: one current or upcoming event per row, ready for the app
- fct_today_events: the events happening today
- agg_events_by_tag: the number of current events per tag
For each model: the business question, the grain, the key, the columns and their origin, the filters, the tests and the edge cases.
Ask me your questions before proposing the plan.
```

Columns the spec must include, because the rest of the dojo uses them:

| Model | Columns |
|---|---|
| `int_event_schedule` | `event_id`, `nb_occurrences`, `nb_next_occurrences`, `next_start_at`, `has_occurrence_today` |
| `dim_events` | `event_id`, `template_id`, `title`, `lead_text`, `description`, `url`, `audience`, `price_type`, `price_detail`, `tags`, `date_start`, `date_end`, `full_address`, `latitude`, `longitude`, `is_accessible`, `nb_next_occurrences`, `next_start_at`, `is_happening_today`, `cover_url`, `booking_url`, `rank` |
| `fct_today_events` | `event_id`, `title`, `lead_text`, `audience`, `price_type`, `price_detail`, `tags`, `url`, `full_address`, `latitude`, `longitude`, `is_accessible`, `next_start_at`, `date_end`, `rank` |
| `agg_events_by_tag` | `tag`, `nb_events` |

The product rules at this stage:

- an event that has **ended** no longer appears;
- `full_address` joins the street and the postal code;
- `is_accessible` is true when at least one accessibility feature is declared;
- `is_happening_today` is true when an upcoming time slot starts today.

## Review and approve the plan (10 min)

Read the plan together. Look for what is missing rather than what is written.

- [ ] Each model has a grain and a key.
- [ ] Rules live in the right layer, and nowhere twice.
- [ ] The plan says which command proves the work is done.

Correct the plan in the chat before accepting it. Keep a copy of the spec: the Canvas workshop uses it.

> **Remember**: fixing a plan costs one sentence. Fixing four generated models costs a full review.

## Implement the approved plan (20 min)

Switch to **Agent** mode and ask it to implement the plan, model by model, with their documentation in `_intermediate__models.yml` and `_marts__models.yml`.

> **Expected result**: `uv run just dbt-build-ci` passes (the reference solution shows `PASS=23`, your total depends on your tests). On the sample, `dim_events` has 15 rows: only last year's gala, `sample-014`, is left out.

Check the numbers, not only the colour of the tests:

```bash
uv run python -c "import duckdb; duckdb.connect('warehouse/ci.duckdb', read_only=True).sql('SELECT title, full_address, latitude FROM marts.fct_today_events').show()"
```

Write down the rows that surprise you. The next workshop starts from them.

## Turn the method into a prompt file (10 min)

```bash
mkdir -p .github/prompts
cp course/templates/new-model.prompt.md .github/prompts/
```

Write into this file what you just did: what to read, what to specify, when to stop, what to run. Test it in a new chat by typing `/new-model`, without going as far as the code.

> **Tip**: the line "write no SQL until I answer *go*" is what turns the prompt into a PDD workflow.

## Check and open the pull request (5 min)

```bash
uv run just lint-sql
uv run just dbt-build-ci
uv run python course/checks/kata_check.py kata-2
git add .github/prompts src/transformation
git commit -m "feat(dbt): add intermediate and marts models"
git push -u origin kata-2-<you>
gh pr create --repo CAprogs/coding-dojo-devx --base kata-2
```

> **If it doesn't work**: commit your work, then fetch the reference models with `git restore --source upstream/kata-3 -- src/transformation .github/prompts`.
