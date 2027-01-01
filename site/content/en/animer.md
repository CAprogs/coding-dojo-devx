The dojo can be followed **on your own** with this site. This page is for whoever runs it in a room: same steps and same quizzes, with shared timing and slides.

- Slides: [session 1](deck/seance-1.html) and [session 2](deck/seance-2.html). Arrows to move, `F` full screen, `S` presenter view, `T` timer, `O` overview, `L` switches language.
- To project this site without the name prompt, add `?projection=1` before the `#` of the address.

## Agenda of the two sessions

| Session 1 | Start | Length | Session 2 | Start | Length |
|---|---|---|---|---|---|
| Icebreaker | 0:00 | 15 min | Prompt warm-up | 0:00 | 10 min |
| Introduction | 0:15 | 30 min | Kata 3 | 0:10 | 50 min |
| Setup | 0:45 | 25 min | Kata 4 | 1:00 | 60 min |
| Kata 1 | 1:10 | 65 min | Break | 2:00 | 15 min |
| Break | 2:15 | 15 min | Agents window lab | 2:15 | 50 min |
| Kata 2 | 2:30 | 60 min | Kata 5 | 3:05 | 25 min |
| Canvas workshop | 3:30 | 30 min | Retrospective | 3:30 | 30 min |

## Accounts and cohort progress

1. In **Display → Facilitator mode**, enter the facilitator code. "Facilitate", the slides and the board actions appear.
2. In [Cohort progress](#/suivi), create a cohort, then **copy the invitation link** and share it.
3. Everyone creates an account with a nickname (no full name) and a password used nowhere else.
4. From the same board: reset a progress, set a new password for a forgotten one, delete an account, or delete the cohort after the training.

Leave facilitator mode on a shared machine. Change the code in the Supabase SQL editor with `select private.set_facilitator_code('…');` (at least 12 characters): connected facilitators are then signed out.

## Ten days before

Copilot and VS Code change every month.

- [ ] Check the setting and feature names used in the steps, especially previews: [hooks](https://code.visualstudio.com/docs/copilot/customization/hooks), [agent skills](https://code.visualstudio.com/docs/copilot/customization/agent-skills), model router, Agents window, canvas.
- [ ] If tool names changed, update `READ_ONLY_TOOLS` in `course/checks/kata_check.py` and `course/templates/reviewer.agent.md`.
- [ ] Ask the Copilot administrator: Agent mode enabled, credit budget per person and its alert, "MCP servers in Copilot" policy for your seat.
- [ ] Check that branches `kata-1` to `kata-5` and `kata-solution` are pushed to GitHub.
- [ ] Check that the Supabase project is not paused (free plan: paused after a week without activity).

## The week before

- [ ] Send the link to this site and ask people to do [Setup](#/etape/1) before the session.
- [ ] Form pairs that mix experience levels.

## The day before

- [ ] Collect the `PREFLIGHT OK` screenshots and deal with failing machines.
- [ ] Run the five katas on your machine, and measure the requests and credits used.
- [ ] Rehearse the MCP demo and **record it**: that is the fallback.
- [ ] Open the slides and the presenter view on the room screen.

## Icebreaker: the Vibe Coding Scale (15 min)

1. Show the six levels of the [introduction](#/etape/0): autocomplete, chat, accompanied agent, vibe coding, spec first, orchestration (3 min).
2. Everyone places themselves on the level of their last week of work, standing or by vote (2 min).
3. In twos with different levels: "What would move you one step up, or down?" (5 min).
4. Debrief: write on the board what is missing to trust the agent. Come back to it in the retrospective (5 min).

No level is "the right one": it depends on the cost of a mistake.

## Warm-up: the best prompts (10 min)

1. Each pair finds its most effective prompt of session 1 (2 min).
2. They share it in a common document with the result it gave (3 min).
3. The group draws what they have in common: context given, proof required, scope (5 min).

## During the session

- Have people read each command before approving it, from the start.
- Walk around and unblock, without reviewing code during the katas.
- Branch `kata-N` holds the solution of the previous kata: nobody stays stuck.
- Swap the keyboard at each kata.

## MCP demo (during the lab)

1. Create a fine-grained GitHub token limited to this repository, read access on *Contents* and *Pull requests*.
2. Copy `course/examples/mcp.json` to `.vscode/mcp.json` on your machine only. Git ignores the file.
3. Show the tools it exposes: all read-only.
4. In Agent mode: ask for the open pull requests and those with failing checks.
5. Ask it to comment on one: it cannot.
6. Point out that the titles and descriptions it read were written by others: they are untrusted data.

The server address may differ with your Copilot licence (dedicated domain for Business or Enterprise plans). Documentation: [GitHub MCP server](https://github.com/github/github-mcp-server/blob/main/docs/remote-server.md).

## When running late

Session 1, in order:

1. Canvas workshop down to 15 minutes: only the DN-2 and DN-3 rules, in Markdown.
2. Kata 2: stop after `dim_events` and `fct_today_events`, branch `kata-3` provides the rest.

Session 2, in order:

1. MCP demo replaced by the recording.
2. Kata 5 with two stories, or demonstrated by you.
3. A single pull request review in the retrospective.

## Reviewing pull requests

- Pull requests target a `kata-N` branch and are **never merged into `main`**.
- On a first push from a fork, GitHub may wait for your "Approve and run" click before running CI.
- CI runs `course/checks/` as found in the pull request: look first for changes in that folder.
- In the retrospective, review two pull requests live with the scorecard. Only a human approves.

## Known issues

- The `sqlfluff-fix` hook rewrites SQL during `git commit`, which stops: stage the files and commit again.
- Commit messages must follow Conventional Commits (`feat(dbt): ...`).
- `just dbt-unit` builds the parents empty first: a model that does not compile fails there.
- `data/sample/*.parquet` is regenerated at each build and is not committed.
- After 10 pm (Paris time), the evening slots are past: "today" numbers differ.

## Publishing this site

Once, by the owner of the repository:

1. On GitHub, open **Settings → Pages**.
2. Under **Build and deployment**, choose the source **GitHub Actions**.
3. Push a change of `site/` to `main`, or run the **pages** workflow from the **Actions** tab.

The site is then at <https://caprogs.github.io/coding-dojo-devx/>. Every change of `site/` pushed to `main` updates it, if the checks pass. Locally: `uv run just site`.
