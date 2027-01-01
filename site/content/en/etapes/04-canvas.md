Kata 2 produced marts that pass their tests. Yet they show odd rows, because some rules were never stated. This workshop writes them down, **with** the agent, in a **canvas**: a document you both edit live.

> **If it doesn't work**: canvas is a recent feature of the GitHub Copilot app. Without it, run the workshop in VS Code: create `docs/business-rules.md` and write it with **Agent** mode. The deliverable is the same.

## Open the canvas (5 min)

In the GitHub Copilot app, open the cloned repository, then:

```text
/create-canvas A canvas to co-write the project business rules: a glossary (term, definition) and a rules table (id, rule, story, model), exportable to docs/business-rules.md
```

A canvas extension may be created in `.github/extensions/`. It is a workshop tool: it does not need to be in your pull request.

## Write the glossary (5 min)

Define, in one sentence each, the words the team could get wrong: **event**, **template** (`template_id`), **time slot**, **ongoing event** (a date range, no time slot), **current event**.

- [ ] Two people reading a definition understand the same thing.

## Find the rules in the data (10 min)

Ask the agent to investigate, without fixing anything:

```text
Compare dim_events and fct_today_events with data/sample/generate_sample.py.
Look at rows sample-007, 008, 010 to 013. What would surprise a visitor of the site?
```

Then decide, as the business. Number your rules `BR-1`, `BR-2`, and so on. At least:

- when do we show an **address**? and a **map pin**?
- when does an event **without time slots** happen today?
- when is an event **accessible**?

> **Remember**: a rule is good if you can write the test that fails when it is broken. "Addresses must be clean" is not a rule.

## Save the rules and the dictionary (10 min)

Export the canvas to `docs/business-rules.md`, with the story and model for each rule, and a table of the edge cases found in the sample. Then ask the agent to carry the definitions into the `description` fields of the `_<layer>__models.yml` files.

> **Expected result**: `docs/business-rules.md` holds the glossary, numbered rules and edge cases. Key columns have a description in the YAML files.

```bash
git add docs src/transformation
git commit -m "docs: write the business rules and data dictionary"
git push
```

The Kata 3 branch holds a reference version of this document: compare it with yours.
